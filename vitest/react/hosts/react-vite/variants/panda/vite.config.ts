import semi from '@fibrae/semi-vite-plugin';
import pandacss from '@pandacss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [pandacss(), semi(), react()],
});
