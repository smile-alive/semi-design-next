// Client-only React with webpack 5, written as the build-plugin section of the getting-started page does: the default
// prefix and layered styles need no Semi plugin, only a rule for `.css` imports (css-loader with style-loader, which
// applies the CSS); the `prefix` variant uses `new SemiWebpackPlugin({ prefixCls })`. The loader rule for TSX, the HTML
// plugin and the static server are the app's own, not Semi's. The app lives in `app/`.
import { modalOpens, primaryButton, selectOpens } from '../../../hosts/checks.ts';
import type { Host, HostPage } from '../../../hosts/types.ts';

function page(prefixCls: string): HostPage {
    return { name: 'home', path: '/', ready: 'body[data-hydrated]', checks: [primaryButton('#btn-primary', prefixCls), selectOpens('#select-probe', 'OptC'), modalOpens('#btn-modal', 'ModalTitle')] };
}

function steps(prefixCls = 'semi') {
    return {
        dev: { command: ['webpack', 'serve', '--mode', 'development', '--port', '{port}'], pages: [page(prefixCls)] },
        build: { command: ['webpack', '--mode', 'production'] },
        // serve moves to another port when this one is taken unless told not to
        prod: { command: ['serve', '--listen', '{port}', '--no-port-switching', 'dist'], pages: [page(prefixCls)] },
    };
}

export default {
    deps: {
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-ui-react': '*',
        '@fibrae/semi-webpack-plugin': '*',
        '@swc/core': '1.16.20',
        'css-loader': '7.1.5',
        'html-webpack-plugin': '5.6.8',
        react: '19.3.1',
        'react-dom': '19.3.1',
        serve: '14.2.6',
        'style-loader': '4.0.0',
        'swc-loader': '0.2.7',
        webpack: '5.112.2',
        'webpack-cli': '7.2.3',
        'webpack-dev-server': '6.1.0',
    },
    allowBuilds: { '@swc/core': true },
    variants: [
        { name: 'default', ...steps() },
        { name: 'prefix', ...steps('my') },
    ],
    expectedFailures: [],
} satisfies Host;
