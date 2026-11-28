// Client-only Vue 3 on Vite with @vitejs/plugin-vue, the app in `app/`, written the way the getting-started page tells
// users to: the Semi plugin for `vite build` (the `no-plugin` variant checks that the dev server works without it) and
// `@fibrae/semi-ui-vue/tokens` imported first. The `tailwind`, `css-modules`, `panda` and `stylex` variants follow the
// matching sections of the styling page.
import { modalOpens, primaryButton, styleOverride, tailwindCoexist } from '../../../hosts/checks.ts';
import type { Host, HostPage, PageCheck, ServerStep, Variant } from '../../../hosts/types.ts';

const hydrated = 'body[data-hydrated]';

function page(checks: PageCheck[]): HostPage {
    return { name: 'home', path: '/', ready: hydrated, checks };
}

function dev(checks: PageCheck[]): ServerStep {
    // --strictPort: without it Vite moves to another port when this one is taken
    return { command: ['vite', '--port', '{port}', '--strictPort'], pages: [page(checks)] };
}

function prod(checks: PageCheck[]): ServerStep {
    return { command: ['vite', 'preview', '--port', '{port}', '--strictPort'], pages: [page(checks)] };
}

const build = { command: ['vite', 'build'] };

const defaultChecks = [primaryButton('#primary-button'), modalOpens('#open-modal', 'Host modal body')];
const tailwindChecks = [tailwindCoexist()];
const styleChecks = [styleOverride()];

const variants: Variant[] = [
    { name: 'default', dev: dev(defaultChecks), build, prod: prod(defaultChecks) },
    { name: 'no-plugin', dev: dev(defaultChecks) },
    {
        name: 'tailwind',
        deps: { tailwindcss: '4.3.3', '@tailwindcss/vite': '4.3.3' },
        dev: dev(tailwindChecks),
        build,
        prod: prod(tailwindChecks),
    },
    {
        name: 'css-modules',
        dev: dev(styleChecks),
        build,
        prod: prod(styleChecks),
    },
    {
        name: 'panda',
        deps: { '@pandacss/dev': '2.6.0', '@pandacss/preset-base': '2.6.0', '@pandacss/preset-panda': '2.6.0', '@pandacss/vite': '2.6.0' },
        dev: dev(styleChecks),
        build,
        prod: prod(styleChecks),
    },
    {
        name: 'stylex',
        deps: { '@stylexjs/stylex': '0.19.2', '@stylexjs/unplugin': '0.19.2' },
        dev: dev(styleChecks),
        build,
        prod: prod(styleChecks),
    },
];

export default {
    deps: {
        vite: '8.3.5',
        '@vitejs/plugin-vue': '6.0.10',
        vue: '3.5.44',
        '@fibrae/semi-ui-vue': '*',
        '@fibrae/semi-vite-plugin': '*',
    },
    variants,
    expectedFailures: [],
} satisfies Host;
