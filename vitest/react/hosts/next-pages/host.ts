// Next.js Pages Router with `semiNext()` and no other Semi setup, on both bundlers, as the getting-started page prescribes.
// The app lives in `app/` without a tsconfig.json: Next writes its default into the temp copy and still type-checks at
// build time, while a checked-in one would take the files away from vitest/tsconfig.hosts.json in editors.
import { allExports, idsStable, langIsolation, modalOpens, primaryButton, selectOpens, ssrText, toastShows, tooltipHover, tooltipOpen } from '../../../hosts/checks.ts';
import type { Host, HostPage, Variant } from '../../../hosts/types.ts';

const home: HostPage = {
    name: 'home',
    path: '/',
    ready: 'body[data-hydrated]',
    checks: [
        ssrText('ssr-input', ['input-value-ssr']),
        ssrText('ssr-table', ['Alice-cell', 'Bob-cell', 'Carol-cell']),
        ssrText('ssr-date', ['2026-10-01']),
        primaryButton('#primary-button'),
        tooltipOpen('tooltip-open-content'),
        // Before the checks below: they open overlays that add ids of their own
        idsStable(),
        selectOpens('#probe-select', 'Option C'),
        tooltipHover('#tooltip-trigger', 'tooltip-closed-content'),
        modalOpens('#modal-button', 'modal-body-content'),
        toastShows('#toast-button', 'toast-content'),
    ],
};

// JsonViewer pulls in jsonc-parser, whose UMD build only Pages Router's server bundling cannot resolve (NP-4); the
// other pages do not import it, so they would pass with or without that fix
const heavy: HostPage = {
    name: 'heavy',
    path: '/heavy',
    ready: 'body[data-hydrated]',
    checks: [
        {
            // The viewer renders in a worker after hydration
            name: 'json-viewer',
            run: async ({ page }) => page.locator('#probe-json').getByText('jsonProbeKey').first().waitFor({ state: 'visible', timeout: 30_000 }),
        },
    ],
};

// Not named `lang`: page ids and server check ids share one namespace, and langIsolation() is `<step>/lang`
const locale: HostPage = { name: 'locale', path: '/lang', ready: 'body[data-hydrated]', checks: [idsStable()] };

const allExportsPage: HostPage = { name: 'all-exports', path: '/all-exports', ready: 'body[data-hydrated]', checks: [allExports('#all-exports')] };

const pages = [home, heavy, locale, allExportsPage];

// The DatePicker placeholder comes from the locale, so it tells which locale a response was rendered with
const langIsolated = langIsolation('/lang', { en: 'placeholder="Select date"', zh: 'placeholder="请选择日期"' });

// The config is bundler-independent (semiNext() returns both turbopack and webpack settings), so the CLI flag is the only difference
function variant(name: string, bundlerFlags: string[]): Variant {
    return {
        name,
        env: { NEXT_TELEMETRY_DISABLED: '1' },
        dev: { command: ['next', 'dev', ...bundlerFlags, '-p', '{port}'], pages, checks: [langIsolated] },
        build: { command: ['next', 'build', ...bundlerFlags] },
        prod: { command: ['next', 'start', '-p', '{port}'], pages, checks: [langIsolated] },
    };
}

export default {
    deps: {
        '@fibrae/semi-ai-react': '*',
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-next': '*',
        '@fibrae/semi-ui-react': '*',
        '@types/node': '24.19.2',
        '@types/react': '19.3.0',
        '@types/react-dom': '19.3.0',
        next: '16.4.6',
        react: '19.3.1',
        'react-dom': '19.3.1',
        typescript: '6.0.3',
    },
    variants: [variant('turbopack', []), variant('webpack', ['--webpack'])],
    expectedFailures: [],
} satisfies Host;
