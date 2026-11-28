import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rspack, type Stats } from '@rspack/core';
import { beforeAll, describe, expect, test } from 'vite-plus/test';
import { SemiRspackPlugin, type SemiWebpackPluginOptions } from '../dist/index.mjs';

const fixture = path.join(import.meta.dirname, 'fixture');

function write(p: string, content: string) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
}

// Shipped stylesheets load the theme through the plugin's `semi:theme` importer
const componentScss = '@use "semi:theme" as *;\n@use "variables" as *;\n\n.#{$prefix}-button {\n    color: $color-primary;\n    font-size: $font-size-small;\n}\n';

function setupFixtureNodeModules() {
    const nm = path.join(fixture, 'node_modules', '@fibrae');
    fs.rmSync(nm, { recursive: true, force: true });

    // The theme `semi:theme` serves, at the published path semi-foundation/dist/theme/
    write(path.join(nm, 'semi-foundation/dist/theme/index.scss'), "$prefix: 'semi';\n$color-primary: red;\n");
    write(path.join(nm, 'semi-foundation/dist/env.js'), "export const BASE_CLASS_PREFIX = 'semi';\n");

    write(path.join(nm, 'semi-ui-react/dist/button.js'), "import './button.css';\n\nexport function Button() {\n    return 'button';\n}\n");
    write(path.join(nm, 'semi-ui-react/dist/env.js'), "export const BASE_CLASS_PREFIX = 'semi';\n");
    write(path.join(nm, 'semi-ui-react/dist/button.css'), '.semi-button-plain-css { color: green; }\n');
    write(path.join(nm, 'semi-ui-react/dist/button.scss'), componentScss);
    write(path.join(nm, 'semi-ui-react/dist/variables.scss'), '@use "semi:theme" as *;\n\n$font-size-small: 12px;\n');

    // Published subpath exports: `semi:theme` resolves `@fibrae/semi-foundation/theme/index.scss` through them
    const uiExports = { '.': './dist/index.js', './styles.css': './dist/styles.css', './package.json': './package.json', './*': './dist/*.js' };
    write(
        path.join(nm, 'semi-foundation/package.json'),
        JSON.stringify({
            name: '@fibrae/semi-foundation',
            version: '0.0.0',
            exports: { './*.css': './dist/*.css', './*.scss': './dist/*.scss', './package.json': './package.json', './*': './dist/*.js' },
        })
    );
    write(
        path.join(nm, 'semi-ui-react/package.json'),
        JSON.stringify({
            name: '@fibrae/semi-ui-react',
            version: '0.0.0',
            exports: { ...uiExports, './tailwind.css': './dist/tailwind.css' },
        })
    );

    for (const name of ['ui-vue', 'icons-vue', 'ai-react', 'ai-vue', 'ai-solid', 'ai-svelte']) {
        const exports = name === 'icons-vue' ? { '.': './dist/index.js', './lab': './dist/lab/index.js', './package.json': './package.json', './*': './dist/*.js' } : name === 'ui-vue' ? { ...uiExports, './tailwind.css': './dist/tailwind.css' } : uiExports;
        write(path.join(nm, `semi-${name}/package.json`), JSON.stringify({ name: `@fibrae/semi-${name}`, exports }));
        write(path.join(nm, `semi-${name}/dist/sample.js`), `import './sample.css';\nexport const sample = '${name}';\n`);
        write(path.join(nm, `semi-${name}/dist/sample.css`), `.plain-${name} { color: green; }\n`);
        write(path.join(nm, `semi-${name}/dist/sample.scss`), `@use "semi:theme" as *;\n.#{$prefix}-${name} { color: $color-primary; }\n`);
    }
}

beforeAll(setupFixtureNodeModules);

