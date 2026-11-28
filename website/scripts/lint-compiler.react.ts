// Checks per component and hook whether the Oxc React Compiler compiled it.
// Usage: pnpm lint:react (repo root), or node website/scripts/lint-compiler.react.ts [file...] (default: all of semi-ui-react and semi-ai-react)
// Output: PASS, SKIP (nothing the compiler picks in infer mode) or FAIL per file, exit code 1 on any FAIL
//
// A skipped function (e.g. `||=`) only yields a recoverable diagnostic, so build and tests stay green.
// FAIL means a function was left uncompiled, or its output calls a hook only on a memo cache miss.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { groupBy } from 'es-toolkit';
import { transformSync } from 'oxc-transform-react';
import { parseSync } from 'vite/rolldown/utils';
import { children, type Node } from '../../scripts/lib/ast.ts';
import { root } from '../../scripts/lib/paths.ts';

const hookName = /^use([A-Z0-9]|$)/;
const componentOrHookName = /^(use([A-Z0-9]|$)|[A-Z])/;

const isFn = (node: Node) => node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression';
const isClass = (node: Node) => node.type === 'ClassDeclaration' || node.type === 'ClassExpression';
const isJsx = (node: Node) => node.type === 'JSXElement' || node.type === 'JSXFragment';
const identifierName = (node: Node | null | undefined) => (node?.type === 'Identifier' ? (node.name as string) : undefined);

// `foo` or `obj.foo` (non-computed) as the name being called
function calleeName(callee: Node) {
    return callee.type === 'MemberExpression' && !callee.computed ? identifierName(callee.property as Node) : identifierName(callee);
}

class Source {
    readonly #parents = new Map<Node, Node>();
    readonly code: string;
    readonly program: Node;

    constructor(file: string, code: string) {
        const { program, errors } = parseSync(file, code);
        if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
        this.code = code;
        this.program = program as unknown as Node;
        const link = (node: Node) => {
            for (const child of children(node)) {
                this.#parents.set(child, node);
                link(child);
            }
        };
        link(this.program);
    }

    parent(node: Node) {
        return this.#parents.get(node);
    }

    text(node: Node) {
        return this.code.slice(node.start, node.end);
    }
}

const isWrapper = (source: Source, node: Node) => node.type === 'CallExpression' && /^(React\.)?memo$/.test(source.text(node.callee as Node));

// The name the compiler keys on: the function's own, else its assigned variable or property, through memo()
function nameOf(source: Source, fn: Node) {
    const own = identifierName(fn.id as Node | null);
    if (own) return own;
    let parent = source.parent(fn);
    while (parent && isWrapper(source, parent)) parent = source.parent(parent);
    if (parent?.type === 'VariableDeclarator') return identifierName(parent.id as Node);
    // A method (`render() {}`) or accessor is not a component; only `key: function` and `key: () => ...` are
    if (parent?.type === 'Property' && parent.kind === 'init' && !parent.method && !parent.computed) return identifierName(parent.key as Node);
    return undefined;
}

// A branch the compiler guards with its memo cache, such as `if ($[3] !== props)`
function readsMemoCache(node: Node) {
    if (node.type === 'MemberExpression' && node.computed && /^\$\d*$/.test(identifierName(node.object as Node) ?? '')) return true;
    return children(node).some(readsMemoCache);
}

function hasUseNoMemo(fn: Node) {
    const body = fn.body as Node | null;
    if (body?.type !== 'BlockStatement') return false;
    return (body.body as Node[]).some((statement) => {
        const expression = statement.type === 'ExpressionStatement' ? (statement.expression as Node) : undefined;
        return expression?.type === 'Literal' && expression.value === 'use no memo';
    });
}

function scan(source: Source, fn: Node) {
    let hook = false;
    let jsx = false;
    let runtime = false;
    // Hooks the compiled output calls only on a memo cache miss, i.e. not on every render
    const cachedHooks: string[] = [];
    const visit = (node: Node, cached = false) => {
        if (isFn(node) || isClass(node)) return;
        if (node.type === 'CallExpression') {
            const callee = node.callee as Node;
            if (hookName.test(calleeName(callee) ?? '')) {
                hook = true;
                if (cached) cachedHooks.push(source.text(callee));
            }
            if (identifierName(callee) === '_c') runtime = true;
        }
        if (isJsx(node)) jsx = true;
        if (node.type === 'IfStatement' && readsMemoCache(node.test as Node)) {
            visit(node.test as Node, cached);
            visit(node.consequent as Node, true);
            if (node.alternate) visit(node.alternate as Node, true);
            return;
        }
        for (const child of children(node)) visit(child, cached);
    };
    const body = fn.body as Node | null;
    if (body) visit(body);
    return { hook, jsx, runtime, optOut: hasUseNoMemo(fn), cachedHooks };
}

