import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, test } from 'vite-plus/test';
import webpack from 'webpack';
import SemiWebpackPlugin, { type SemiWebpackPluginOptions } from '../dist/index.mjs';

const fixture = path.join(import.meta.dirname, 'fixture');

function write(p: string, content: string) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
}

function writePackageJson(nm: string, name: string, fields: Record<string, unknown> = {}) {
    const pkg = { name: `@fibrae/${name}`, version: '0.0.0', ...fields };
    write(path.join(nm, name, 'package.json'), JSON.stringify(pkg, null, 2));
}

function setupFixtureNodeModules() {
    const nm = path.join(fixture, 'node_modules', '@fibrae');
    fs.rmSync(nm, { recursive: true, force: true });

    writePackageJson(nm, 'semi-foundation', {
        exports: { './*.css': './dist/*.css', './*.scss': './dist/*.scss', './package.json': './package.json', './*': './dist/*.js' },
    });
    // The theme `semi:theme` serves, at the published path semi-foundation/dist/theme/
    write(path.join(nm, 'semi-foundation/dist/theme/index.scss'), "$prefix: 'semi';\n$color-primary: red;\n");
    write(path.join(nm, 'semi-foundation/dist/button/button.scss'), '@use "semi:theme" as *;\n@use "variables" as *;\n\n.#{$prefix}-button {\n    color: $color-primary;\n    font-size: $font-size-small;\n}\n');
    write(path.join(nm, 'semi-foundation/dist/button/variables.scss'), '@use "semi:theme" as *;\n\n$font-size-small: 12px;\n');
    write(path.join(nm, 'semi-foundation/dist/button/button.css'), '/* placeholder */\n');
    write(path.join(nm, 'semi-foundation/dist/base/env.js'), "export const BASE_CLASS_PREFIX = 'semi';\n");

    const uiExports = { '.': './dist/index.js', './styles.css': './dist/styles.css', './package.json': './package.json', './*': './dist/*.js' };
    writePackageJson(nm, 'semi-ui-react', { exports: { ...uiExports, './tailwind.css': './dist/tailwind.css' } });
    write(path.join(nm, 'semi-ui-react/dist/button/index.js'), "import '@fibrae/semi-foundation/button/button.css';\n\nexport function Button() {\n    return 'button';\n}\n");

    for (const name of ['ui-vue', 'icons-vue', 'ai-react', 'ai-vue', 'ai-solid', 'ai-svelte']) {
        const exports = name === 'icons-vue' ? { '.': './dist/index.js', './lab': './dist/lab/index.js', './package.json': './package.json', './*': './dist/*.js' } : name === 'ui-vue' ? { ...uiExports, './tailwind.css': './dist/tailwind.css' } : uiExports;
        writePackageJson(nm, `semi-${name}`, { exports });
        write(path.join(nm, `semi-${name}/dist/sample.js`), `import './sample.css';\nexport const sample = '${name}';\n`);
        write(path.join(nm, `semi-${name}/dist/sample.css`), `.plain-${name} { color: green; }\n`);
        write(path.join(nm, `semi-${name}/dist/sample.scss`), `@use "semi:theme" as *;\n.#{$prefix}-${name} { color: $color-primary; }\n`);
    }
}

beforeAll(setupFixtureNodeModules);

// The callback form runs the compiler, closes it, and reports either error
function runCase(label: string, options: SemiWebpackPluginOptions, entry = './src/entry.js') {
    const outDir = path.join(import.meta.dirname, 'dist', label);
    return new Promise<string>((resolve, reject) => {
        webpack(
            {
                mode: 'none',
                devtool: false,
                context: fixture,
                entry,
                output: { path: outDir, filename: 'bundle.js', clean: true },
                plugins: [new SemiWebpackPlugin(options)],
            },
            (err, stats) => {
                if (err) return reject(err);
                if (stats!.hasErrors()) return reject(new Error(stats!.toString('errors-only')));
                resolve(fs.readFileSync(path.join(outDir, 'bundle.js'), 'utf-8'));
            }
        );
    });
}

