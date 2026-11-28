import vue from '@vitejs/plugin-vue';
import semi from '@fibrae/semi-vite-plugin';
import pandacss from '@pandacss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [pandacss(), vue(), semi()],
});
