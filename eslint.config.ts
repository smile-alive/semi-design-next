import path from 'node:path';
import oxlint from 'eslint-plugin-oxlint';
import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config';
import { lintConfig } from './lint/index.ts';
import { svelteEslint } from './lint/svelte/eslint.ts';
import { vueEslint } from './lint/vue/eslint.ts';

// The converter mutates plugins while expanding categories; clone to keep the oxlint configuration intact
const overlappingRules = oxlint.buildFromOxlintConfig(structuredClone(lintConfig));

// ESLint checks only what oxlint cannot parse: framework templates (D-2)
export default defineConfig([
    // Same ignores as oxlint, which reads .gitignore; the host fixture apps are not gitignored
    includeIgnoreFile(path.join(import.meta.dirname, '.gitignore')),
    globalIgnores(['vitest/*/hosts/*/{app,variants}/**']),
    vueEslint(overlappingRules),
    svelteEslint(overlappingRules),
]);
