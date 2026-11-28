import vue from '@vitejs/plugin-vue';
import semi from '@fibrae/semi-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [vue(), semi()],
});
