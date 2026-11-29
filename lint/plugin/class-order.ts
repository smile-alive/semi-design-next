// Class members follow the order in coding-style.md, field initializers do not read other members, and nothing uses TS `private`.
// Order: index signatures, fields, constructor, methods; arrow, function, debounce, throttle and bind fields count as methods.
// Within fields and within methods: `#` private, protected, public, each with static first.
// A data field initializer must not read `this`, nor a static one the class by name: fields initialize in declaration order,
// which would tie order to behaviour.
// The fix follows perfectionist's sort-classes: members move in a stable sort, taking the comments right above them and on
// their last line; blank lines and detached comments stay where they are. No fix when an initializer reads another member
// (moving would change what it reads) or a member has no agreed place.
// shortcut: other initializer side effects (calls) reorder with the fields, as in perfectionist; tighten once a field depends on that order
import { defineRule } from 'vite-plus/lint/plugins';
import { children, endWithTrailingComments, isNode, type Node, type Span } from '../../scripts/lib/ast.ts';

const GROUP_NAMES = ['index signature', 'field', 'constructor', 'method'];
const VISIBILITY_NAMES = ['#private', 'protected', 'public'];
const FIELD = 1;

const isFunctionNode = (node: Node) => node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression';

function isFunctionValue(value: unknown, source: string) {
    if (!isNode(value)) return false;
    if (isFunctionNode(value)) return true;
    if (value.type !== 'CallExpression') return false;
    const callee = value.callee as Node;
    return /debounce|throttle|\.bind$/i.test(source.slice(callee.start, callee.end));
}

function groupOf(member: Node, source: string) {
    switch (member.type) {
        case 'TSIndexSignature':
            return 0;
        case 'PropertyDefinition':
        case 'TSAbstractPropertyDefinition':
        case 'AccessorProperty':
            return isFunctionValue(member.value, source) ? 3 : FIELD;
        case 'MethodDefinition':
        case 'TSAbstractMethodDefinition':
            return member.kind === 'constructor' ? 2 : 3;
        default:
            return undefined;
    }
}

function rank(member: Node, group: number) {
    const key = member.key as Node | undefined;
    const visibility = key?.type === 'PrivateIdentifier' ? 0 : member.accessibility === 'protected' ? 1 : 2;
    return [group, visibility, member.static ? 0 : 1];
}

// Components are single digits, so the joined number orders them
const order = (rank: number[]) => Number(rank.join(''));

const describe = ([group, visibility, staticFirst]: number[]) => `${staticFirst === 0 ? 'static ' : ''}${VISIBILITY_NAMES[visibility]} ${GROUP_NAMES[group]}`;

// Static members are ready before instance fields initialize, so only static fields are checked for reads by class name
function constructionTimeReads(node: Node, source: string, className?: string): string[] {
    if (isFunctionNode(node)) return [];
    const object = node.type === 'MemberExpression' ? (node.object as Node) : undefined;
    const reads = object?.type === 'ThisExpression' || (className !== undefined && object?.type === 'Identifier' && object.name === className);
    return [...(reads ? [source.slice(node.start, node.end)] : []), ...children(node).flatMap((child) => constructionTimeReads(child, source, className))];
}

// Leading comments count only when nothing but one line break separates them from the member, and never reach past the previous member
function memberRange(source: string, comments: Span[], member: Node, floor: number): [number, number] {
    let start = member.start;
    for (const comment of comments.toReversed()) {
        if (comment.end > start) continue;
        if (comment.start < floor || !/^[ \t]*\n?[ \t]*$/.test(source.slice(comment.end, start))) break;
        start = comment.start;
    }
    return [start, endWithTrailingComments(source, comments, member.end)];
}

function reorderedText(source: string, comments: Span[], members: Node[], orders: number[]) {
    const ranges: [number, number][] = [];
    for (const member of members) ranges.push(memberRange(source, comments, member, ranges.at(-1)?.[1] ?? 0));
    const sorted = [...members.keys()].toSorted((a, b) => orders[a] - orders[b]);
    let text = '';
    for (const [slot, from] of sorted.entries()) {
        if (slot > 0) text += source.slice(ranges[slot - 1][1], ranges[slot][0]);
        text += source.slice(...ranges[from]);
    }
    return { range: [ranges[0][0], ranges[ranges.length - 1][1]] as [number, number], text };
}

export default defineRule({
    meta: { type: 'suggestion', fixable: 'code' },
    create(context) {
        const { sourceCode } = context;
        const source = sourceCode.text;
        return {
            ClassBody(body) {
                const node = body as unknown as Node;
                const className = ((node.parent as Node).id as Node | null)?.name as string | undefined;
                const members = node.body as Node[];
                const orders: number[] = [];
                const misplaced: [Node, string][] = [];
                let fixable = true;
                let previous: number[] | undefined;
                const nameOf = (member: Node) => {
                    const key = member.key as Node | undefined;
                    return key ? source.slice(key.start, key.end) : member.type;
                };
                const report = (member: Node, message: string) => context.report({ node: member as never, message: `${nameOf(member)}: ${message}` });
                for (const member of members) {
                    if (member.accessibility === 'private') report(member, 'use a `#` private member instead of the TS `private` keyword');
                    const group = groupOf(member, source);
                    if (group === undefined) {
                        // static blocks and anything newer have no agreed place yet
                        report(member, `unsupported class element ${member.type}; give it a place in coding-style.md first`);
                        fixable = false;
                        continue;
                    }
                    const current = rank(member, group);
                    orders.push(order(current));
                    if (previous && order(previous) > order(current)) misplaced.push([member, `${describe(current)} after ${describe(previous)}`]);
                    // bind and similar wrapper fields count as methods and go unreported, but they read members at construction too
                    if (isNode(member.value)) {
                        const reads = constructionTimeReads(member.value, source, member.static ? className : undefined);
                        if (reads.length) {
                            if (group === FIELD) report(member, `initializer reads ${reads.join(', ')}; read it lazily, e.g. \`debounce(() => this.#x(), 100)\``);
                            fixable = false;
                        }
                    }
                    previous = current;
                }
                const edit = fixable && misplaced.length ? reorderedText(source, sourceCode.getAllComments(), members, orders) : undefined;
                for (const [index, [member, reason]] of misplaced.entries()) {
                    const message = `${nameOf(member)}: ${reason}`;
                    // one reorder fixes the whole class, so only the first report carries it
                    if (index === 0 && edit) context.report({ node: member as never, message, fix: (fixer) => fixer.replaceTextRange(edit.range, edit.text) });
                    else context.report({ node: member as never, message });
                }
            },
        };
    },
});
