import SemiWebpackPlugin from '@fibrae/semi-webpack-plugin';
import HtmlWebpackPlugin from 'html-webpack-plugin';

export default {
    entry: './src/main.tsx',
    output: { path: import.meta.dirname + '/dist', clean: true },
    resolve: { extensions: ['.tsx', '.ts', '.js'] },
    module: {
        rules: [
            {
                test: /\.tsx?$/,
                exclude: /node_modules/,
                loader: 'swc-loader',
                options: { jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } } },
            },
        ],
    },
    plugins: [new HtmlWebpackPlugin({ template: './index.html' }), new SemiWebpackPlugin({ prefixCls: 'my' })],
};
