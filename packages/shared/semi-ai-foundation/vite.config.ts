import path from 'node:path';
import { defineConfig } from 'vite-plus';
import { semiBrowserPack, semiPackStyles } from '../../../vite.semi.ts';

export default defineConfig({
    pack: {
        ...semiBrowserPack,
        // Every module is a deep-import target (@fibrae/semi-ai-foundation/<component>/<file>)
        entry: ['src/**/*.ts', '!**/*.d.ts', '!src/**/__tests__/**'],
        dts: true,
        plugins: [
            semiPackStyles(path.join(import.meta.dirname, 'src'), {
                sourceOnly: ['**/rtl.scss', '**/variables.scss', '**/animation.scss'],
            }),
        ],
    },
});
