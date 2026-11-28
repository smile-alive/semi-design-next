// Client-only Vue 3 on webpack 5 with vue-loader, the app in `app/`. The getting-started page says webpack needs a rule
// that handles `.css` imports (css-loader) and no Semi plugin for the default prefix; style-loader applies the CSS, which
// the page does not mention.
import { modalOpens, primaryButton } from '../../../hosts/checks.ts';
import type { Host, ServerStep } from '../../../hosts/types.ts';

const checks = [primaryButton('#primary-button'), modalOpens('#open-modal', 'Host modal body')];
const pages = [{ name: 'home', path: '/', ready: 'body[data-hydrated]', checks }];

// webpack-dev-server exits when an explicit port is taken
const dev: ServerStep = { command: ['webpack', 'serve', '--mode', 'development', '--port', '{port}'], pages };

const prod: ServerStep = { command: ['serve', 'dist', '--listen', '{port}', '--no-port-switching'], pages };

export default {
    deps: {
        webpack: '5.112.2',
        'webpack-cli': '7.2.3',
        'webpack-dev-server': '6.1.0',
        'html-webpack-plugin': '5.6.8',
        'vue-loader': '17.4.2',
        '@swc/core': '1.16.20',
        'swc-loader': '0.2.7',
        'css-loader': '7.1.5',
        'style-loader': '4.0.0',
        serve: '14.2.6',
        vue: '3.5.44',
        '@fibrae/semi-ui-vue': '*',
    },
    allowBuilds: { '@swc/core': true },
    variants: [{ name: 'default', dev, build: { command: ['webpack', '--mode', 'production'] }, prod }],
    expectedFailures: [],
} satisfies Host;
