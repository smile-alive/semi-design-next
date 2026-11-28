// Client-only Vue 3 on Rspack 2 with vue-loader, the app in `app/`. The getting-started page says Rspack needs a rule that
// treats `.css` imports as CSS (`type: 'css'`) and no Semi plugin for the default prefix.
import { modalOpens, primaryButton } from '../../../hosts/checks.ts';
import type { Host, ServerStep } from '../../../hosts/types.ts';

const checks = [primaryButton('#primary-button'), modalOpens('#open-modal', 'Host modal body')];
const pages = [{ name: 'home', path: '/', ready: 'body[data-hydrated]', checks }];

// The Rspack dev server exits when an explicit port is taken
const dev: ServerStep = { command: ['rspack', 'serve', '--mode', 'development', '--port', '{port}'], pages };

const prod: ServerStep = { command: ['serve', 'dist', '--listen', '{port}', '--no-port-switching'], pages };

export default {
    deps: {
        '@rspack/core': '2.2.9',
        '@rspack/cli': '2.2.9',
        '@rspack/dev-server': '2.2.1',
        'vue-loader': '17.4.2',
        serve: '14.2.6',
        vue: '3.5.44',
        '@fibrae/semi-ui-vue': '*',
    },
    variants: [{ name: 'default', dev, build: { command: ['rspack', 'build', '--mode', 'production'] }, prod }],
    expectedFailures: [],
} satisfies Host;
