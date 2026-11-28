import { rspack } from '@rspack/core';
import { VueLoaderPlugin } from 'vue-loader';

// The feature flags are Vue's own requirement for bundlers using its esm-bundler build; without them Vue warns in dev
export default {
    entry: './src/main.ts',
    output: { filename: '[name].[contenthash].js', clean: true },
    resolve: { extensions: ['...', '.ts', '.vue'] },
    module: {
        rules: [
            { test: /\.vue$/, loader: 'vue-loader' },
            // vue-loader also hands `<script lang="ts">` blocks to this rule
            { test: /\.ts$/, exclude: /node_modules/, loader: 'builtin:swc-loader', options: { jsc: { parser: { syntax: 'typescript' } } } },
            { test: /\.s?css$/, type: 'css' },
        ],
    },
    plugins: [new VueLoaderPlugin(), new rspack.HtmlRspackPlugin({ template: './index.html' }), new rspack.DefinePlugin({ __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false })],
};
