import path from 'node:path';
import { defineConfig } from 'vite-plus';
import { semiUseClient } from '../../vite.semi.react.ts';
import { semiBrowserPack, semiPackStyles, semiUiBundles } from '../../vite.semi.ts';

const notShipped = ['**/__tests__/**'];

export default defineConfig({
    pack: {
        ...semiBrowserPack,
        // components are deep-import targets (e.g. .../locale/locale-provider), so every source is an entry
        entry: ['src/**/*.{ts,tsx}', '!**/*.d.ts', ...notShipped.map((glob) => `!src/${glob}`)],
        dts: true,
        plugins: [semiPackStyles(path.join(import.meta.dirname, 'src'), { ignore: notShipped, bundles: semiUiBundles }), semiUseClient(['index.js', 'locale.js'])],
    },
});
