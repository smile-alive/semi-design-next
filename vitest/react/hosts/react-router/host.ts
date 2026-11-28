// React Router 8 framework mode with the Semi Vite plugin (`plugins: [semi(), reactRouter()]`), plus the RSC mode.
// The app lives in `app/`; the RSC variant adds a second app directory, `app-rsc/`.
import { allExports, idsStable, langIsolation, modalOpens, primaryButton, selectOpens, ssrText, tailwindCoexist, tailwindFirstPaint, toastShows, tooltipHover, tooltipOpen } from '../../../hosts/checks.ts';
import type { Host, HostPage, PageCheck, ServerStep } from '../../../hosts/types.ts';

// With omitCss, dev must not load per-component CSS next to the whole-package styles.css
const noComponentCss: PageCheck = {
    name: 'no-component-css',
    run: async ({ page }) => {
        const ids = await page.evaluate<string[]>("[...document.querySelectorAll('style[data-vite-dev-id]')].map((style) => style.getAttribute('data-vite-dev-id'))");
        const component = ids.filter((id) => id.includes('/dist/') && !id.endsWith('/styles.css'));
        if (component.length > 0) {
            throw new Error(`${component.length} component stylesheets loaded in dev, such as ${component[0]}`);
        }
    },
};

function semiPageChecks(prefixCls = 'semi', extra: PageCheck[] = []): PageCheck[] {
    return [
        ssrText('ssr-input', ['InputValueProbe']),
        ssrText('ssr-table', ['CellAlice', 'CellBob', 'CellCarol']),
        ssrText('ssr-date', ['2026-10-01']),
        // Before the checks that open overlays, which add ids of their own
        idsStable(),
        primaryButton('#btn-primary', prefixCls),
        tooltipOpen('TooltipOpenByDefault'),
        selectOpens('#select-probe', 'OptC'),
        tooltipHover('#tooltip-trigger', 'TooltipHover'),
        modalOpens('#btn-modal', 'ModalTitle'),
        toastShows('#btn-toast', 'ToastShown'),
        ...extra,
    ];
}

function page(name: string, path: string, checks: PageCheck[]): HostPage {
    return { name, path, ready: 'body[data-hydrated]', checks };
}

const lang = langIsolation('/lang', { en: 'placeholder="Select date"', zh: 'placeholder="请选择日期"' });
const DEV_COMMAND = ['react-router', 'dev', '--port', '{port}', '--strictPort'];
const BUILD = { command: ['react-router', 'build'] };

function dev(pages: HostPage[], withLang = true): ServerStep {
    return { command: DEV_COMMAND, pages, checks: withLang ? [lang] : [] };
}

function prod(pages: HostPage[], { withLang = true, entry = 'build/server/index.js' } = {}): ServerStep {
    return { command: ['react-router-serve', entry], pages, checks: withLang ? [lang] : [] };
}

const defaultPages = [page('home', '/', semiPageChecks()), page('all-exports', '/all-exports', [allExports('#all-exports')])];

// Home shows the other components keep their styles under Preflight
const tailwindPages = [page('home', '/', semiPageChecks()), page('tailwind', '/tailwind', [tailwindCoexist(), tailwindFirstPaint()])];

const rscPages = [page('home', '/', semiPageChecks()), page('server-wrapped', '/server-wrapped', semiPageChecks()), page('server-direct', '/server-direct', [ssrText('ssr-button', ['ServerDirectButton']), primaryButton('#btn-primary')])];

export default {
    deps: {
        '@fibrae/semi-ai-react': '*',
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-ui-react': '*',
        '@fibrae/semi-vite-plugin': '*',
        '@react-router/dev': '8.5.0',
        '@react-router/node': '8.5.0',
        '@react-router/serve': '8.5.0',
        isbot: '5.2.2',
        react: '19.3.1',
        'react-dom': '19.3.1',
        'react-router': '8.5.0',
        vite: '8.3.5',
    },
    // A variant registers only the extra routes it checks, so the other variants never build them
    variants: [
        {
            name: 'default',
            dev: dev(defaultPages),
            build: BUILD,
            prod: prod(defaultPages),
        },
        {
            name: 'server-bundles',
            build: BUILD,
            // serverBundles moves the server entry under the bundle id
            prod: prod([page('home', '/', semiPageChecks())], { entry: 'build/server/main/index.js' }),
        },
        {
            name: 'prefix',
            dev: dev([page('home', '/', semiPageChecks('my'))]),
            build: BUILD,
            prod: prod([page('home', '/', semiPageChecks('my'))]),
        },
        {
            name: 'omit-css',
            dev: dev([page('home', '/', semiPageChecks('semi', [noComponentCss]))]),
            build: BUILD,
            prod: prod([page('home', '/', semiPageChecks())]),
        },
        {
            name: 'tailwind',
            deps: { '@tailwindcss/vite': '4.3.3', tailwindcss: '4.3.3' },
            dev: dev(tailwindPages),
            build: BUILD,
            prod: prod(tailwindPages),
        },
        {
            name: 'rsc',
            deps: { '@vitejs/plugin-rsc': '0.5.26', 'react-server-dom-webpack': '19.3.1' },
            dev: dev(rscPages, false),
            build: BUILD,
            prod: prod(rscPages, { withLang: false }),
        },
    ],
    expectedFailures: [],
} satisfies Host;
