import { parseSync } from 'vite/rolldown/utils';

/** An ESTree node from rolldown's `parseSync` */
export interface Node {
    type: string;
    start: number;
    end: number;
    [key: string]: unknown;
}

export const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

const asNodes = (value: unknown) => (Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : []);

export const children = (node: Node) => Object.values(node).flatMap(asNodes);

export const lineAt = (source: string, offset: number) => source.slice(0, offset).split('\n').length;

/** Static imports, side-effect imports, re-exports and dynamic imports as [specifier, source offset]; throws on a syntax error */
export function moduleRequests(file: string, source: string) {
    const { module, errors } = parseSync(file, source);
    if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
    return (
        [...module.staticImports.map((item) => item.moduleRequest), ...module.staticExports.flatMap((item) => item.entries.map((entry) => entry.moduleRequest)), ...module.dynamicImports.map((item) => item.moduleRequest)]
            .filter((request) => request !== null)
            // dynamic imports carry only a span, so every kind is read back from the source
            .map((request): [string, number] => [source.slice(request.start, request.end).replace(/^['"`]|['"`]$/g, ''), request.start])
    );
}
