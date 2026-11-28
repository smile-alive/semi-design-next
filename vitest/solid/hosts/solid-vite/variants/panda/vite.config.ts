import semi from '@fibrae/semi-vite-plugin';
import pandacss from '@pandacss/vite';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
    plugins: [pandacss(), solid(), semi()],
});
