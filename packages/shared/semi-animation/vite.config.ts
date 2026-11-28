import path from 'node:path';
import { defineConfig } from 'vite-plus';
import { semiPackStyles } from '../../../vite.semi.ts';

export default defineConfig({
    pack: {
        entry: ['index.ts'],
        unbundle: true,
        platform: 'browser',
        dts: true,
        plugins: [semiPackStyles(path.join(import.meta.dirname, 'src'))],
    },
});
