import { reactRouter } from '@react-router/dev/vite';
import semi from '@fibrae/semi-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [semi({ prefixCls: 'my' }), reactRouter()],
});
