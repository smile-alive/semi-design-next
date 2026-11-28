import vue from '@vitejs/plugin-vue';
import semi from '@fibrae/semi-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [vue(), semi(), tailwindcss()],
});
