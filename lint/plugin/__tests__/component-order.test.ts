import { RuleTester } from 'vite-plus/lint/plugins-dev';
import { describe, it } from 'vitest';
import type { ComponentOrderOptions } from '../../component-order.ts';
import { reactComponentOrder } from '../../react/component-order.ts';
import { svelteComponentOrder } from '../../svelte/component-order.ts';
import componentOrder from '../component-order.ts';

RuleTester.describe = describe;
RuleTester.it = it;

// RuleTester types options as JSON, which the optional slot in a Calls tuple does not fit
const optionsFor = (options: ComponentOrderOptions) => [options as never];

const components = optionsFor({ kind: 'components', calls: reactComponentOrder.calls });

new RuleTester().run('component-order', componentOrder, {
    valid: [
        {
            name: 'keeps a statement below a binding it reads even when its group comes first',
            filename: 'demo.tsx',
            options: components,
            code: `export function Demo(props) {
    const [key] = useState('a');

    const theme = useContext(contexts[key]);

    return <div>{theme}</div>;
}
`,
        },
        {
            name: 'does not move statements across a barrier',
            filename: 'demo.tsx',
            options: components,
            code: `export function Demo(props) {
    useEffect(() => {}, []);

    if (!props.visible) return null;

    const [open] = useState(false);

    return <div>{open}</div>;
}
`,
        },
        {
            name: 'counts a read through a JSX component tag',
            filename: 'demo.tsx',
            options: components,
            code: `export function Demo(props) {
    const Icon = props.icon;
    const Item = props.item;

    const [node] = useState(<Item.Child><Icon /></Item.Child>);

    return <div>{node}</div>;
}
`,
        },
        {
            name: 'leaves functions that are not components alone',
            filename: 'demo.tsx',
            options: components,
            code: `export function helper() {
    useEffect(() => {}, []);
    const [open] = useState(false);
    return open;
}
`,
        },
    ],
    invalid: [
        {
            name: 'moves statements into group order with a blank line between groups',
            filename: 'demo.tsx',
            options: components,
            code: `export function Demo(props) {
    useEffect(() => {}, []);
    const [open, setOpen] = useState(false);
    const label = useMemo(() => String(open), [open]);
    return <div>{label}</div>;
}
`,
            errors: [{ line: 3, message: 'Demo: state statement belongs earlier' }],
            output: `export function Demo(props) {
    const [open, setOpen] = useState(false);

    const label = useMemo(() => String(open), [open]);

    useEffect(() => {}, []);

    return <div>{label}</div>;
}
`,
        },
        {
            name: 'does not count a name an inner binding shadows as a read',
            filename: 'demo.tsx',
            options: components,
            code: `export function Demo() {
    const label = 'a';
    const [open] = useState(() => { const label = 'b'; return label; });
    return <div>{label}{open}</div>;
}
`,
            errors: [{ line: 3, message: 'Demo: state statement belongs earlier' }],
            output: `export function Demo() {
    const [open] = useState(() => { const label = 'b'; return label; });

    const label = 'a';

    return <div>{label}{open}</div>;
}
`,
        },
        {
            name: 'keeps a statement below an exported function it reads',
            filename: 'block.ts',
            options: optionsFor({ kind: 'script', calls: svelteComponentOrder.calls }),
            code: '    export function reset() {}\n    let count = $state(reset());\n',
            errors: [{ line: 1, message: '<script>: blank lines between groups and around multi-line statements' }],
            output: '    export function reset() {}\n\n    let count = $state(reset());\n',
        },
        {
            // oxlint hands the rule a script block's text from the line after the `<script>` tag
            name: 'orders a script block that starts with its first statement',
            filename: 'block.ts',
            options: optionsFor({ kind: 'script', calls: svelteComponentOrder.calls }),
            code: '    $effect(() => {});\n    let count = $state(0);\n',
            errors: [{ line: 2, message: '<script>: state statement belongs earlier' }],
            output: '    let count = $state(0);\n\n    $effect(() => {});\n',
        },
    ],
});
