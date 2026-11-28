// SolidStart 2 host as the getting-started page prescribes: `solidStart(), nitro(), semi({ omitCss: true })` with
// `styles.css` imported once. The dev server leaves CSS imported inside node_modules out of the server HTML unless
// `solidStart({ css: { filter } })` lets it in, which is why the page prefers the whole-package stylesheet.
import { allExports, idsStable, langIsolation, modalOpens, primaryButton, selectOpens, ssrText, tailwindCoexist, tailwindFirstPaint, toastShows, tooltipHover, tooltipOpen } from '../../../hosts/checks.ts';
import type { Host, HostPage, PageCheck, ServerCheck, ServerStep, Variant } from '../../../hosts/types.ts';

const LAZY_TIMEOUT = 30_000;

// The root component runs onMount only once hydration has reached it, so the attribute marks a hydrated page
const hydrated = 'body[data-hydrated]';

// Dynamic imports (lottie-web, @mdx-js/mdx, shiki, tiptap) finish after hydration; wait for their output
function appears(name: string, selector: string): PageCheck {
    return {
        name,
        run: async ({ page }) => {
            await page.locator(selector).first().waitFor({ state: 'attached', timeout: LAZY_TIMEOUT });
        },
    };
}

const home: HostPage = {
    name: 'home',
    path: '/',
    ready: hydrated,
    checks: [ssrText('ssr-input', ['InputValueABC']), ssrText('ssr-typography', ['SemiTitle', 'SemiText']), ssrText('ssr-table', ['CellAlice', 'CellBob', 'CellCarol']), ssrText('ssr-datepicker', ['2026-10-01']), idsStable(), primaryButton('#btn-primary')],
};

// idsStable() comes first: the checks after it open overlays that add ids of their own
const interact: HostPage = {
    name: 'interact',
    path: '/interact',
    ready: hydrated,
    checks: [idsStable(), primaryButton('#btn-primary'), tooltipOpen('TipOpen'), selectOpens('.semi-select', 'OptA'), tooltipHover('#tip-trigger', 'TipClosed'), modalOpens('#open-modal', 'ModalBody'), toastShows('#toast-btn', 'ToastHello')],
};

const lazy: HostPage = {
    name: 'lazy',
    path: '/lazy',
    ready: hydrated,
    checks: [appears('lottie', '#lottie-box svg'), appears('markdown', '#md-box h1:has-text("MdTitle")'), appears('mdx', '#mdx-box b:has-text("MdxBold")'), appears('code-highlight', '#code-box pre.shiki'), appears('ai-chat-input', '#ai-box [contenteditable="true"]')],
};

const exportsPage: HostPage = {
    name: 'all-exports',
    path: '/all-exports',
    ready: hydrated,
    checks: [allExports('#all-exports')],
};

// The message is rendered by MarkdownRender, whose foundation imports CommonJS (style-to-js) through hast-util-to-jsx-runtime
const chat: HostPage = {
    name: 'chat',
    path: '/',
    ready: hydrated,
    checks: [appears('markdown', '#chat-box p:has-text("AssistantSays")')],
};

// The server HTML is checked directly: Solid's hydration keeps the server's attributes without comparing them, so a
// server rendering `semi-` raises no hydration warning
const prefixed: HostPage = {
    name: 'prefix',
    path: '/prefix',
    ready: hydrated,
    checks: [ssrText('ssr-prefix', ['my-button']), idsStable(), primaryButton('#btn-primary', 'my')],
};

const tailwind: HostPage = {
    name: 'tailwind',
    path: '/tailwind',
    ready: hydrated,
    checks: [tailwindCoexist(), tailwindFirstPaint()],
};

const lang: ServerCheck = langIsolation('/', { en: 'No Result', zh: '暂无数据' });

const UI = '@fibrae/semi-ui-solid';
const AI = '@fibrae/semi-ai-solid';

// `sheet` generates the `my`-prefixed stylesheet the app imports, the way a user runs it before dev and build
function variant(name: string, pages: HostPage[], checks: ServerCheck[], extra: Pick<Variant, 'deps'>, sheet = false): Variant {
    const prepared = (command: string[]) => (sheet ? ['sh', '-c', 'semi-build-scss --prefix my -o src/semi-my.css && exec "$@"', 'sh', ...command] : command);
    const server = (command: string[]): ServerStep => ({ command, pages, checks });
    return {
        name,
        ...extra,
        dev: server(prepared(['vite', 'dev', '--port', '{port}', '--strictPort'])),
        build: { command: prepared(['vite', 'build']) },
        // The Nitro server reads PORT and fails to start when the port is taken
        prod: server(['node', '.output/server/index.mjs']),
    };
}

export default {
    deps: {
        // A user installs the plugin as a devDependency; the runner writes everything as dependencies. Each variant adds
        // the Semi component packages it uses; foundation and icons come in through them
        '@fibrae/semi-vite-plugin': '*',
        '@solidjs/router': '1.0.0',
        '@solidjs/start': '2.1.0',
        nitro: '3.0.260903-beta',
        'solid-js': '1.9.17',
        vite: '8.3.5',
    },
    variants: [
        variant('default', [home, interact], [lang], { deps: { [UI]: '*' } }),
        variant('lazy', [lazy, exportsPage], [], { deps: { [UI]: '*', [AI]: '*' } }),
        // An app that installs ai-solid alone reaches ui-solid and foundation only through it, which pnpm keeps out of
        // the app's own resolution; the variant therefore has no routes importing ui-solid
        variant('ai-only', [chat], [], { deps: { [AI]: '*' } }),
        // A custom prefix: no component CSS (`omitCss`), one stylesheet compiled with the same prefix
        variant('prefix', [prefixed], [], { deps: { [UI]: '*', '@fibrae/semi-scss-compile': '*' } }, true),
        // The Tailwind section of the styling page: the layer order comes before the Tailwind entry and Semi's stylesheet
        variant('tailwind', [tailwind], [], { deps: { [UI]: '*', '@tailwindcss/vite': '4.3.3', tailwindcss: '4.3.3' } }),
    ],
    expectedFailures: [],
} satisfies Host;
