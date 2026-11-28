import vue from '@vitejs/plugin-vue';
import semi from '@fibrae/semi-vite-plugin';
import stylex from '@stylexjs/unplugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [stylex.vite({ useCSSLayers: { before: ['semi'] } }), vue(), semi()],
});
