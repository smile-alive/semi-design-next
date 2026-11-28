// Client-only Solid app on rspack 2, plugin-less in the default variant and with `new SemiRspackPlugin({ prefixCls })` in `prefix`: babel-loader with babel-preset-solid compiles the app, CSS
// goes through the native `type: 'css'` rule from the getting-started page, and the Solid packages resolve to their
// `default` export condition (`dist/*.js`, already compiled for the DOM).
import { modalOpens, primaryButton } from '../../../hosts/checks.ts';
import type { Host, HostPage, ServerStep } from '../../../hosts/types.ts';

function page(prefixCls: string): HostPage {
    return {
        name: 'home',
        path: '/',
        ready: 'body[data-hydrated]',
        checks: [primaryButton('#btn-primary', prefixCls), modalOpens('#open-modal', 'ModalBody')],
    };
}

function server(command: string[], prefixCls: string): ServerStep {
    return { command, pages: [page(prefixCls)] };
}

function steps(prefixCls = 'semi') {
    return {
        // The rspack dev server exits when an explicit port is taken; only `port: 'auto'` moves on
        dev: server(['rspack', 'serve', '--mode', 'development', '--port', '{port}'], prefixCls),
        build: { command: ['rspack', 'build', '--mode', 'production'] },
        // `serve` silently switches ports unless told not to
        prod: server(['serve', 'dist', '--no-port-switching', '-l', '{port}'], prefixCls),
    };
}

export default {
    deps: {
        '@babel/core': '7.29.0',
        '@babel/preset-typescript': '7.29.16',
        '@fibrae/semi-rspack-plugin': '*',
        '@fibrae/semi-ui-solid': '*',
        '@rspack/cli': '2.2.9',
        '@rspack/core': '2.2.9',
        '@rspack/dev-server': '2.2.1',
        'babel-loader': '10.1.1',
        'babel-preset-solid': '1.9.16',
        serve: '14.2.6',
        'solid-js': '1.9.17',
    },
    variants: [
        { name: 'default', ...steps() },
        { name: 'prefix', ...steps('my') },
    ],
    expectedFailures: [],
} satisfies Host;
