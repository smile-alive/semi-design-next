// Client-only Solid app on webpack 5, plugin-less in the default variant and with `new SemiWebpackPlugin({ prefixCls })` in `prefix`: babel-loader with babel-preset-solid compiles the app, and
// the Solid packages resolve to their `default` export condition (`dist/*.js`, already compiled for the DOM).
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
        // webpack-dev-server exits when an explicit port is taken; only `port: 'auto'` moves on
        dev: server(['webpack', 'serve', '--mode', 'development', '--port', '{port}'], prefixCls),
        build: { command: ['webpack', '--mode', 'production'] },
        // `serve` silently switches ports unless told not to
        prod: server(['serve', 'dist', '--no-port-switching', '-l', '{port}'], prefixCls),
    };
}

export default {
    deps: {
        '@babel/core': '7.29.0',
        '@babel/preset-typescript': '7.29.16',
        '@fibrae/semi-ui-solid': '*',
        '@fibrae/semi-webpack-plugin': '*',
        'babel-loader': '10.1.1',
        'babel-preset-solid': '1.9.16',
        'css-loader': '7.1.5',
        'html-webpack-plugin': '5.6.8',
        serve: '14.2.6',
        'solid-js': '1.9.17',
        'style-loader': '4.0.0',
        webpack: '5.112.2',
        'webpack-cli': '7.2.3',
        'webpack-dev-server': '6.1.0',
    },
    variants: [
        { name: 'default', ...steps() },
        { name: 'prefix', ...steps('my') },
    ],
    expectedFailures: [],
} satisfies Host;
