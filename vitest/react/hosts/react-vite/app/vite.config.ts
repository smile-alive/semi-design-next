import semi from '@fibrae/semi-vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [semi(), react()],
});
