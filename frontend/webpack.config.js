const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

// Bundles src/ into backend/dist/, which the Flask server (app.py) serves.
module.exports = {
  entry: "./src/index.tsx",
  output: { path: path.resolve(__dirname, "../backend/dist"), filename: "bundle.js", clean: true },
  resolve: { extensions: [".tsx", ".ts", ".js"] },
  module: {
    rules: [
      { test: /\.tsx?$/, use: "ts-loader", exclude: /node_modules/ },
      { test: /\.css$/, use: ["style-loader", "css-loader"] },
      { test: /\.(png|svg)$/, type: "asset/resource" },
    ],
  },
  plugins: [new HtmlWebpackPlugin({ template: "./src/index.html" })],
  performance: { hints: false },
};
