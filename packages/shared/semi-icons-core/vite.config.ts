import path from 'node:path';
import { defineConfig } from 'vite-plus';
import { semiPackStyles } from '../../../vite.semi.ts';

export default defineConfig({
    pack: {
        entry: ['src/index.ts', 'src/lab/index.ts', 'src/illustrations/index.ts'],
        // one module per icon or illustration, so importing one loads only its data
        unbundle: true,
        platform: 'neutral',
        dts: true,
        plugins: [
            semiPackStyles(path.join(import.meta.dirname, 'src'), {
                sourceOnly: ['styles/variables.scss'],
            }),
        ],
    },
});