async function runCase(label: string, options: SemiWebpackPluginOptions, entry = 'src/entry.js') {
    const outDir = path.join(import.meta.dirname, 'dist', label);

    // output.clean drops the previous run's entry.css, which hasCss relies on
    const stats = await new Promise<Stats>((resolve, reject) => {
        rspack(
            {
                mode: 'none',
                context: fixture,
                entry: path.join(fixture, entry),
                output: { path: outDir, filename: 'entry.js', cssFilename: 'entry.css', clean: true },
                module: { rules: [{ test: /\.s?css$/, type: 'css' }] },
                plugins: [new SemiRspackPlugin(options)],
            },
            (err, result) => (err ? reject(err) : resolve(result!))
        );
    });
    assert.ok(!stats.hasErrors(), stats.toString({ all: false, errors: true }));

    const read = (f: string) => (fs.existsSync(path.join(outDir, f)) ? fs.readFileSync(path.join(outDir, f), 'utf-8') : '');
    return {
        jsContent: read('entry.js'),
        cssContent: read('entry.css'),
        hasCss: fs.existsSync(path.join(outDir, 'entry.css')),
    };
}

describe('fixture 构建', () => {
    test('prefixCls + cssLayer', async () => {
        const { jsContent, cssContent } = await runCase('full', {
            prefixCls: 'qiang',
            cssLayer: true,
        });
        expect(cssContent, 'cssLayer wrapper should be present').toMatch(/@layer\s+semi/);
        expect(cssContent, 'prefixCls should rewrite selector').toMatch(/\.qiang-button/);
        expect(cssContent, 'old prefix should not appear').not.toMatch(/\.semi-button/);
        expect(cssContent, 'semi:theme comes from semi-foundation/theme').toMatch(/color:\s*red/);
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
        const { cssContent } = await runCase('no-layer', { cssLayer: false });
        expect(cssContent, 'no layer when cssLayer is false').not.toMatch(/@layer/);
        expect(cssContent, 'component CSS is still emitted').toMatch(/\.semi-button/);
    });

    test('omitCss (semi pkg .css imports should be stripped)', async () => {
        const { jsContent, hasCss } = await runCase('omit-css', { omitCss: true }, 'src/omit-entry.js');
        expect(hasCss, 'no CSS bundle should be emitted when omitCss is true').toBe(false);
        expect(jsContent, 'css import should be commented out').toMatch(/\/\/ import '\.\/button\.css'/);
    });

    test('omitCss + prefixCls (JS prefix rewritten for a prebuilt stylesheet)', async () => {
        const { jsContent, hasCss } = await runCase('omit-css-prefix', { omitCss: true, prefixCls: 'qiang' });
        expect(hasCss, 'no CSS bundle should be emitted when omitCss is true').toBe(false);
        expect(jsContent, 'env.js BASE_CLASS_PREFIX should be rewritten').toMatch(/BASE_CLASS_PREFIX\s*=\s*["']qiang["']/);
    });

    test('without omitCss (semi pkg .css imports should produce CSS)', async () => {
        const { hasCss, cssContent } = await runCase('omit-css-disabled', {}, 'src/omit-entry.js');
        expect(hasCss, 'CSS bundle should be emitted when omitCss is false').toBe(true);
        expect(cssContent, 'semi pkg style should pass through').toMatch(/\.semi-button/);
    });

    test.each([
        { group: 'Vue', label: 'vue', entry: 'src/vue-entry.js', count: '两个', names: ['ui-vue', 'icons-vue'], keptJs: ['ui-vue', 'icons-vue'] },
        { group: 'AI', label: 'ai', entry: 'src/ai-entry.js', count: '四个', names: ['ai-react', 'ai-vue', 'ai-solid', 'ai-svelte'], keptJs: ['ai-react', 'ai-vue'] },
    ])('$group 包的主题编译与 omitCss', async ({ group, label, entry, count, names, keptJs }) => {
        const { cssContent } = await runCase(`${label}-prefix`, { prefixCls: 'custom' }, entry);
        for (const name of names) {
            expect(cssContent, `semi-${name} 应编译主题并替换前缀`).toContain(`.custom-${name}`);
        }
        expect(cssContent, `${group} 包样式应置于 semi layer`).toMatch(/@layer\s+semi/);
        const { jsContent, hasCss } = await runCase(`${label}-omit-css`, { omitCss: true }, entry);
        expect(hasCss, `omitCss 应移除${count} ${group} 包的 CSS`).toBe(false);
        for (const name of keptJs) {
            expect(jsContent, `semi-${name} 的 JS 应保留`).toContain(name);
        }
        expect((jsContent.match(/\/\/ import '\.\/sample\.css'/g) ?? []).length, `${count} ${group} 包都应移除样式导入`).toBe(names.length);
    });
});
