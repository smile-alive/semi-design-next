import { SemiRspackPlugin } from '@fibrae/semi-rspack-plugin';
import { rspack } from '@rspack/core';

export default {
    entry: './src/index.tsx',
    resolve: { extensions: ['.tsx', '.ts', '.js'] },
    module: {
        rules: [
            { test: /\.tsx?$/, exclude: /node_modules/, loader: 'babel-loader', options: { presets: ['babel-preset-solid', '@babel/preset-typescript'] } },
            // With the plugin the rule also covers `.scss`, which the plugin needs treated as CSS
            { test: /\.s?css$/, type: 'css' },
        ],
    },
    plugins: [new rspack.HtmlRspackPlugin({ template: './index.html' }), new SemiRspackPlugin({ prefixCls: 'my' })],
};
