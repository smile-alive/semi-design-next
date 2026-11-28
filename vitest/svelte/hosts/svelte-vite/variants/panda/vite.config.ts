import semi from '@fibrae/semi-vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pandacss from '@pandacss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    // Panda must run ahead of the framework plugin
    plugins: [pandacss(), svelte(), semi()],
});
