import { definePlugin } from 'vite-plus/lint/plugins';
import classOrder from './class-order.ts';
import componentOrder from './component-order.ts';

// Rules oxlint has no counterpart for; lint/base.ts loads the plugin for every file so exemptions can turn its rules off
export default definePlugin({
    meta: { name: 'semi' },
    rules: {
        'class-order': classOrder,
        'component-order': componentOrder,
    },
});
