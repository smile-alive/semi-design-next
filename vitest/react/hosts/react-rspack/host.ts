// Client-only React with Rspack 2, written as the build-plugin section of the getting-started page does: the default
// prefix and layered styles need no Semi plugin, only a native `type: 'css'` rule; the `prefix` variant uses
// `new SemiRspackPlugin({ prefixCls })`. The TSX rule, the HTML plugin and the static server are the app's own.
// The app lives in `app/`.
import { modalOpens, primaryButton, selectOpens } from '../../../hosts/checks.ts';
import type { Host, HostPage } from '../../../hosts/types.ts';

function page(prefixCls: string): HostPage {
    return { name: 'home', path: '/', ready: 'body[data-hydrated]', checks: [primaryButton('#btn-primary', prefixCls), selectOpens('#select-probe', 'OptC'), modalOpens('#btn-modal', 'ModalTitle')] };
}

function steps(prefixCls = 'semi') {
    return {
        dev: { command: ['rspack', 'dev', '--port', '{port}'], pages: [page(prefixCls)] },
        build: { command: ['rspack', 'build', '--mode', 'production'] },
        // serve moves to another port when this one is taken unless told not to
        prod: { command: ['serve', '--listen', '{port}', '--no-port-switching', 'dist'], pages: [page(prefixCls)] },
    };
}

export default {
    deps: {
        '@fibrae/semi-icons-react': '*',
        '@fibrae/semi-rspack-plugin': '*',
        '@fibrae/semi-ui-react': '*',
        '@rspack/cli': '2.2.9',
        '@rspack/core': '2.2.9',
        '@rspack/dev-server': '2.2.1',
        react: '19.3.1',
        'react-dom': '19.3.1',
        serve: '14.2.6',
    },
    variants: [
        { name: 'default', ...steps() },
        { name: 'prefix', ...steps('my') },
    ],
    expectedFailures: [],
} satisfies Host;
