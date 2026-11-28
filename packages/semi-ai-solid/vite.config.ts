import path from 'node:path';
import solid from 'unplugin-solid/rolldown';
import { defineConfig } from 'vite-plus';
import { semiSolidPack } from '../../vite.semi.solid.ts';
import { semiAiBundles, semiBrowserPack, semiPackStyles } from '../../vite.semi.ts';

const notShipped = ['**/__tests__/**'];

export default defineConfig({
    pack: semiSolidPack({
        ...semiBrowserPack,
        // Components are deep-import targets, so every source is an entry
        entry: ['src/**/*.{ts,tsx}', '!**/*.d.ts', ...notShipped.map((glob) => `!src/${glob}`)],
        dts: true,
        plugins: [solid(), semiPackStyles(path.join(import.meta.dirname, 'src'), { ignore: notShipped, bundles: semiAiBundles })],
    }),
});
