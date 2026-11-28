import semi from '@fibrae/semi-vite-plugin';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [sveltekit({ adapter: adapter() }), semi({ prefixCls: 'my', omitCss: true })],
});
