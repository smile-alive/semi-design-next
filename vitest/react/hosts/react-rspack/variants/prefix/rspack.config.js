import { SemiRspackPlugin } from '@fibrae/semi-rspack-plugin';
import { rspack } from '@rspack/core';

export default {
    entry: './src/main.tsx',
    output: { path: import.meta.dirname + '/dist', clean: true },
    resolve: { extensions: ['...', '.tsx', '.ts'] },
    module: {
        rules: [
            {
                test: /\.tsx?$/,
                exclude: /node_modules/,
                loader: 'builtin:swc-loader',
                options: { jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } } },
            },
            // With the plugin the rule also covers `.scss`, which the plugin needs treated as CSS
            { test: /\.s?css$/, type: 'css' },
        ],
    },
    plugins: [new rspack.HtmlRspackPlugin({ template: './index.html' }), new SemiRspackPlugin({ prefixCls: 'my' })],
};
