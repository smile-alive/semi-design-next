import path from 'node:path';
import { defineConfig } from 'vite-plus';
import { semiBrowserPack, semiPackStyles } from '../../../vite.semi.ts';

export default defineConfig({
    pack: {
        ...semiBrowserPack,
        // every module is a deep-import target, so all sources are entries
        entry: ['src/**/*.ts', '!**/*.d.ts', '!src/**/__tests__/**'],
        dts: true,
        plugins: [
            semiPackStyles(path.join(import.meta.dirname, 'src'), {
                sourceOnly: [
                    '**/rtl.scss',
                    '**/variables.scss',
                    '**/animation.scss',
                    '**/mixin.scss',
                    'base/base.scss',
                    'auto-complete/option.scss',
                    'button/split-button-group.scss',
                    'select/option.scss',
                    'steps/bacis-steps.scss',
                    'steps/nav-steps.scss',
                    'table/operation-panel.scss',
                    'tooltip/arrow.scss',
                    'tooltip/position.scss',
                    // loaded through semi:theme; its tokens ship compiled in base/tokens.css
                    'theme/**',
                ],
            }),
        ],
    },
});
