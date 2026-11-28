// Generates the Svelte API tables (api/<component>.svelte.<locale>.mdx) from component types and api.svelte.json descriptions.
// Usage: node scripts/gen-svelte-api.ts [--check] [<category>/<page>...]   (run in website/; without pages, every page)
// Output: one MDX fragment per component and locale, exit code 1 on --check when a fragment is stale or missing
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'svelte/compiler';
import ts from 'typescript';
import { apiFragments, byName, readApiEntries, root, runCli, writeFragments } from './lib/api-table.ts';
import { type ApiDescription, type ApiMember, type ComponentApi, type Framework, findTsConfig, isCallTo, members, moduleVariables, programOptions, readDefault, renderApi, unwrap } from './lib/ts-api.ts';

export { renderApi, type ApiDescription } from './lib/ts-api.ts';
export type SvelteApi = ComponentApi;

// Native attributes come from svelte/elements and native element members from the DOM lib. Svelte components have no
// ref and pass defaults as $props() destructuring fallbacks, which extractApis reads itself.
const svelte: Framework = {
    native: /\/node_modules\/svelte\/|\/typescript\/lib\//,
    defaults: () => undefined,
    refTarget: () => undefined,
};

interface Script {
    // Where the instance script starts in `code`; statements before it belong to the module script
    instance: number;
    code: string;
}

// The `<script module>` and the instance `<script>` joined into one TypeScript module, so the checker sees the
// destructured $props() with its annotation. Runes are undeclared there and type as errors, which extraction ignores.
function readScript(filePath: string): Script {
    const source = readFileSync(filePath, 'utf8');
    // The compiler itself rejects a second instance or module script
    const { module, instance } = parse(source, { filename: filePath, modern: true });
    if (!instance) throw new Error(`组件需要一个实例 <script>：${filePath}`);
    // Svelte types the script body as a plain ESTree Program, but its acorn nodes carry offsets
    const content = (script: NonNullable<typeof instance>) => {
        const { start, end } = script.content as typeof script.content & { start: number; end: number };
        return source.slice(start, end);
    };
    const head = module ? `${content(module)}\n` : '';
    return { instance: head.length, code: head + content(instance) };
}

