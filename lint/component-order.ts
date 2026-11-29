import type { OxlintOverride } from 'vite-plus/lint';

export const GROUPS = ['import', 'type', 'props', 'context', 'state', 'composable', 'derived', 'provide', 'function', 'effect', 'lifecycle', 'expose', 'return', 'other'] as const;
export type Group = (typeof GROUPS)[number];
// What a call registers. A framework may run watchers, effects and lifecycle hooks from separate queues, so only calls
// of the same kind are ordered against each other; `opaque` calls may register anything and are ordered against every kind.
export type Sequence = 'opaque' | 'watch' | 'lifecycle' | 'effect';
export type Calls = Record<string, [Group, Sequence?]>;

// components: capitalised top-level functions; script: every <script> block of an SFC, each ordered on its own;
// composables: top-level use* functions and defineComponent setups
type TargetKind = 'components' | 'script' | 'composables';

export interface ComponentOrderOptions {
    kind: TargetKind;
    calls: Calls;
}

export interface ComponentOrder {
    // Unlisted `use*` calls are opaque composables
    calls: Calls;
    targets: { kind: TargetKind; files: string[] }[];
}

// Semi's host API and es-toolkit helpers: same name and meaning in every framework
const semiCalls: Calls = {
    useLocale: ['context'],
    useSemiGlobal: ['context'],
    useConfig: ['context'],
    useFoundation: ['composable', 'opaque'],
    debounce: ['function'],
    throttle: ['function'],
};

// lint/index.ts turns the rule off under __tests__
export const componentOrderOverrides = ({ calls, targets }: ComponentOrder): OxlintOverride[] => targets.map(({ kind, files }) => ({ files, rules: { 'semi/component-order': ['error', { kind, calls: { ...semiCalls, ...calls } } satisfies ComponentOrderOptions] } }));
