import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIconComponents, buildIllustrationComponents } from '../../../scripts/lib/icon-components.ts';

const coreSrc = path.resolve(path.dirname(fileURLToPath(import.meta.resolve('@fibrae/semi-icons-core/package.json'))), 'src');
const srcDir = path.resolve(import.meta.dirname, '../src');

function main() {
    buildIconComponents(srcDir, coreSrc, '../components/built-in-icon.svelte', 'svelte');
    buildIllustrationComponents(path.resolve(srcDir, 'illustrations'), coreSrc, '../components/svg.svelte', 'svelte');
}

if (import.meta.main) main();
