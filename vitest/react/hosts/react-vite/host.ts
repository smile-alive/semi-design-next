// Client-only React with Vite, written as the getting-started page does: `vite build` needs the Semi plugin, the dev
// server does not (the `no-plugin` variant). The tailwind, css-modules, panda and stylex variants follow the matching
// sections of the styling page. The app lives in `app/`.
import { modalOpens, primaryButton, selectOpens, styleOverride, tailwindCoexist } from '../../../hosts/checks.ts';
import type { Host, HostPage, Variant } from '../../../hosts/types.ts';

function page(checks: HostPage['checks']): HostPage {
    return { name: 'home', path: '/', ready: 'body[data-hydrated]', checks };
}

const defaultChecks = [primaryButton('#btn-primary'), selectOpens('#select-probe', 'OptC'), modalOpens('#btn-modal', 'ModalTitle')];
const tailwindChecks = [tailwindCoexist()];
const styleChecks = [styleOverride()];

function dev(checks: HostPage['checks']): Variant['dev'] {
    return { command: ['vite', '--strictPort', '--port', '{port}'], pages: [page(checks)] };
}

function steps(checks: HostPage['checks']) {
    return {
        dev: dev(checks),
        build: { command: ['vite', 'build'] },
        prod: { command: ['vite', 'preview', '--strictPort', '--port', '{port}'], pages: [page(checks)] },
    };
}

export default {
    deps: {
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-ui-react': '*',
        '@fibrae/semi-vite-plugin': '*',
        '@vitejs/plugin-react': '6.1.2',
        react: '19.3.1',
        'react-dom': '19.3.1',
        vite: '8.3.5',
    },
    variants: [
        { name: 'default', ...steps(defaultChecks) },
        { name: 'no-plugin', dev: dev(defaultChecks) },
        {
            name: 'tailwind',
            deps: { '@tailwindcss/vite': '4.3.3', tailwindcss: '4.3.3' },
            ...steps(tailwindChecks),
        },
        { name: 'css-modules', ...steps(styleChecks) },
        {
            name: 'panda',
            deps: { '@pandacss/dev': '2.6.0', '@pandacss/preset-base': '2.6.0', '@pandacss/preset-panda': '2.6.0', '@pandacss/vite': '2.6.0' },
            ...steps(styleChecks),
        },
        {
            name: 'stylex',
            deps: { '@stylexjs/stylex': '0.19.2', '@stylexjs/unplugin': '0.19.2' },
            ...steps(styleChecks),
        },
    ],
    expectedFailures: [],
} satisfies Host;
