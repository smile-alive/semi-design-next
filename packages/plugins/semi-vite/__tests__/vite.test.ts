import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, createServer, resolveConfig, type PluginOption } from 'vite';
import { beforeAll, describe, expect, test } from 'vite-plus/test';
import { semiTheming, type SemiVitePluginOptions } from '../dist/index.mjs';

const fixture = path.join(import.meta.dirname, 'fixture');

function write(p: string, content: string) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
}

// Shipped stylesheets load the theme through the plugin's `semi:theme` importer
const BUTTON_SCSS = '@use "semi:theme" as *;\n@use "variables" as *;\n\n.#{$prefix}-button {\n    color: $color-primary;\n    font-size: $font-size-small;\n}\n';
const VARIABLES_SCSS = '@use "semi:theme" as *;\n\n$font-size-small: 12px;\n';

function setupFixtureNodeModules() {
    const nodeModules = path.join(fixture, 'node_modules');
    const nm = path.join(nodeModules, '@fibrae');
    fs.rmSync(nodeModules, { recursive: true, force: true });

    // Foundation dependencies for the Solid pre-bundle list: one with a root entry, one with subpath exports only
    write(path.join(nodeModules, 'cjs-dep/package.json'), JSON.stringify({ name: 'cjs-dep', version: '0.0.0', main: 'index.js' }));
    write(path.join(nodeModules, 'cjs-dep/index.js'), 'module.exports = 1;\n');
    write(path.join(nodeModules, 'subpath-only/package.json'), JSON.stringify({ name: 'subpath-only', version: '0.0.0', exports: { './x': './x.js', './esm': { import: './esm.js' }, './package.json': './package.json' } }));
    write(path.join(nodeModules, 'subpath-only/x.js'), 'module.exports = 1;\n');
    write(path.join(nodeModules, 'subpath-only/esm.js'), 'export default 1;\n');

    write(
        path.join(nm, 'semi-foundation/package.json'),
        JSON.stringify(
            {
                name: '@fibrae/semi-foundation',
                version: '0.0.0',
                dependencies: { 'cjs-dep': '0.0.0', 'subpath-only': '0.0.0' },
                exports: {
                    './*.css': './dist/*.css',
                    './*.scss': './dist/*.scss',
                    './package.json': './package.json',
                    './*': './dist/*.js',
                },
            },
            null,
            2
        )
    );
    // The theme `semi:theme` serves, at the published path semi-foundation/dist/theme/
    write(path.join(nm, 'semi-foundation/dist/theme/index.scss'), "$prefix: 'semi';\n$color-primary: red;\n");
    write(path.join(nm, 'semi-foundation/dist/button.css'), '/* placeholder */\n');
    write(path.join(nm, 'semi-foundation/dist/button.scss'), BUTTON_SCSS);
    write(path.join(nm, 'semi-foundation/dist/variables.scss'), VARIABLES_SCSS);
    write(path.join(nm, 'semi-foundation/dist/env.js'), '"use strict";\nObject.defineProperty(exports, "__esModule", { value: true });\nexports.BASE_CLASS_PREFIX = void 0;\nexports.BASE_CLASS_PREFIX = \'semi\';\n');

    const uiExports = { '.': './dist/index.js', './package.json': './package.json', './*': './dist/*.js' };
    const packageExports: Record<string, Record<string, string>> = {
        'ui-react': { ...uiExports, './tailwind.css': './dist/tailwind.css' },
        'ui-vue': { ...uiExports, './tailwind.css': './dist/tailwind.css' },
        'ai-react': uiExports,
        'ai-vue': uiExports,
        'icons-vue': { '.': './dist/index.js', './lab': './dist/lab/index.js', './package.json': './package.json', './*': './dist/*.js' },
        // The `.jsx` tree the Solid packages publish for the `solid` condition
        'ui-solid': { './package.json': './package.json', './*': './dist/*.jsx' },
    };
    const packageJson = (name: string, dependencies: Record<string, string> = {}) => JSON.stringify({ name: `@fibrae/semi-${name}`, version: '0.0.0', dependencies, exports: packageExports[name] }, null, 2);

    write(path.join(nm, 'semi-ui-react/package.json'), packageJson('ui-react'));
    write(path.join(nm, 'semi-ui-react/dist/button.js'), "import './button.css';\n\nexport function Button() {\n    return 'button';\n}\n");
    write(path.join(nm, 'semi-ui-react/dist/client.js'), "'use client';\n\nexport const Client = 'client';\n");
    write(path.join(nm, 'semi-ui-react/dist/button.css'), '/* placeholder */\n');
    write(path.join(nm, 'semi-ui-react/dist/button.scss'), BUTTON_SCSS);
    write(path.join(nm, 'semi-ui-react/dist/variables.scss'), VARIABLES_SCSS);

    write(path.join(nm, 'semi-ui-solid/package.json'), packageJson('ui-solid', { '@fibrae/semi-foundation': '0.0.0' }));
    write(path.join(nm, 'semi-ui-solid/dist/sample.jsx'), "import './sample.css';\nexport const sample = 'ui-solid';\n");
    write(path.join(nm, 'semi-ui-solid/dist/sample.css'), '.plain-ui-solid { color: green; }\n');
    write(path.join(nm, 'semi-ui-solid/dist/sample.scss'), '@use "semi:theme" as *;\n.#{$prefix}-ui-solid { color: $color-primary; }\n');
    // ai-solid depends on foundation directly, as the published package does
    write(path.join(nm, 'semi-ai-solid/package.json'), packageJson('ai-solid', { '@fibrae/semi-ai-foundation': '0.0.0', '@fibrae/semi-foundation': '0.0.0' }));
    write(path.join(nm, 'semi-ai-foundation/package.json'), JSON.stringify({ name: '@fibrae/semi-ai-foundation', version: '0.0.0', dependencies: { '@fibrae/semi-foundation': '0.0.0', 'cjs-dep': '0.0.0' }, exports: { './package.json': './package.json', './*': './dist/*.js' } }));

    for (const name of ['ui-vue', 'icons-vue', 'ai-react', 'ai-vue']) {
        write(path.join(nm, `semi-${name}/package.json`), packageJson(name));
        write(path.join(nm, `semi-${name}/dist/sample.js`), `import './sample.css';\nexport const sample = '${name}';\n`);
        write(path.join(nm, `semi-${name}/dist/sample.css`), `.plain-${name} { color: green; }\n`);
        write(path.join(nm, `semi-${name}/dist/sample.scss`), `@use "semi:theme" as *;\n.#{$prefix}-${name} { color: $color-primary; }\n`);
    }
}

