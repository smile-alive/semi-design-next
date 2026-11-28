import { unstable_reactRouterRSC as reactRouterRSC } from '@react-router/dev/vite';
import semi from '@fibrae/semi-vite-plugin';
import rsc from '@vitejs/plugin-rsc';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [semi(), reactRouterRSC(), rsc()],
});
