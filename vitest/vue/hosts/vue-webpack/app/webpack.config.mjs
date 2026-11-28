import path from 'node:path';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import { VueLoaderPlugin } from 'vue-loader';
import webpack from 'webpack';

// The feature flags are Vue's own requirement for bundlers using its esm-bundler build; without them Vue warns in dev
export default {
    entry: './src/main.ts',
    output: { path: path.resolve(import.meta.dirname, 'dist'), filename: '[name].[contenthash].js', clean: true },
    resolve: { extensions: ['.ts', '.js', '.vue'] },
    module: {
        rules: [
            { test: /\.vue$/, loader: 'vue-loader' },
            // vue-loader also hands `<script lang="ts">` blocks to this rule
            { test: /\.ts$/, exclude: /node_modules/, loader: 'swc-loader', options: { jsc: { parser: { syntax: 'typescript' } } } },
            { test: /\.css$/, use: ['style-loader', 'css-loader'] },
        ],
    },
    plugins: [new VueLoaderPlugin(), new HtmlWebpackPlugin({ template: './index.html' }), new webpack.DefinePlugin({ __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false })],
};
