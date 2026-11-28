// Client-only Solid app on Vite with vite-plugin-solid and the Semi plugin (`plugins: [solid(), semi()]`), as the
// getting-started page prescribes for Solid. vite-plugin-solid compiles the Solid packages' `solid` export condition
// (`dist/*.jsx`) with the app. The `tailwind`, `css-modules`, `panda` and `stylex` variants follow the matching sections
// of the styling page.
import { modalOpens, primaryButton, styleOverride, tailwindCoexist } from '../../../hosts/checks.ts';
import type { Host, HostPage, ServerStep, Variant } from '../../../hosts/types.ts';

// Set from onMount, so it exists only once the app is running in the browser
const mounted = 'body[data-hydrated]';

const styled: HostPage = {
    name: 'home',
    path: '/',
    ready: mounted,
    checks: [styleOverride()],
};

const basic: HostPage = {
    name: 'home',
    path: '/',
    ready: mounted,
    checks: [primaryButton('#btn-primary'), modalOpens('#open-modal', 'ModalBody')],
};

const tailwind: HostPage = {
    name: 'home',
    path: '/',
    ready: mounted,
    checks: [tailwindCoexist()],
};

function variant(name: string, page: HostPage, extra?: Pick<Variant, 'deps'>): Variant {
    const server = (command: string[]): ServerStep => ({ command, pages: [page] });
    return {
        name,
        ...extra,
        dev: server(['vite', '--port', '{port}', '--strictPort']),
        build: { command: ['vite', 'build'] },
        prod: server(['vite', 'preview', '--port', '{port}', '--strictPort']),
    };
}

export default {
    deps: {
        '@fibrae/semi-ui-solid': '*',
        '@fibrae/semi-vite-plugin': '*',
        'solid-js': '1.9.17',
        vite: '8.3.5',
        'vite-plugin-solid': '2.11.14',
    },
    variants: [
        variant('default', basic),
        variant('tailwind', tailwind, {
            deps: { '@tailwindcss/vite': '4.3.3', tailwindcss: '4.3.3' },
        }),
        variant('css-modules', styled),
        variant('panda', styled, {
            deps: { '@pandacss/dev': '2.6.0', '@pandacss/preset-base': '2.6.0', '@pandacss/preset-panda': '2.6.0', '@pandacss/vite': '2.6.0' },
        }),
        variant('stylex', styled, {
            deps: { '@stylexjs/stylex': '0.19.2', '@stylexjs/unplugin': '0.19.2' },
        }),
    ],
    expectedFailures: [],
} satisfies Host;
