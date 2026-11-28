import semi from '@fibrae/semi-vite-plugin';
import { solidStart } from '@solidjs/start/config';
import tailwindcss from '@tailwindcss/vite';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [solidStart(), nitro(), semi({ omitCss: true }), tailwindcss()],
});
