import path from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite-plus';
import { semiPackStyles } from '../../vite.semi.ts';

export default defineConfig({
    pack: {
        entry: ['src/index.ts', 'src/lab/index.ts', 'src/illustrations/index.ts', 'src/components/create-icon.ts'],
        unbundle: true,
        platform: 'browser',
        dts: { vue: true },
        plugins: [vue({ isProduction: true }), semiPackStyles(path.join(import.meta.dirname, 'src'))],
    },
});
