import semi from '@fibrae/semi-vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import stylex from '@stylexjs/unplugin';
import { defineConfig } from 'vite';

export default defineConfig({
    // StyleX's SvelteKit guide: without `enforce` the plugin runs after svelte() and sees compiled code
    plugins: [svelte(), { ...stylex.vite({ useCSSLayers: { before: ['semi'] } }), enforce: undefined }, semi()],
});
