// Nuxt 4 with `@fibrae/semi-nuxt`, the app in `app/`, written the way the getting-started page tells users to: the module
// and nothing else, no styles.css, no noExternal.
import assert from 'node:assert';
import { allExports, idsStable, langIsolation, modalOpens, primaryButton, selectOpens, ssrText, tailwindCoexist, tailwindFirstPaint, toastShows, tooltipHover, tooltipOpen } from '../../../hosts/checks.ts';
import type { Host, HostPage, PageCheck, ServerStep, Variant } from '../../../hosts/types.ts';

// Production HTML of the page below: about 16KB while component CSS is only linked, about 450KB with an explicit
// `inlineStyles: true` (nuxt/B4). The limit sits between the two and holds because semi-nuxt turns inlineStyles off
// unless the app sets it. The `inline-styles` variant sets it, which is the app's own choice, so it has no size limit.
const MAX_HTML_BYTES = 64 * 1024;

const htmlSize: PageCheck = {
    name: 'html-size',
    run: async ({ html }) => assert.ok(Buffer.byteLength(html) < MAX_HTML_BYTES, `server HTML is ${Buffer.byteLength(html)} bytes, limit ${MAX_HTML_BYTES}`),
};

const tailwindDeps = { tailwindcss: '4.3.3', '@tailwindcss/vite': '4.3.3' };

function homePage(extra: PageCheck[] = [], prefixCls?: string): HostPage {
    return {
        name: 'home',
        path: '/',
        ready: '[data-hydrated]',
        // idsStable stays ahead of the checks that open overlays
        checks: [
            ssrText('ssr-input', ['probe-input-value']),
            ssrText('ssr-table', ['cell-alice', 'cell-bob', 'cell-carol']),
            ssrText('ssr-datepicker', ['2026-10-01']),
            primaryButton('#primary-button', prefixCls),
            tooltipOpen('open tooltip content'),
            idsStable(),
            selectOpens('#probe-select', 'Option C'),
            tooltipHover('#tooltip-trigger', 'closed tooltip content'),
            modalOpens('#open-modal', 'Probe modal body'),
            toastShows('#toast-button', 'probe toast'),
            ...extra,
        ],
    };
}

// The page puts the DatePicker placeholder in the server HTML, which is what tells the two locales apart
const lang = langIsolation('/', { en: 'placeholder="Select date"', zh: 'placeholder="请选择日期"' });

const exportsPageChecks: HostPage = { name: 'exports', path: '/exports', ready: '[data-hydrated]', checks: [allExports('#export-count')] };
const tailwindPageChecks: HostPage = { name: 'tailwind', path: '/tailwind', ready: '[data-hydrated]', checks: [tailwindCoexist(), tailwindFirstPaint()] };

interface StepOptions {
    home?: PageCheck[];
    pages?: HostPage[];
    prefixCls?: string;
}

function dev({ home = [], pages = [], prefixCls }: StepOptions = {}): ServerStep {
    return {
        // --strictPort: without it the CLI moves to another port when this one is taken
        command: ['nuxt', 'dev', '--port', '{port}', '--strictPort'],
        pages: [homePage(home, prefixCls), ...pages],
        checks: [lang],
    };
}

function prod({ home = [], pages = [], prefixCls }: StepOptions = {}): ServerStep {
    // The Nitro server listens on exactly the PORT the runner sets and exits if it is taken
    return {
        command: ['node', '.output/server/index.mjs'],
        pages: [homePage(home, prefixCls), ...pages],
        checks: [lang],
    };
}

const build = {
    command: ['nuxt', 'build'],
};

const variants: Variant[] = [
    // inlineStyles only acts on the production render, so only prod checks the size
    {
        name: 'default',
        deps: { '@fibrae/semi-ai-vue': '*' },
        dev: dev({ pages: [exportsPageChecks] }),
        build,
        prod: prod({ home: [htmlSize], pages: [exportsPageChecks] }),
    },
    {
        name: 'vite-environment-api',
        dev: dev(),
        build,
        prod: prod(),
    },
    {
        name: 'inline-styles',
        build,
        prod: prod(),
    },
    {
        name: 'prefix',
        dev: dev({ prefixCls: 'my' }),
        build,
        prod: prod({ prefixCls: 'my' }),
    },
    {
        name: 'omit-css',
        dev: dev(),
        build,
        prod: prod(),
    },
    {
        name: 'tailwind',
        deps: tailwindDeps,
        dev: dev({ pages: [tailwindPageChecks] }),
        build,
        prod: prod({ pages: [tailwindPageChecks] }),
    },
    {
        // Inlining moves the layer order into a <style> ahead of the component <link>s, a different order to verify
        name: 'tailwind-inline-styles',
        deps: tailwindDeps,
        build,
        prod: prod({ pages: [tailwindPageChecks] }),
    },
];

export default {
    deps: {
        nuxt: '4.6.2',
        vue: '3.5.44',
        'vue-router': '5.4.0',
        '@fibrae/semi-ui-vue': '*',
        '@fibrae/semi-icons-vue': '*',
        '@fibrae/semi-nuxt': '*',
    },
    variants,
    expectedFailures: [],
} satisfies Host;
