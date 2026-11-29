// Statement order inside component bodies, SFC scripts and composables; the rules are in .agents/references/components.md.
// The options name the target kind and the calls each framework registers in lint/<framework>/component-order.ts.
// A statement never moves above one it reads, directly or through the bindings it reads: closures may run during setup
// or render, so a read inside a function counts. Reads come from oxlint's scope analysis. Calls registering effects, watchers or lifecycle hooks keep their order
// among their own kind; composables may register any of them and keep their order among all such calls. Anything
// unclassified (if, for, assignments, directives, return, await) is a barrier no statement crosses.
// A blank line goes between groups, between functions, around multi-line statements and before a leading comment.
import fs from 'node:fs';
import path from 'node:path';
import { defineRule, type Variable } from 'vite-plus/lint/plugins';
import { parseSync } from 'vite/rolldown/utils';
import { children, endWithTrailingComments, type Node, type Span } from '../../scripts/lib/ast.ts';
import { root } from '../../scripts/lib/paths.ts';
import { type Calls, type ComponentOrderOptions, type Group, GROUPS, type Sequence } from '../component-order.ts';

const isFunction = (node: Node) => node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration';

const WRAPPERS = ['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'ParenthesizedExpression', 'ChainExpression'];

function unwrap(node: Node) {
    while (WRAPPERS.includes(node.type)) node = node.expression as Node;
    return node;
}

function calleeName(call: Node): string | undefined {
    const callee = unwrap(call.callee as Node);
    if (callee.type === 'Identifier') return callee.name as string;
    if (callee.type === 'MemberExpression' && !callee.computed) {
        const object = callee.object as Node;
        const property = callee.property as Node;
        // Svelte runes are `$name.variant`; the variant alone (`by`, `id`, `raw`) would collide with ordinary methods
        return object.type === 'Identifier' && (object.name as string).startsWith('$') ? `${object.name as string}.${property.name as string}` : (property.name as string);
    }
    return undefined;
}

// `const [XxxContext, useXxx] = createContext(...)` names context readers that do not end in `Context`
function scanContextReaders() {
    return new Set(
        // Not gitFiles: spawning git from the oxlint process fails with ENOMEM on CI runners, since fork has to account
        // for oxlint's large address space; cwd is the repo root because oxlint runs from wherever it was started
        fs
            .globSync(['packages/*/src/**/*.{ts,tsx}', 'packages/*/*/src/**/*.{ts,tsx}'], { cwd: root })
            .filter((file) => !file.includes('/__tests__/'))
            .flatMap((file) => {
                const source = fs.readFileSync(path.join(root, file), 'utf8');
                if (!source.includes('createContext')) return [];
                const { program, errors } = parseSync(file, source);
                if (errors.length) throw new Error(`${file}: parse error ${errors[0].message}`);
                return (program.body as unknown as Node[]).flatMap((statement) => {
                    const declaration = statement.type === 'ExportNamedDeclaration' ? (statement.declaration as Node | null) : statement;
                    if (declaration?.type !== 'VariableDeclaration') return [];
                    return (declaration.declarations as Node[]).flatMap((declarator) => {
                        const id = declarator.id as Node;
                        const init = declarator.init ? unwrap(declarator.init as Node) : undefined;
                        const reader = id.type === 'ArrayPattern' ? (id.elements as (Node | null)[])[1] : undefined;
                        return init?.type === 'CallExpression' && calleeName(init) === 'createContext' && reader?.type === 'Identifier' ? [reader.name as string] : [];
                    });
                });
            })
    );
}

// Lazy because it reads every package source; not es-toolkit's once, which caches undefined after a throw and hides the error.
// shortcut: cached per lint process, so the editor's language server sees a new context reader only after a restart
let cachedContextReaders: Set<string> | undefined;
const contextReaders = () => (cachedContextReaders ??= scanContextReaders());

function classifyCall(call: Node, declared: boolean, calls: Calls): [Group, Sequence?] | undefined {
    const name = calleeName(call);
    if (!name) return undefined;
    if (calls[name]) return calls[name];
    // Svelte's createContext returns [get, set], so the second name contextReaders collects is the setter
    if (/^provide[A-Z]/.test(name) || /^set\w*Context$/.test(name)) return ['provide'];
    if (contextReaders().has(name) || /^(use|require|get)\w*Context$/.test(name)) return ['context'];
    if (/^use[A-Z]/.test(name)) return [declared ? 'composable' : 'effect', 'opaque'];
    return undefined;
}

function hasTopLevelAwait(node: Node) {
    if (isFunction(node)) return false;
    if (node.type === 'AwaitExpression' || (node.type === 'ForOfStatement' && node.await)) return true;
    return children(node).some(hasTopLevelAwait);
}

interface Kind {
    group: Group;
    sequence?: Sequence;
    barrier: boolean;
}

const kind = (group: Group, sequence?: Sequence): Kind => ({ group, sequence, barrier: false });

function classify(node: Node, propsNames: Set<string>, calls: Calls): Kind {
    const barrier: Kind = { group: node.type === 'ReturnStatement' ? 'return' : 'other', barrier: true };
    if (hasTopLevelAwait(node)) return barrier;
    switch (node.type) {
        case 'ImportDeclaration':
            return kind('import');
        case 'TSTypeAliasDeclaration':
        case 'TSInterfaceDeclaration':
            return kind('type');
        case 'ExportNamedDeclaration': {
            const declaration = node.declaration as Node | null;
            // a .svelte script's `export function` is the component's handle for parents
            if (declaration?.type === 'FunctionDeclaration') return kind('expose');
            return node.exportKind === 'type' || declaration?.type === 'TSTypeAliasDeclaration' || declaration?.type === 'TSInterfaceDeclaration' ? kind('type') : barrier;
        }
        case 'FunctionDeclaration':
            return kind('function');
        case 'ExpressionStatement': {
            const expression = unwrap(node.expression as Node);
            if (node.directive || expression.type !== 'CallExpression') return barrier;
            const call = classifyCall(expression, false, calls);
            return call ? kind(...call) : barrier;
        }
        case 'VariableDeclaration': {
            const kinds = (node.declarations as Node[]).map((declarator) => classifyDeclarator(declarator, node.kind === 'let', propsNames, calls));
            if (kinds.some((k) => k.group !== kinds[0].group)) return barrier;
            return kinds.length === 1 ? kinds[0] : kind(kinds[0].group, kinds.some((k) => k.sequence) ? 'opaque' : undefined);
        }
        default:
            return barrier;
    }
}

function classifyDeclarator(declarator: Node, mutable: boolean, propsNames: Set<string>, calls: Calls): Kind {
    if (!declarator.init) return kind('state');
    if ((declarator.id as Node).name === 'props') return kind('props');
    const init = unwrap(declarator.init as Node);
    if (init.type === 'ArrowFunctionExpression' || init.type === 'FunctionExpression') return kind('function');
    if (init.type === 'NewExpression') return kind('state');
    if (init.type === 'Identifier' && propsNames.has(init.name as string)) return kind('props');
    if (init.type === 'CallExpression') {
        const call = classifyCall(init, true, calls);
        if (call) return kind(...call);
    }
    return kind(mutable ? 'state' : 'derived');
}

type DeclaredVariables = (statement: Node) => readonly Variable[];

interface Chunk extends Kind {
    // from the leading comment, through the statement, to a comment on its last line
    start: number;
    end: number;
    statement: Node;
    // chunks declaring a binding this one reads, directly or through other bindings
    dependsOn: Set<Chunk>;
}

interface Ordered {
    text: string;
    // first chunk out of place, or undefined when only blank lines differ
    misplaced?: Chunk;
}

function toChunks(source: string, statements: Node[], comments: Span[], bodyStart: number, propsNames: Set<string>, calls: Calls) {
    const chunks: Chunk[] = [];
    let previous = bodyStart;
    for (const node of statements) {
        const leading = comments.find((comment) => comment.start >= previous && comment.end <= node.start);
        const start = leading?.start ?? node.start;
        const end = endWithTrailingComments(source, comments, node.end);
        if (!/^\s*$/.test(source.slice(previous, start))) throw new Error(`unexpected text before offset ${start}`);
        chunks.push({ ...classify(node, propsNames, calls), start, end, statement: node, dependsOn: new Set() });
        previous = end;
    }
    return chunks;
}

// References include type annotations and JSX, and skip names an inner binding shadows
function linkDependencies(chunks: Chunk[], declared: DeclaredVariables) {
    const owner = (offset: number) => chunks.find((chunk) => chunk.start <= offset && offset < chunk.end);
    for (const chunk of chunks) {
        const { statement } = chunk;
        // getDeclaredVariables returns nothing for the export wrapper itself
        const declaration = (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') && statement.declaration ? (statement.declaration as Node) : statement;
        for (const variable of declared(declaration)) {
            for (const reference of variable.references) {
                const reader = owner(reference.identifier.range[0]);
                if (reader && reader !== chunk) reader.dependsOn.add(chunk);
            }
        }
    }
    for (let changed = true; changed;) {
        changed = false;
        for (const chunk of chunks) {
            for (const dependency of chunk.dependsOn) {
                for (const inherited of dependency.dependsOn) {
                    if (inherited !== chunk && !chunk.dependsOn.has(inherited)) {
                        chunk.dependsOn.add(inherited);
                        changed = true;
                    }
                }
            }
        }
    }
}

const sequenced = (a: Chunk, b: Chunk) => a.sequence && b.sequence && (a.sequence === b.sequence || a.sequence === 'opaque' || b.sequence === 'opaque');
const mustPrecede = (a: Chunk, b: Chunk) => a.barrier || b.barrier || sequenced(a, b) || b.dependsOn.has(a);

// Greedy: repeatedly place the lowest-group statement that no remaining earlier statement must precede
function placementOrder(chunks: Chunk[]) {
    const rank = (index: number) => GROUPS.indexOf(chunks[index].group) * chunks.length + index;
    const placed: number[] = [];
    const remaining = new Set(chunks.keys());
    while (remaining.size) {
        let pick: number | undefined;
        for (const j of remaining) {
            const ready = [...remaining].every((i) => i >= j || !mustPrecede(chunks[i], chunks[j]));
            if (ready && (pick === undefined || rank(j) < rank(pick))) pick = j;
        }
        if (pick === undefined) throw new Error('no statement can go first');
        placed.push(pick);
        remaining.delete(pick);
    }
    return placed;
}

function renderBody(source: string, chunks: Chunk[], placed: number[], prefix: string, indent: string, bodyEnd: number) {
    const multiline = (chunk: Chunk) => source.slice(chunk.statement.start, chunk.statement.end).includes('\n');
    let text = prefix;
    for (const [position, index] of placed.entries()) {
        const chunk = chunks[index];
        if (position > 0) {
            const last = chunks[placed[position - 1]];
            const commented = chunk.start < chunk.statement.start;
            const blank = !(last.group === 'import' && chunk.group === 'import') && (last.group !== chunk.group || chunk.group === 'function' || multiline(last) || multiline(chunk) || commented);
            text += (blank ? '\n\n' : '\n') + indent;
        }
        text += source.slice(chunk.start, chunk.end);
    }
    return text + source.slice(chunks[chunks.length - 1].end, bodyEnd);
}

// A script block's text starts right after the line break that ends its `<script>` tag, so only a function body can sit on one line
function orderBody(source: string, statements: Node[], comments: Span[], declared: DeclaredVariables, bodyStart: number, bodyEnd: number, propsNames: Set<string>, calls: Calls, script = false): Ordered | undefined {
    if (statements.length < 2) return undefined;
    const chunks = toChunks(source, statements, comments, bodyStart, propsNames, calls);
    const prefix = source.slice(bodyStart, chunks[0].start);
    if (!script && !prefix.includes('\n')) return undefined;
    const indent = prefix.slice(prefix.lastIndexOf('\n') + 1);

    linkDependencies(chunks, declared);
    const placed = placementOrder(chunks);
    const moved = placed.findIndex((index, position) => index !== position);
    return { text: renderBody(source, chunks, placed, prefix, indent, bodyEnd), misplaced: moved === -1 ? undefined : chunks[placed[moved]] };
}

interface Edit {
    start: number;
    end: number;
    ordered: Ordered;
    name: string;
}

const isFunctionExpression = (node: Node | null): node is Node => node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';

function topLevelFunction(statement: Node): [string, Node] | undefined {
    const declaration = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration' ? (statement.declaration as Node | null) : statement;
    if (declaration?.type === 'FunctionDeclaration') return [((declaration.id as Node | null)?.name as string) ?? '', declaration];
    if (declaration?.type !== 'VariableDeclaration') return undefined;
    const [declarator] = declaration.declarations as Node[];
    const init = declarator.init as Node | null;
    return isFunctionExpression(init) ? [((declarator.id as Node).name as string) ?? '', init] : undefined;
}

const functionsNamed = (program: Node, pattern: RegExp) => (program.body as Node[]).map(topLevelFunction).filter((found): found is [string, Node] => found !== undefined && pattern.test(found[0]));

// the first parameter is a component's props, or a composable's input, which is likewise there from the start
function bodyEdits(source: string, comments: Span[], declared: DeclaredVariables, functions: [string, Node][], calls: Calls): Edit[] {
    return functions.flatMap(([name, fn]) => {
        const body = fn.body as Node;
        if (body.type !== 'BlockStatement') return [];
        const [param] = fn.params as Node[];
        const propsNames = new Set(['props']);
        if (param?.type === 'Identifier') propsNames.add(param.name as string);
        const ordered = orderBody(source, body.body as Node[], comments, declared, body.start + 1, body.end - 1, propsNames, calls);
        return ordered ? [{ start: body.start + 1, end: body.end - 1, ordered, name }] : [];
    });
}

// Composables and defineComponent setups run inside a component's setup, so they take the script order
function composableFunctions(program: Node) {
    const functions = functionsNamed(program, /^use[A-Z]/);
    // the search skips functions already taken, whose bodies would otherwise be rewritten twice
    const search = (node: Node) => {
        if (functions.some(([, fn]) => fn === node)) return;
        if (node.type === 'CallExpression' && calleeName(node) === 'defineComponent') {
            const [options] = node.arguments as Node[];
            const setup = options?.type === 'ObjectExpression' ? ((options.properties as Node[]).find((property) => (property.key as Node | undefined)?.name === 'setup')?.value as Node | undefined) : options;
            if (setup && isFunction(setup)) functions.push(['defineComponent', setup]);
        }
        children(node).forEach(search);
    };
    search(program);
    return functions;
}

function edits(source: string, comments: Span[], declared: DeclaredVariables, program: Node, { kind, calls }: ComponentOrderOptions): Edit[] {
    switch (kind) {
        case 'components':
            return bodyEdits(source, comments, declared, functionsNamed(program, /^[A-Z]/), calls);
        case 'composables':
            return bodyEdits(source, comments, declared, composableFunctions(program), calls);
        case 'script': {
            const ordered = orderBody(source, program.body as Node[], comments, declared, 0, source.length, new Set(), calls, true);
            return ordered ? [{ start: 0, end: source.length, ordered, name: '<script>' }] : [];
        }
    }
}

export default defineRule({
    meta: {
        type: 'layout',
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: { kind: { enum: ['components', 'script', 'composables'] }, calls: { type: 'object' } },
                required: ['kind', 'calls'],
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        // meta.schema has validated the shape; oxlint types options as plain JSON
        const options = context.options[0] as unknown as ComponentOrderOptions;
        return {
            Program(program) {
                const { sourceCode } = context;
                const source = sourceCode.text;
                const declared = (statement: Node) => sourceCode.getDeclaredVariables(statement as unknown as Parameters<typeof sourceCode.getDeclaredVariables>[0]);
                for (const { start, end, ordered, name } of edits(source, sourceCode.getAllComments(), declared, program as unknown as Node, options)) {
                    if (ordered.text === source.slice(start, end)) continue;
                    const { misplaced } = ordered;
                    context.report({
                        loc: misplaced ? { start: sourceCode.getLocFromIndex(misplaced.start), end: sourceCode.getLocFromIndex(misplaced.end) } : sourceCode.getLocFromIndex(start),
                        message: misplaced ? `${name}: ${misplaced.group} statement belongs earlier` : `${name}: blank lines between groups and around multi-line statements`,
                        fix: (fixer) => fixer.replaceTextRange([start, end], ordered.text),
                    });
                }
            },
        };
    },
});
