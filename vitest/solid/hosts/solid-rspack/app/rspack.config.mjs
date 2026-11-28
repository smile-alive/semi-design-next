import { rspack } from '@rspack/core';

export default {
    entry: './src/index.tsx',
    resolve: { extensions: ['.tsx', '.ts', '.js'] },
    module: {
        rules: [
            { test: /\.tsx?$/, exclude: /node_modules/, loader: 'babel-loader', options: { presets: ['babel-preset-solid', '@babel/preset-typescript'] } },
            // Plugin-less setup: the rule handles `.css` imports only
            { test: /\.css$/, type: 'css' },
        ],
    },
    plugins: [new rspack.HtmlRspackPlugin({ template: './index.html' })],
};