function extract(checker: ts.TypeChecker, file: ts.SourceFile, script: Script, filePath: string): ComponentApi {
    const variables = moduleVariables(file);
    const props = variables.find((declaration) => declaration.initializer && isCallTo(unwrap(declaration.initializer), '$props'));
    if (!props?.type) throw new Error(`组件需要带类型标注的 $props() 声明，如 let { ... }: XxxProps = $props() 或 const props: XxxProps = $props()：${filePath}`);
    // useDefaultProps returns the reader that wraps each fallback: `size = defaults('size', 'default')`
    const reader = variables.find((declaration) => declaration.initializer && isCallTo(unwrap(declaration.initializer), 'useDefaultProps'));
    const readerName = reader && ts.isIdentifier(reader.name) ? reader.name.text : undefined;
    const defaults = new Map<string, string>();
    const destructured: string[] = [];
    // Props left in a single identifier (`const props: X = $props()`) or a rest element (`{ a, ...props }`) have no fallback in the
    // pattern; the only ones that can be read for sure are `props.x ?? <literal>` anywhere in the file, including the template,
    // which the checker never sees. Anything else stays `-`.
    const elements = ts.isObjectBindingPattern(props.name) ? props.name.elements : [];
    const holder = ts.isIdentifier(props.name) ? props.name : elements.find((element) => element.dotDotDotToken)?.name;
    if (holder && ts.isIdentifier(holder)) {
        const access = new RegExp(`\\b${holder.text}\\.(\\w+) \\?\\? ('[^']*'|"[^"]*"|-?\\d+(?:\\.\\d+)?|true|false)(?![\\w.])`, 'g');
        for (const [, name, literal] of readFileSync(filePath, 'utf8').matchAll(access)) defaults.set(name, literal);
    }
    for (const element of elements) {
        if (element.dotDotDotToken) continue;
        const key = element.propertyName ?? element.name;
        if (!ts.isIdentifier(key) && !ts.isStringLiteral(key)) throw new Error(`无法读取的 prop：${filePath} ${element.getText()}`);
        destructured.push(key.text);
        let value = element.initializer && unwrap(element.initializer);
        if (value && readerName && isCallTo(value, readerName)) value = value.arguments[1];
        else if (value && isCallTo(value, '$bindable')) value = value.arguments[0];
        const text = value && readDefault(checker, unwrap(value));
        if (text !== undefined) defaults.set(key.text, text);
    }
    const propsType = checker.getTypeFromTypeNode(props.type);
    const own = members(svelte, checker, propsType, props, defaults);
    // A native attribute the component destructures (Spin's `children`) is handled by the component, not passed through
    const taken: ApiMember[] = destructured
        .filter((name) => !own.some((member) => member.name === name))
        .flatMap((name) => {
            const symbol = propsType.getProperty(name);
            if (!symbol) return [];
            const declaration = symbol.declarations?.find(ts.isPropertySignature);
            const type = declaration?.type ? declaration.type.getText() : checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, props), undefined, ts.TypeFormatFlags.NoTruncation);
            // svelte/elements writes `import('svelte').Snippet`; the table shows the name users import
            return [{ name, type: type.replaceAll(/import\([^)]*\)\./g, ''), optional: (symbol.flags & ts.SymbolFlags.Optional) !== 0, default: defaults.get(name) }];
        });
    // Methods are the instance script's `export function`s, reached through bind:this
    const methods = file.statements
        .flatMap((statement) => {
            if (!ts.isFunctionDeclaration(statement) || !statement.name || statement.getStart() < script.instance || !statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) return [];
            const signature = checker.getSignatureFromDeclaration(statement);
            const returns = statement.type ? statement.type.getText() : signature ? checker.typeToString(signature.getReturnType()) : 'void';
            return [{ name: statement.name.text, type: `(${statement.parameters.map((parameter) => parameter.getText()).join(', ')}) => ${returns}`, optional: false }];
        })
        .toSorted(byName);
    return { props: [...own, ...taken].toSorted(byName), methods };
}

export function extractApis(sources: string[]): ComponentApi[] {
    const targets = sources.map((filePath) => {
        const config = findTsConfig(filePath);
        const virtual = `${filePath}.__api.ts`;
        if (existsSync(virtual)) throw new Error(`与提取用的虚拟文件重名：${virtual}`);
        return { path: filePath, config, virtual, script: readScript(filePath) };
    });
    const programs = new Map<string, ts.Program>();
    const programOf = (config: string) =>
        programs.getOrInsertComputed(config, () => {
            const options = programOptions(config);
            const codes = new Map(targets.filter((target) => target.config === config).map((target) => [target.virtual, target.script.code]));
            const host = ts.createCompilerHost(options);
            const getSourceFile = host.getSourceFile.bind(host);
            host.getSourceFile = (name, language, ...rest) => {
                const code = codes.get(name);
                return code === undefined ? getSourceFile(name, language, ...rest) : ts.createSourceFile(name, code, language, true);
            };
            host.fileExists = (name) => codes.has(name) || ts.sys.fileExists(name);
            host.readFile = (name) => codes.get(name) ?? ts.sys.readFile(name);
            return ts.createProgram({ rootNames: [...codes.keys()], options, host });
        });
    return targets.map(({ path: filePath, config, virtual, script }) => {
        const program = programOf(config);
        const file = program.getSourceFile(virtual);
        if (!file) throw new Error(`无法读取组件脚本：${filePath}`);
        return extract(program.getTypeChecker(), file, script, filePath);
    });
}

export async function generateApis(check: boolean, pages: string[]) {
    const entries = readApiEntries<ApiDescription>('svelte', pages, '.svelte');
    const apis = extractApis(entries.map((entry) => path.resolve(root, entry.description.source)));
    const fragments = entries.flatMap((entry, index) => apiFragments(entry, 'svelte', (locale) => renderApi(apis[index], entry.description, locale)));
    await writeFragments(fragments, check, 'Svelte');
}

if (import.meta.main) {
    await runCli(generateApis);
}
