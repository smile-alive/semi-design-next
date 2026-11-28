import HtmlWebpackPlugin from 'html-webpack-plugin';

export default {
    entry: './src/index.tsx',
    resolve: { extensions: ['.tsx', '.ts', '.js'] },
    module: {
        rules: [
            { test: /\.tsx?$/, exclude: /node_modules/, loader: 'babel-loader', options: { presets: ['babel-preset-solid', '@babel/preset-typescript'] } },
            { test: /\.css$/, use: ['style-loader', 'css-loader'] },
        ],
    },
    plugins: [new HtmlWebpackPlugin({ template: './index.html' })],
};
