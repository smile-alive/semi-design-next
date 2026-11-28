// Next.js 16 App Router host. The variants follow the target usage: `--webpack` needs no configuration, Turbopack and
// custom prefixes go through `semiNext()`. The app lives in `app/` and is plain JSX because Next type-checks the whole app at
// build time and a type error would hide the SSR failures this host exists to find.
import { allExports, idsStable, langIsolation, modalOpens, primaryButton, selectOpens, ssrText, tailwindCoexist, tailwindFirstPaint, toastShows, tooltipHover, tooltipOpen } from '../../../hosts/checks.ts';
import type { Host, HostPage, PageCheck, ServerCheck, Variant } from '../../../hosts/types.ts';

// Set by `hydrated.jsx` once React has hydrated the page
const READY = 'body[data-hydrated]';
const LAZY_TIMEOUT = 30_000;
const SHEET_COMMAND = 'semi-build-scss --prefix my -o app/semi-my.css';

function demoChecks(prefixCls?: string): PageCheck[] {
    return [
        ssrText('ssr-input', ['input-value-xyz']),
        ssrText('ssr-table', ['CellAlice', 'CellBob', 'CellCarol']),
        ssrText('ssr-date', ['2026-10-01']),
        idsStable(),
        primaryButton('#probe-button', prefixCls),
        tooltipOpen('always open tooltip'),
        selectOpens('#probe-select', 'Cherry'),
        tooltipHover('#probe-tooltip-trigger', 'closed tooltip content'),
        modalOpens('#probe-modal-open', 'Probe modal body'),
        toastShows('#probe-toast', 'probe toast message'),
    ];
}

// Heavy components finish after hydration: shiki, the JSON worker and the Markdown compiler load lazily
function visibleText(name: string, selector: string, ...texts: string[]): PageCheck {
    return {
        name,
        run: async ({ page }) => {
            await Promise.all(texts.map((text) => page.locator(selector).getByText(text).first().waitFor({ state: 'visible', timeout: LAZY_TIMEOUT })));
        },
    };
}

const codeHighlighted: PageCheck = {
    name: 'code-highlight',
    run: async ({ page }) => page.locator('#probe-code .shiki, #probe-code span[style]').first().waitFor({ state: 'attached', timeout: LAZY_TIMEOUT }),
};

const demoPage = (prefixCls?: string): HostPage => ({ name: 'demo', path: '/demo', ready: READY, checks: demoChecks(prefixCls) });

// The fallback is in the response only if the boundary really streamed
const streamPage: HostPage = { name: 'stream', path: '/stream', ready: READY, checks: [ssrText('streamed', ['stream shell', 'stream fallback']), ...demoChecks()] };

const heavyPage: HostPage = {
    name: 'heavy',
    path: '/heavy',
    ready: READY,
    checks: [
        ssrText('ssr-code', ['codeProbe']),
        // Only `format: 'md'` compiles on the server (A6); `mdx` stays a client-side compile
        ssrText('ssr-markdown', ['md-probe-text']),
        idsStable(),
        codeHighlighted,
        visibleText('json-viewer', '#probe-json', 'jsonProbeKey'),
        visibleText('markdown', '#probe-md h1', 'md-probe-heading'),
        visibleText('dialogue', '#probe-dialogue', 'dialogue-user-msg', 'dialogue-assistant-msg'),
    ],
};

// Not named `lang`: langIsolation() is the server check of that name and ids must be unique within a step
const localePage: HostPage = { name: 'locale', path: '/lang', ready: READY, checks: [ssrText('ssr-locale', ['No Result']), idsStable()] };

// Input recognizes the icon by its elementType only if the icon module is a client boundary
const rscPrefixIcon: PageCheck = {
    name: 'rsc-prefix-icon',
    run: async ({ page }) => page.locator('.semi-input-prefix-icon #rsc-prefix-icon').waitFor({ state: 'attached' }),
};

const rscPage: HostPage = {
    name: 'rsc',
    path: '/rsc',
    ready: READY,
    checks: [ssrText('ssr-rsc', ['rsc title', 'rsc text', 'rsc-input-value']), idsStable(), primaryButton('#rsc-button'), tooltipHover('#rsc-tooltip-trigger', 'rsc tooltip content'), rscPrefixIcon],
};

const allExportsPage: HostPage = { name: 'all-exports', path: '/all-exports', ready: READY, checks: [allExports('#all-exports')] };

const tailwindPage: HostPage = { name: 'tailwind', path: '/tailwind', ready: READY, checks: [tailwindCoexist(), tailwindFirstPaint()] };

const clientPages = [demoPage(), streamPage, heavyPage, localePage, allExportsPage];

const langChecks: ServerCheck[] = [langIsolation('/lang', { en: 'No Result', zh: '暂无数据' })];

const tailwindDeps = { '@tailwindcss/postcss': '4.3.3', tailwindcss: '4.3.3' };

interface VariantOptions {
    deps?: Record<string, string>;
    // `next dev` and `next build` use Turbopack unless told otherwise
    webpack: boolean;
    // Generates the `my`-prefixed stylesheet the layout imports, the way a user runs it before dev and build
    sheet?: boolean;
    pages: HostPage[];
    serverChecks?: ServerCheck[];
}

function variant(name: string, { deps, webpack, sheet = false, pages, serverChecks }: VariantOptions): Variant {
    const bundler = webpack ? ['--webpack'] : [];
    const prepared = (command: string[]) => (sheet ? ['sh', '-c', `${SHEET_COMMAND} && exec "$@"`, 'sh', ...command] : command);
    return {
        name,
        deps,
        env: { NEXT_TELEMETRY_DISABLED: '1' },
        dev: { command: prepared(['next', 'dev', ...bundler, '--port', '{port}']), pages, checks: serverChecks },
        build: { command: prepared(['next', 'build', ...bundler]) },
        prod: { command: ['next', 'start', '--port', '{port}'], pages, checks: serverChecks },
    };
}

export default {
    deps: {
        '@fibrae/semi-ai-react': '*',
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-next': '*',
        '@fibrae/semi-scss-compile': '*',
        '@fibrae/semi-ui-react': '*',
        next: '16.4.6',
        react: '19.3.1',
        'react-dom': '19.3.1',
        // CodeHighlight takes its languages from the app, which must import them from shiki
        shiki: '4.5.0',
    },
    // Each variant gets only the routes it checks: one failing route would otherwise fail every build
    variants: [
        // Section 0 of the SSR plan: App Router under --webpack needs no configuration at all
        variant('webpack', { webpack: true, pages: clientPages, serverChecks: langChecks }),
        variant('turbopack', { webpack: false, pages: clientPages, serverChecks: langChecks }),
        // The demo route shows the other components keep their styles under Preflight, and gives the build popover CSS
        variant('tailwind', { deps: tailwindDeps, webpack: true, pages: [demoPage(), tailwindPage] }),
        variant('tailwind-turbopack', { deps: tailwindDeps, webpack: false, pages: [demoPage(), tailwindPage] }),
        // A custom prefix under Turbopack: no component CSS (`omitCss`), one stylesheet compiled with the same prefix
        variant('prefix', { webpack: false, sheet: true, pages: [demoPage('my')] }),
        // Server Components on their own: every module of the app is built, so a route that cannot build must not share
        // an app with the other variants
        variant('rsc', { webpack: true, pages: [rscPage] }),
    ],
    expectedFailures: [],
} satisfies Host;