beforeAll(setupFixtureNodeModules);

async function runCase(label: string, options: SemiVitePluginOptions, entry = 'src/entry.js') {
    const outDir = path.join(import.meta.dirname, 'dist', label);

    await build({
        root: fixture,
        logLevel: 'error',
        configFile: false,
        build: {
            outDir,
            emptyOutDir: true,
            lib: {
                entry: path.join(fixture, entry),
                name: 'fixture',
                formats: ['es'],
                fileName: 'entry',
            },
            cssCodeSplit: false,
            rollupOptions: {
                output: { assetFileNames: 'assets/[name][extname]' },
            },
        },
        plugins: [semiTheming(options)],
    });

    const jsFile = fs.readdirSync(outDir).find((f) => /\.(c|m)?js$/.test(f));
    const assetsDir = path.join(outDir, 'assets');
    const cssFile = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).find((f) => f.endsWith('.css')) : undefined;

    const jsContent = jsFile ? fs.readFileSync(path.join(outDir, jsFile), 'utf-8') : '';
    const cssContent = cssFile ? fs.readFileSync(path.join(assetsDir, cssFile), 'utf-8') : '';

    return { jsContent, cssContent, hasCss: Boolean(cssFile) };
}

describe('fixture 构建', () => {
    test('prefixCls + cssLayer', async () => {
        const { jsContent, cssContent } = await runCase('full', {
            prefixCls: 'qiang',
            cssLayer: true,
        });
        expect(cssContent, 'cssLayer wrapper should be present').toMatch(/@layer\s+semi/);
        expect(cssContent, 'prefixCls should rewrite selector').toMatch(/\.qiang-button/);
        expect(cssContent, 'semi:theme comes from semi-foundation/theme').toMatch(/color:\s*red/);
        expect(cssContent, 'old prefix should not appear').not.toMatch(/\.semi-button/);
        expect(jsContent, 'env.js BASE_CLASS_PREFIX should be rewritten').toMatch(/BASE_CLASS_PREFIX\s*=\s*["']qiang["']/);
    });

    test('defaults (no prefix, CSS in the semi layer)', async () => {
        const { jsContent, cssContent } = await runCase('defaults', {});
        expect(cssContent, 'CSS is wrapped in the semi layer by default').toMatch(/@layer\s+semi/);
        expect(cssContent, 'default prefix `semi` should be kept').toMatch(/\.semi-button/);
        expect(cssContent, 'the component variable should be 12px').toMatch(/font-size:\s*12px/);
        expect(cssContent, 'semi:theme comes from semi-foundation/theme').toMatch(/color:\s*red/);
        expect(jsContent, 'env.js BASE_CLASS_PREFIX should be untouched').toMatch(/BASE_CLASS_PREFIX\s*=\s*["']semi["']/);
    });

    test('cssLayer: false (unlayered CSS)', async () => {
        const { cssContent } = await runCase('no-layer', {
            cssLayer: false,
        });
        expect(cssContent, 'no layer when cssLayer is false').not.toMatch(/@layer/);
        expect(cssContent, 'component CSS is still emitted').toMatch(/\.semi-button/);
    });

    test('omitCss (semi pkg .css imports should be stripped)', async () => {
        const { hasCss } = await runCase(
            'omit-css',
            {
                omitCss: true,
            },
            'src/omit-entry.js'
        );
        expect(hasCss, 'no CSS bundle should be emitted when omitCss is true').toBe(false);
    });

    test('without omitCss (semi pkg .css imports should produce CSS)', async () => {
        const { hasCss, cssContent } = await runCase('omit-css-disabled', {}, 'src/omit-entry.js');
        expect(hasCss, 'CSS bundle should be emitted when omitCss is false').toBe(true);
        expect(cssContent, 'CSS from semi pkg should pass through').toMatch(/\.semi-button/);
    });

    test.each([
        { group: 'Vue', label: 'vue', entry: 'src/vue-entry.js', names: ['ui-vue', 'icons-vue'] },
        { group: 'AI', label: 'ai', entry: 'src/ai-entry.js', names: ['ai-react', 'ai-vue'] },
    ])('$group 包的主题编译与 omitCss', async ({ group, label, entry, names }) => {
        const { cssContent } = await runCase(`${label}-prefix`, { prefixCls: 'custom' }, entry);
        for (const name of names) {
            expect(cssContent, `semi-${name} 应编译主题并替换前缀`).toContain(`.custom-${name}`);
        }
        expect(cssContent, `${group} 包样式应置于 semi layer`).toMatch(/@layer\s+semi/);
        const { jsContent, hasCss } = await runCase(`${label}-omit-css`, { omitCss: true }, entry);
        expect(hasCss, `omitCss 应移除两个 ${group} 包的 CSS`).toBe(false);
        for (const name of names) {
            expect(jsContent, `semi-${name} 的 JS 应保留`).toContain(name);
        }
    });

    test('Solid 包的 .jsx 产物：主题编译与 omitCss', async () => {
        const { cssContent } = await runCase('solid-prefix', { prefixCls: 'custom' }, 'src/solid-entry.js');
        expect(cssContent, 'semi-ui-solid 的 .jsx 导入的样式应编译主题并替换前缀').toMatch(/\.custom-ui-solid/);
        const { jsContent, hasCss } = await runCase('solid-omit-css', { omitCss: true }, 'src/solid-entry.js');
        expect(hasCss, 'omitCss 应移除 .jsx 中的 CSS 导入').toBe(false);
        expect(jsContent, 'semi-ui-solid 的 JS 应保留').toMatch(/ui-solid/);
    });
});

describe('server 环境的 noExternal', () => {
    test('consumer 未设的服务端环境打进 Semi 包', async () => {
        // Nuxt leaves `consumer` unset; React Router's serverBundles adds environments named ssrBundle_*
        const config = await resolveConfig({ root: fixture, configFile: false, logLevel: 'error', plugins: [semiTheming()], environments: { ssr: {}, ssrBundle_a: {}, ssrBundle_b: {}, browser: { consumer: 'client' } } }, 'build');
        const noExternalOf = (name: string) => config.environments[name].resolve.noExternal;
        const [pattern] = noExternalOf('ssr') as RegExp[];
        expect(pattern, 'ssr 环境（consumer 未设）应打进 Semi 包').toBeInstanceOf(RegExp);
        for (const name of ['ssrBundle_a', 'ssrBundle_b']) {
            expect(noExternalOf(name), `${name} 环境（consumer 未设）应打进 Semi 包`).toStrictEqual([pattern]);
        }
        for (const name of ['client', 'browser']) {
            expect(noExternalOf(name), `${name} 环境不设 noExternal`).toStrictEqual([]);
        }
        expect(pattern.test('/app/node_modules/.pnpm/@fibrae+semi-ui-vue@0.0.0/node_modules/@fibrae/semi-ui-vue/dist/button/index.js'), 'Nuxt dev 的 vite-node 按绝对路径匹配').toBe(true);
        for (const id of ['@fibrae/semi-ui-react', '@fibrae/semi-ai-vue/chat', '@fibrae/semi-icons-react', '@fibrae/semi-icons-vue/illustrations']) {
            expect(pattern.test(id), `${id} 应打进服务端产物`).toBe(true);
        }
        for (const id of ['@fibrae/semi-foundation/env', '@fibrae/semi-ui-solid', '@fibrae/semi-icons-core', '@fibrae/semi-ui-reactive']) {
            expect(pattern.test(id), `${id} 保持 external`).toBe(false);
        }
    });

    test('prefixCls 时 ssr 环境追加 foundation', async () => {
        // foundation owns BASE_CLASS_PREFIX, so with prefixCls it must be bundled into the server build for class names to match the client
        const prefixed = await resolveConfig({ root: fixture, configFile: false, logLevel: 'error', plugins: [semiTheming({ prefixCls: 'my' })], environments: { ssr: {}, browser: { consumer: 'client' } } }, 'build');
        const [, foundation] = prefixed.environments.ssr.resolve.noExternal as RegExp[];
        expect(foundation, 'prefixCls 时 ssr 环境追加 foundation').toBeInstanceOf(RegExp);
        for (const id of ['@fibrae/semi-foundation/components/button/constants', '@fibrae/semi-ai-foundation/components/chat/foundation', '/app/node_modules/@fibrae/semi-foundation/dist/base/env.js']) {
            expect(foundation.test(id), `${id} 在 prefixCls 下打进服务端产物`).toBe(true);
        }
        expect(prefixed.environments.browser.resolve.noExternal, 'prefixCls 时客户端环境仍不设 noExternal').toStrictEqual([]);
    });

    test('prefixCls 时 foundation 移出 ssr 的 external', async () => {
        // in dev vite-plugin-solid adds foundation to ssr resolve.external, and Vite checks external before noExternal
        const solidLike: PluginOption = {
            name: 'solid-like-external',
            enforce: 'pre',
            configEnvironment(name, config) {
                if (name === 'ssr') {
                    config.resolve ??= {};
                    config.resolve.external = [...(Array.isArray(config.resolve.external) ? config.resolve.external : []), '@fibrae/semi-foundation', '@fibrae/semi-icons-core'];
                }
            },
        };
        const ssrExternal = async (plugins: PluginOption[]) => (await resolveConfig({ root: fixture, configFile: false, logLevel: 'error', plugins, environments: { ssr: {} } }, 'serve')).environments.ssr.resolve.external;
        for (const order of [
            [solidLike, semiTheming({ prefixCls: 'my' })],
            [semiTheming({ prefixCls: 'my' }), solidLike],
        ]) {
            expect(await ssrExternal(order), 'prefixCls 时无论插件顺序，foundation 都移出 ssr 的 external').toStrictEqual(['@fibrae/semi-icons-core']);
        }
        expect(await ssrExternal([solidLike, semiTheming()]), '不设 prefixCls 时 external 保持原样').toStrictEqual(['@fibrae/semi-foundation', '@fibrae/semi-icons-core']);
    });
});

test('React 包的 "use client" 警告', async () => {
    const directiveWarnings = async (plugins: PluginOption[]) => {
        const seen: string[] = [];
        await build({
            root: fixture,
            logLevel: 'silent',
            configFile: false,
            build: {
                write: false,
                lib: { entry: path.join(fixture, 'src/client-entry.js'), formats: ['es'], fileName: 'entry' },
                rolldownOptions: {
                    onLog(_level, log) {
                        seen.push(log.code ?? '');
                    },
                },
            },
            plugins,
        });
        return seen.filter((code) => code === 'MODULE_LEVEL_DIRECTIVE');
    };
    expect((await directiveWarnings([])).length, '没有插件时 rolldown 对 "use client" 模块告警').toBeGreaterThan(0);
    expect(await directiveWarnings([semiTheming()]), 'Semi React 包的指令警告被丢弃').toStrictEqual([]);
});

describe('Solid 的 optimizeDeps.include', () => {
    test('经直接依赖 foundation 的每个 Solid 包预构建', async () => {
        const { optimizeDeps } = await resolveConfig({ root: fixture, configFile: false, logLevel: 'error', plugins: [semiTheming()] }, 'serve');
        expect(optimizeDeps.include, 'foundation 与 ai-foundation 的依赖经直接依赖它们的每个 Solid 包预构建：有根入口的列包名，只有子路径导出的逐个列出子路径（含只有 import 条件的，不含 ./package.json）；只有通配导出的 Semi 自身 foundation 不列入').toStrictEqual([
            '@fibrae/semi-ui-solid > @fibrae/semi-foundation > cjs-dep',
            '@fibrae/semi-ui-solid > @fibrae/semi-foundation > subpath-only/x',
            '@fibrae/semi-ui-solid > @fibrae/semi-foundation > subpath-only/esm',
            '@fibrae/semi-ai-solid > @fibrae/semi-ai-foundation > cjs-dep',
            '@fibrae/semi-ai-solid > @fibrae/semi-foundation > cjs-dep',
            '@fibrae/semi-ai-solid > @fibrae/semi-foundation > subpath-only/x',
            '@fibrae/semi-ai-solid > @fibrae/semi-foundation > subpath-only/esm',
        ]);
    });

    test('只装 ai-solid 时 foundation 的依赖经 ai-solid 列入', async () => {
        // pnpm strict: an app that installs only ai-solid cannot resolve ui-solid from its root, so foundation is reachable
        // only through ai-solid. The root sits under __tests__/dist, outside fixture/node_modules that holds ui-solid
        const aiOnly = path.join(import.meta.dirname, 'dist', 'ai-only');
        fs.rmSync(aiOnly, { recursive: true, force: true });
        const aiOnlyModules = path.join(aiOnly, 'node_modules');
        const aiOnlyPackage = (name: string, dependencies: Record<string, string>) => JSON.stringify({ name, version: '0.0.0', dependencies, exports: { './package.json': './package.json' } });
        write(path.join(aiOnly, 'package.json'), '{}');
        write(path.join(aiOnlyModules, 'cjs-dep/package.json'), JSON.stringify({ name: 'cjs-dep', version: '0.0.0', main: 'index.js' }));
        write(path.join(aiOnlyModules, 'cjs-dep/index.js'), 'module.exports = 1;\n');
        write(path.join(aiOnlyModules, '@fibrae/semi-foundation/package.json'), aiOnlyPackage('@fibrae/semi-foundation', { 'cjs-dep': '0.0.0' }));
        write(path.join(aiOnlyModules, '@fibrae/semi-ai-foundation/package.json'), aiOnlyPackage('@fibrae/semi-ai-foundation', { 'cjs-dep': '0.0.0' }));
        write(path.join(aiOnlyModules, '@fibrae/semi-ai-solid/package.json'), aiOnlyPackage('@fibrae/semi-ai-solid', { '@fibrae/semi-ai-foundation': '0.0.0', '@fibrae/semi-foundation': '0.0.0' }));
        const aiOnlyConfig = await resolveConfig({ root: aiOnly, configFile: false, logLevel: 'error', plugins: [semiTheming()] }, 'serve');
        expect(aiOnlyConfig.optimizeDeps.include, '解析不到 ui-solid 时，foundation 的依赖仍经 ai-solid 列入').toStrictEqual(['@fibrae/semi-ai-solid > @fibrae/semi-ai-foundation > cjs-dep', '@fibrae/semi-ai-solid > @fibrae/semi-foundation > cjs-dep']);

        // pnpm's bin shims set NODE_PATH to the hoisted `.pnpm/node_modules`, where `require` reaches ui-solid although Vite
        // does not. Node reads NODE_PATH only at startup, so the same root is resolved again in a child process
        const script = `import { resolveConfig } from 'vite';
import { semiTheming } from ${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, '../dist/index.mjs')).href)};
const config = await resolveConfig({ root: ${JSON.stringify(aiOnly)}, configFile: false, logLevel: 'error', plugins: [semiTheming()] }, 'serve');
console.log(JSON.stringify(config.optimizeDeps.include));
`;
        const output = execFileSync(process.execPath, ['--input-type=module', '--eval', script], { cwd: import.meta.dirname, encoding: 'utf-8', env: { ...process.env, NODE_PATH: path.join(fixture, 'node_modules') } });
        expect(JSON.parse(output.trim().split('\n').at(-1) ?? ''), 'NODE_PATH 上有 ui-solid 时，不列出 Vite 解析不到的链').toStrictEqual(aiOnlyConfig.optimizeDeps.include);
    });
});

test('dev 预构建剥离组件 CSS', async () => {
    // Dev serves semi-ui-react from the dependency pre-bundle, which the plugin's transform hook never sees
    const preBundled = async (options: SemiVitePluginOptions) => {
        const server = await createServer({
            root: fixture,
            logLevel: 'error',
            configFile: false,
            plugins: [semiTheming(options)],
            optimizeDeps: { include: ['@fibrae/semi-ui-react/button'], noDiscovery: true, force: true },
            server: { middlewareMode: true, ws: false },
        });
        try {
            const entry = await server.transformRequest('/src/omit-entry.js');
            const depUrl = entry?.code.match(/from ["']([^"']*\.vite\/deps\/@fibrae_semi-ui-react_button\.js[^"']*)["']/)?.[1];
            assert.ok(depUrl, 'semi-ui-react/button is served from the dependency pre-bundle');
            return (await server.transformRequest(depUrl))?.code ?? '';
        } finally {
            await server.close();
        }
    };
    expect(await preBundled({}), '不开 omitCss 时预构建保留 CSS 导入').toMatch(/button\.css/);
    expect(await preBundled({ omitCss: true }), 'omitCss 也作用于 dev 预构建').not.toMatch(/import\s+["'][^"']+\.css["']/);
});
