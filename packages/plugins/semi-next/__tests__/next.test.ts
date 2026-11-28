import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, test } from 'vite-plus/test';
import SemiWebpackPlugin from '@fibrae/semi-webpack-plugin';
import semiNext from '../dist/index.mjs';

// semiNext returns an untyped Next config and semi-next has no webpack dependency, so stub the fields it touches
interface WebpackConfig {
    plugins: SemiWebpackPlugin[];
}

delete process.env.TURBOPACK;
let userWebpackCalled = false;
const svgRule = { loaders: ['svg-loader'], as: '*.js' };
const nextConfig = semiNext()({
    reactStrictMode: true,
    transpilePackages: ['my-lib', '@fibrae/semi-ui-react'],
    turbopack: { resolveAlias: { a: 'b' }, rules: { '*.svg': svgRule } },
    webpack(config: WebpackConfig) {
        userWebpackCalled = true;
        return config;
    },
});

test('保留原配置并合并 transpilePackages', () => {
    expect(nextConfig.reactStrictMode, 'original next config fields should be kept').toBe(true);
    expect(nextConfig.transpilePackages, 'transpilePackages are merged without duplicates').toStrictEqual(['my-lib', '@fibrae/semi-ui-react', '@fibrae/semi-ai-react', '@fibrae/semi-icons-react']);
});

test('不设选项时保留用户的 turbopack 配置且不加规则', () => {
    const { turbopack } = nextConfig;
    expect(turbopack.resolveAlias, 'other turbopack fields should be kept').toStrictEqual({ a: 'b' });
    expect(turbopack.rules['*.svg'], 'user rules should be kept').toBe(svgRule);
    expect(Object.keys(turbopack.rules), 'without omitCss or prefixCls no rule is added').toStrictEqual(['*.svg']);
});

test('webpack() 调用用户函数，不设选项时不挂插件', () => {
    const config: WebpackConfig = { plugins: [] };
    const result = nextConfig.webpack(config, { isServer: true });
    expect(result, 'user webpack function result should be returned').toBe(config);
    expect(userWebpackCalled, 'user webpack function should be called').toBe(true);
    expect(config.plugins.length, 'without options Next loads the published .css and no plugin is added').toBe(0);
});

test('omitCss 与 prefixCls 生成 turbopack 规则并挂 SemiWebpackPlugin', () => {
    const omitted = semiNext({ omitCss: true, prefixCls: 'my' })();
    const [omitRule, prefixRule] = omitted.turbopack.rules['*.js'];
    expect('node_modules/@fibrae/semi-icons-react/dist/components/icon.js').toMatch(omitRule.condition.path);
    expect('node_modules/@fibrae/semi-foundation/dist/button/foundation.js', 'foundation JS imports no CSS').not.toMatch(omitRule.condition.path);
    expect('node_modules/@fibrae/semi-foundation/dist/base/env.js').toMatch(prefixRule.condition.path);
    expect(prefixRule.loaders[0].options).toStrictEqual({ replacers: { BASE_CLASS_PREFIX: 'my' } });
    for (const loader of [omitRule.loaders[0], prefixRule.loaders[0].loader]) {
        expect(fs.existsSync(loader), `${loader} should be an absolute path to a published loader`).toBe(true);
    }
    const omitConfig: WebpackConfig = { plugins: [] };
    omitted.webpack(omitConfig, { isServer: false });
    expect(omitConfig.plugins[0], 'omitCss adds the SemiWebpackPlugin').toBeInstanceOf(SemiWebpackPlugin);
    expect(omitConfig.plugins[0].options, 'options are forwarded').toStrictEqual({ omitCss: true, prefixCls: 'my' });
});

test('webpack 下的选项校验', () => {
    expect(() => semiNext({ prefixCls: 'custom' })(), 'prefixCls without omitCss fails at config time under either bundler').toThrow(/prefixCls needs omitCss: true/);
    expect(() => semiNext({ omitCss: true, cssLayer: false })().webpack({ plugins: [] }, { isServer: false }), 'style options with omitCss fail instead of being ignored').toThrow(/cssLayer has no effect with omitCss/);
    expect(() => semiNext({ omitCss: true })({ turbopack: { rules: { '*.js': svgRule } } }), 'a user rule on the same glob fails instead of being replaced').toThrow(/turbopack\.rules\["\*\.js"\] is set by semi-next/);
});

describe('Turbopack', () => {
    beforeEach(() => {
        process.env.TURBOPACK = 'auto';
    });
    afterEach(() => {
        delete process.env.TURBOPACK;
    });

    test('选项校验', () => {
        expect(() => semiNext({ cssLayer: false })(), 'webpack-only options fail under Turbopack').toThrow(/cssLayer only works with webpack/);
        expect(() => semiNext({ extractCssOptions: { loader: 'x' } })()).toThrow(/extractCssOptions only works with webpack/);
        expect(() => semiNext({ prefixCls: 'my' })()).toThrow(/prefixCls needs omitCss: true/);
        expect(() => semiNext({ prefixCls: 'my', omitCss: true })()).not.toThrow();
    });
});
