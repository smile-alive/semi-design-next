import type { TestProjectInlineConfiguration } from 'vite-plus';
import { frameworks } from '../lint/index.ts';
import { semiInlineJsonWorker, semiStubStyles } from '../vite.semi.ts';
import { browserBase, browserStyles, jsdomBase, nodeBase, type TestFramework } from './framework.ts';
import { react } from './react/index.ts';
import { solid } from './solid/index.ts';
import { svelte } from './svelte/index.ts';
import { vue } from './vue/index.ts';

// A new framework adds vitest/<name>/index.ts and an entry here
const testFrameworks: TestFramework[] = [react, vue, solid, svelte];

// Framework-free packages only; framework files are excluded by lint's frameworks so each file lands in one project
const commonPackages = '{shared/semi-foundation,shared/semi-ai-foundation,shared/semi-icons-core,shared/semi-animation,shared/semi-polyfill,plugins/semi-scss-compile}';
const frameworkFiles = frameworks.flatMap((framework) => framework.files);

const common: TestProjectInlineConfiguration = {
    extends: true,
    plugins: [semiStubStyles],
    test: {
        ...jsdomBase,
        name: 'common',
        include: [`packages/${commonPackages}/**/__tests__/**/*.test.{ts,tsx}`, 'website/src/**/__tests__/**/*.test.ts', 'lint/**/__tests__/**/*.test.ts', 'scripts/**/__tests__/*.test.ts', 'vitest/specs/__tests__/*.test.ts', 'vitest/utils/apg/__tests__/*.test.ts'],
        exclude: [...jsdomBase.exclude, ...frameworkFiles],
        setupFiles: ['./vitest/vitest.setup.ts'],
    },
};

const commonSsr: TestProjectInlineConfiguration = {
    extends: true,
    plugins: [semiStubStyles],
    test: {
        ...nodeBase,
        name: 'common-ssr',
        include: [`packages/${commonPackages}/**/__tests__/**/*.ssr.test.{ts,tsx}`],
        exclude: [...nodeBase.exclude, ...frameworkFiles],
    },
};

// jsdomBase's exclude drops browser tests, so the browser project sets its own
const commonBrowser: TestProjectInlineConfiguration = {
    extends: true,
    css: browserStyles,
    plugins: [semiInlineJsonWorker],
    test: {
        ...browserBase(),
        name: 'common-browser',
        include: [`packages/${commonPackages}/**/__tests__/**/*.browser.test.{ts,tsx}`],
        exclude: ['**/node_modules/**', ...frameworkFiles],
        setupFiles: ['./vitest/browser.setup.ts'],
    },
};

// Plugin tests run real bundlers against each plugin's built dist, so they need the plugin packages built first; the
// project exists only when named (`--project plugins`), which keeps `pnpm test` and coverage runnable without a build
const pluginsSelected = process.argv.some((arg, index) => arg === '--project=plugins' || (arg === '--project' && process.argv[index + 1] === 'plugins'));
const plugins: TestProjectInlineConfiguration = {
    extends: true,
    test: {
        ...nodeBase,
        name: 'plugins',
        include: ['packages/plugins/{semi-vite,semi-webpack,semi-rspack,semi-next,semi-nuxt}/__tests__/*.test.ts'],
        // a cold loadNuxt and the bundler builds outlast the 5s default
        testTimeout: 60_000,
        hookTimeout: 60_000,
    },
};

export const testProjects = [common, commonSsr, commonBrowser, ...testFrameworks.flatMap((framework) => framework.projects), ...(pluginsSelected ? [plugins] : [])];

const coverages = testFrameworks.flatMap((framework) => (framework.coverage ? [framework.coverage] : []));

export const coverageFiles = {
    include: ['packages/shared/{semi-foundation,semi-ai-foundation}/src/**/*.{js,jsx,mjs,ts,tsx}', ...coverages.flatMap((coverage) => coverage.include)],
    exclude: ['packages/**/__tests__/**', 'packages/shared/semi-foundation/src/locale/**', ...coverages.flatMap((coverage) => coverage.exclude)],
    // Measured coverage rounded down; raise as coverage grows
    thresholds: Object.assign({ statements: 97, branches: 92, functions: 97, lines: 97 }, ...coverages.map((coverage) => coverage.thresholds)),
};
