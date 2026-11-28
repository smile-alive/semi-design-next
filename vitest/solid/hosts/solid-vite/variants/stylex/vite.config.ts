import semi from '@fibrae/semi-vite-plugin';
import stylex from '@stylexjs/unplugin';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
    plugins: [stylex.vite({ useCSSLayers: { before: ['semi'] } }), solid(), semi()],
});
