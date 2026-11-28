// Generates the icon, lab icon and illustration data modules in src/ from the SVGs in svgs/.
// Usage: node scripts/build-icon.ts (run from semi-icons-core, or through `pnpm build:icon`)
// Output: one line with the generated counts; src/icons, src/lab and src/illustrations are replaced wholesale.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { kebabCase, pascalCase } from 'es-toolkit';
import type { PluginConfig } from 'svgo';
import { formatDirs } from '../../../../scripts/lib/icon-components.ts';
import { svgToIconData } from '../../../../scripts/lib/svg-to-icon-data.ts';

const svgsDir = path.resolve(import.meta.dirname, '../svgs');
const srcDir = path.resolve(import.meta.dirname, '../src');

const convertPathData: PluginConfig = {
    name: 'convertPathData',
    params: {
        floatPrecision: 2,
        // newer rewrites (quadratic curves, z instead of the last line, arc radius rounding) change committed paths
        convertToQ: false,
        convertToZ: false,
        smartArcRounding: false,
    },
};
// Monochrome icons follow the text colour; the `{fillN}` placeholders of multi-colour icons are left for the factories
const convertColors: PluginConfig = { name: 'convertColors', params: { currentColor: /^(?!url|none|\{)./ } };
const cleanup: PluginConfig[] = [{ name: 'cleanupListOfValues' }, { name: 'removeStyleElement' }];
const removeDimensions: PluginConfig = { name: 'removeDimensions' };
// Gradient, mask and filter ids get the per-instance `{uid}` prefix; a fixed id is shared by every copy on the page
const prefixIds: PluginConfig = { name: 'prefixIds', params: { prefix: '{uid}' } };
// Hand-tuned path data that differs from convertPathData's output; optimising it would change the markup
const keepPathData = /^(ai_\w+_level_[23]|ai_loading|maximize_2(_stroked)?|restore(_stroked)?)$/;

function iconName(name: string) {
    return `Icon${pascalCase(name.replace(/^ai_/, 'a_i_'))}`;
}

function illustrationName(name: string) {
    return `Illustration${pascalCase(name)}`;
}

// Each outDir holds only generated modules and their index, so it is replaced wholesale
function build(svgDir: string, outDir: string, typesPath: string, exportName: (name: string) => string, pluginsFor: (name: string) => PluginConfig[]) {
    if (fs.existsSync(outDir)) execFileSync('trash', [outDir]);
    fs.mkdirSync(outDir);
    const names = fs
        .globSync('*.svg', { cwd: svgDir })
        .map((file) => path.basename(file, '.svg'))
        .sort();
    const exports: string[] = [];
    for (const name of names) {
        const data = svgToIconData(name, fs.readFileSync(path.resolve(svgDir, `${name}.svg`), 'utf-8'), pluginsFor(name));
        const component = exportName(name);
        const file = kebabCase(component);
        fs.writeFileSync(path.resolve(outDir, `${file}.ts`), `import type { IconData } from '${typesPath}';\n\nconst ${component}: IconData = ${JSON.stringify(data)};\n\nexport default ${component};\n`);
        exports.push(`export { default as ${component} } from './${file}';\n`);
    }
    fs.writeFileSync(path.resolve(outDir, 'index.ts'), exports.join(''));
    return names.length;
}

const outDirs = {
    icons: path.resolve(srcDir, 'icons'),
    lab: path.resolve(srcDir, 'lab'),
    illustrations: path.resolve(srcDir, 'illustrations'),
};
function iconPlugins(name: string) {
    const plugins = [convertColors];
    if (!keepPathData.test(name)) plugins.push(convertPathData);
    return [...plugins, ...cleanup, removeDimensions, prefixIds];
}

function main() {
    const count = build(path.resolve(svgsDir, 'icons'), outDirs.icons, '../types', iconName, iconPlugins);
    const labCount = build(path.resolve(svgsDir, 'lab'), outDirs.lab, '../types', iconName, () => [convertPathData, ...cleanup, removeDimensions, prefixIds]);
    const illustrationCount = build(path.resolve(svgsDir, 'illustrations'), outDirs.illustrations, '../types', illustrationName, () => [convertPathData, ...cleanup, prefixIds]);
    formatDirs(Object.values(outDirs));
    console.log(`${count} icons, ${labCount} lab icons, ${illustrationCount} illustrations`);
}

if (import.meta.main) main();