describe('fixture 构建', () => {
    test('defaults (default prefix)', async () => {
        const bundle = await runCase('defaults', {});
        expect(bundle, 'default prefix `semi` should be kept').toMatch(/\.semi-button/);
        expect(bundle, 'semi:theme comes from semi-foundation/theme').toMatch(/color: red/);
        expect(bundle, 'the component variable should be 12px').toMatch(/font-size: 12px/);
        expect(bundle, 'env.js BASE_CLASS_PREFIX should be untouched').toMatch(/BASE_CLASS_PREFIX = 'semi'/);
        expect(bundle, 'css import should not be commented out').not.toMatch(/\/\/ import '[^']+\.css'/);
        expect(bundle, 'CSS is wrapped in the semi layer by default').toMatch(/@layer\s+semi/);
    });

    test('cssLayer: false (unlayered CSS)', async () => {
        const bundle = await runCase('no-layer', { cssLayer: false });
        expect(bundle, 'component CSS is still emitted').toMatch(/\.semi-button/);
        // style-loader's runtime has `@layer` code of its own, so match the layer name
        expect(bundle, 'no layer when cssLayer is false').not.toMatch(/@layer\s+semi/);
    });

    test('prefixCls (selector and BASE_CLASS_PREFIX rewritten)', async () => {
        const bundle = await runCase('prefix', { prefixCls: 'custom' });
        expect(bundle, 'prefixCls should rewrite the selector').toMatch(/\.custom-button/);
        expect(bundle, 'old prefix should not appear').not.toMatch(/\.semi-button/);
        expect(bundle, 'env.js BASE_CLASS_PREFIX should be rewritten').toMatch(/BASE_CLASS_PREFIX = ["']custom["']/);
    });

    test('omitCss (semi package .css imports stripped)', async () => {
        const bundle = await runCase('omit-css', { omitCss: true });
        expect(bundle, 'css import should be commented out').toMatch(/\/\/ import '[^']+\/button\.css'/);
        expect(bundle, 'no semi CSS should be bundled').not.toMatch(/semi-button/);
    });

    test('omitCss + prefixCls (JS prefix rewritten for a prebuilt stylesheet)', async () => {
        const bundle = await runCase('omit-css-prefix', { omitCss: true, prefixCls: 'custom' });
        expect(bundle, 'env.js BASE_CLASS_PREFIX should be rewritten').toMatch(/BASE_CLASS_PREFIX = ["']custom["']/);
        expect(bundle, 'no semi CSS should be bundled').not.toMatch(/custom-button \{/);
    });

    test.each([
        { group: 'Vue', label: 'vue', entry: './src/vue-entry.js', count: '两个', names: ['ui-vue', 'icons-vue'], keptJs: ['ui-vue', 'icons-vue'] },
        { group: 'AI', label: 'ai', entry: './src/ai-entry.js', count: '四个', names: ['ai-react', 'ai-vue', 'ai-solid', 'ai-svelte'], keptJs: ['ai-react', 'ai-vue'] },
    ])('$group 包的主题编译与 omitCss', async ({ group, label, entry, count, names, keptJs }) => {
        const bundle = await runCase(`${label}-prefix`, { prefixCls: 'custom' }, entry);
        for (const name of names) {
            expect(bundle, `semi-${name} 应编译主题并替换前缀`).toContain(`.custom-${name}`);
        }
        expect(bundle, `${group} 包样式应置于 semi layer`).toMatch(/@layer\s+semi/);
        const omitted = await runCase(`${label}-omit-css`, { omitCss: true }, entry);
        expect(omitted, `omitCss 应移除${count} ${group} 包的 CSS`).not.toMatch(/@layer\s+semi/);
        for (const name of keptJs) {
            expect(omitted, `semi-${name} 的 JS 应保留`).toContain(name);
        }
        expect((omitted.match(/\/\/ import '\.\/sample\.css'/g) ?? []).length, `${count} ${group} 包都应移除样式导入`).toBe(names.length);
    });
});
