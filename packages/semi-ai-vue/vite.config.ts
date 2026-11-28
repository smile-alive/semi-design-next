import path from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite-plus';
import { semiAiBundles, semiBrowserPack, semiPackStyles, semiVueEntryFileNames, semiVueInputOptions } from '../../vite.semi.ts';

const notShipped = ['**/__tests__/**'];

export default defineConfig({
    pack: {
        ...semiBrowserPack,
        // Components are deep-import targets, so every source is an entry
        entry: ['src/**/*.{ts,tsx,vue}', '!**/*.d.ts', ...notShipped.map((glob) => `!src/${glob}`)],
        inputOptions: semiVueInputOptions,
        outputOptions: { entryFileNames: semiVueEntryFileNames },
        dts: { vue: true },
        // tsdown never calls configResolved, so production mode must be explicit. Comments are dropped because a comment
        // beside the root element makes a Fragment root, and the production runtime discards fallthrough attrs on those.
        plugins: [vue({ isProduction: true, template: { compilerOptions: { comments: false } } }), semiPackStyles(path.join(import.meta.dirname, 'src'), { ignore: notShipped, bundles: semiAiBundles })],
    },
});