function functions(file: string, code: string) {
    const source = new Source(file, code);
    const found: { name: string; node: Node; facts: ReturnType<typeof scan> }[] = [];
    const visit = (node: Node) => {
        if (isFn(node)) {
            const name = nameOf(source, node);
            if (name && componentOrHookName.test(name)) found.push({ name, node, facts: scan(source, node) });
        }
        for (const child of children(node)) visit(child);
    };
    visit(source.program);
    return found;
}

function defaultFiles() {
    return ['semi-ui-react', 'semi-ai-react'].flatMap((name) => {
        const dir = path.join(root, 'packages', name, 'src');
        return fs
            .globSync('**/*.{ts,tsx}', { cwd: dir, exclude: (entry) => entry === '__tests__' })
            .filter((file) => !file.endsWith('.d.ts') && !file.includes('.test.'))
            .toSorted()
            .map((file) => path.join(dir, file));
    });
}

function diagnosticsOf(errors: ReturnType<typeof transformSync>['errors'], source: string) {
    const bytes = Buffer.from(source);
    return errors.map((error) => {
        // Oxc transform label offsets are UTF-8 bytes; the parser's node offsets and the rest of this file are UTF-16
        const byteStart = error.labels?.[0]?.start;
        const start = byteStart === undefined ? undefined : bytes.subarray(0, byteStart).toString('utf8').length;
        const line = start === undefined ? '?' : source.slice(0, start).split('\n').length;
        return { start, text: `[${error.severity}] line ${line}: ${error.message}` };
    });
}

function analyze(file: string) {
    const source = fs.readFileSync(file, 'utf8');
    const result = transformSync(file, source, { reactCompiler: { reportDiagnostics: true } });
    const diagnostics = diagnosticsOf(result.errors, source);

    // Same-named functions match in source order; the compiler only adds `_`-prefixed helpers
    const compiled = groupBy(functions('output.jsx', result.code), (fn) => fn.name);
    const seen = new Map<string, number>();

    // `_c(n)` is emitted only when something is memoized; a bail-out always carries a diagnostic, which tells
    // "abandoned" from "nothing to memoize"
    const all = functions(file, source).map((fn) => {
        const index = seen.get(fn.name) ?? 0;
        seen.set(fn.name, index + 1);
        const own = diagnostics.filter(({ start }) => start !== undefined && start >= fn.node.start && start < fn.node.end);
        const output = compiled[fn.name]?.[index]?.facts;
        return { ...fn, own, runtime: output?.runtime ?? false, cachedHooks: output?.cachedHooks ?? [] };
    });
    const candidates = all.filter(({ name, facts }) => !facts.optOut && (hookName.test(name) ? facts.hook : facts.hook || facts.jsx));
    return {
        diagnostics,
        candidates,
        abandoned: candidates.filter(({ runtime, own }) => !runtime && own.length),
        // The compiler can silently memoize an expression with hook calls (`{ left: useRef(null) }`); React then throws
        skippedHooks: candidates.filter(({ cachedHooks }) => cachedHooks.length),
    };
}

// Returns whether the file failed
function report(file: string) {
    const { diagnostics, candidates, abandoned, skippedHooks } = analyze(file);
    const failed = abandoned.length > 0 || skippedHooks.length > 0;
    const status = failed ? 'FAIL' : candidates.length ? 'PASS' : 'SKIP';
    console.log(`${status} ${path.relative(process.cwd(), file)}`);

    for (const { name, own } of abandoned) {
        console.log(`  ${name}: ${own.map(({ text }) => text).join(' | ')}`);
    }
    for (const { name, cachedHooks } of skippedHooks) {
        console.log(`  ${name}: hooks inside a memoized branch, skipped after the first render: ${cachedHooks.join(', ')}`);
    }
    const explained = new Set(abandoned.flatMap(({ own }) => own.map(({ text }) => text)));
    for (const { text } of diagnostics) if (!explained.has(text)) console.log(`  ${text}`);
    return failed;
}

function main() {
    const { positionals } = parseArgs({ allowPositionals: true });
    const files = positionals.length ? positionals.map((arg) => path.resolve(arg)) : defaultFiles();
    process.exitCode = files.filter(report).length ? 1 : 0;
}

if (import.meta.main) main();
