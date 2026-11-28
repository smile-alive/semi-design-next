import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadNuxt } from '@nuxt/kit';
import type { EnvironmentOptions, Plugin } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test';
import semiNuxt from '../dist/module.mjs';

// loadNuxt resolves `nuxt` from cwd, so it must run from the package, not from a temp dir; build artifacts go to a temp dir
let buildDir: string;
beforeAll(() => {
    buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'semi-nuxt-'));
});
afterAll(() => {
    fs.rmSync(buildDir, { recursive: true, force: true });
});

function loadWithModule(overrides: Record<string, unknown>, cwd = path.join(import.meta.dirname, '..')) {
    return loadNuxt({ cwd, dotenv: { cwd: buildDir, fileName: [] }, overrides: { buildDir, modules: [semiNuxt], telemetry: false, ...overrides } });
}

async function viteConfigOf(semi?: Record<string, unknown>, environments?: Record<string, EnvironmentOptions>) {
    const nuxt = await loadWithModule(semi ? { semi } : {});
    try {
        const ctx = { nuxt, config: { plugins: [] as Plugin[][], ...(environments && { environments }) } };
        await nuxt.callHook('vite:extend', ctx);
        return ctx.config.plugins.flat();
    } finally {
        await nuxt.close();
    }
}

// Option forwarding is visible in the optimizer plugins semi-vite adds for dev pre-bundling
async function optimizerPlugins(plugins: Plugin[]) {
    const theme = plugins.find((plugin) => plugin.name === 'semi-theme');
    assert.ok(typeof theme?.config === 'function');
    const result = (await theme.config.call({} as never, {}, { command: 'serve', mode: 'development' })) as unknown as { optimizeDeps: { rolldownOptions: { plugins: { name: string }[] } } };
    return result.optimizeDeps.rolldownOptions.plugins.map((plugin) => plugin.name);
}

describe('vite:extend 注册 semi-vite 插件', () => {
    test('默认注册插件且不加预构建插件', async () => {
        const defaults = await viteConfigOf(undefined);
        expect(
            defaults.some((plugin) => plugin.name === 'semi-theme'),
            'the module registers the semi-vite plugin'
        ).toBe(true);
        expect(await optimizerPlugins(defaults), 'without options neither the prefix nor the omitCss pre-bundle plugin is added').toStrictEqual([]);
    });

    test('environment API 下插件作用于 ssr 环境', async () => {
        // With viteEnvironmentApi Nuxt scopes added plugins to its client/ssr environments instead of pushing them directly
        const scoped = await viteConfigOf(undefined, { client: {}, ssr: {} });
        const scopedTheme = scoped.find((plugin) => plugin.name === 'semi-theme');
        assert.ok(scopedTheme, 'the plugin is registered under the environment API');
        expect(typeof scopedTheme.applyToEnvironment === 'function' && scopedTheme.applyToEnvironment.call({} as never, { name: 'ssr' } as never), 'the plugin applies to the ssr environment').toBeTruthy();
    });

    test('`semi` 配置键原样传给插件', async () => {
        expect(await optimizerPlugins(await viteConfigOf({ prefixCls: 'my', omitCss: true })), 'the `semi` config key reaches the plugin unchanged').toStrictEqual(['semi-theme:prefix-env', 'semi-theme:omit-css']);
    });
});

describe('features.inlineStyles', () => {
    async function inlineStylesOf(overrides: Record<string, unknown>, cwd?: string) {
        const nuxt = await loadWithModule(overrides, cwd);
        try {
            return nuxt.options.features.inlineStyles;
        } finally {
            await nuxt.close();
        }
    }

    test('用户未设置时关闭', async () => {
        expect(await inlineStylesOf({}), 'without a user setting the module turns off inlined component styles').toBe(false);
    });

    test('用户显式设置时保留', async () => {
        expect(await inlineStylesOf({ features: { inlineStyles: true } }), 'a loadNuxt override keeps its inlineStyles').toBe(true);
        expect(await inlineStylesOf({}, path.join(import.meta.dirname, 'inline-styles')), 'nuxt.config inlineStyles is kept').toBe(true);
        expect(await inlineStylesOf({}, path.join(import.meta.dirname, 'inline-styles-rc')), '.nuxtrc inlineStyles is kept').toBe(true);
        expect(await inlineStylesOf({ experimental: { inlineSSRStyles: true } }), 'the legacy inlineSSRStyles key is kept').toBe(true);
        const inlineOwn = (id?: string) => !!id?.includes('/pages/');
        expect(await inlineStylesOf({ experimental: { inlineSSRStyles: inlineOwn } }), 'a legacy inlineSSRStyles function is kept').toBe(inlineOwn);
    });
});
