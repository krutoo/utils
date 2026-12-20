import path from 'node:path';
import * as utils from '@krutoo/utils/rspack';
import type { Configuration } from '@rspack/core';
import { pluginStoriesEntry } from './.rspack/utils.ts';

export default {
  entry: {
    sandbox: './src/sandbox.tsx',
    showcase: './src/showcase.tsx',
  },
  output: {
    module: true,
    path: path.resolve(import.meta.dirname, 'dist'),
    filename: `[name].js`,
  },
  resolve: {
    alias: {
      '@krutoo/utils/react$': path.join(import.meta.dirname, './overrides/utils-react.ts'),
    },
  },
  module: {
    rules: [
      {
        test: /\.mdx?$/,
        loader: '@mdx-js/loader',
      },
    ],
  },
  plugins: [
    pluginStoriesEntry({
      entryAlias: '#found-stories',
      filename: './.generated/found-stories.js',
      storiesGlob: './stories/**/*.story.{mdx,ts,tsx}',
      storiesRootDir: './stories/',
      rawImport: mod => ({ importPath: `!${mod.importPath}?raw` }),
    }),
    utils.pluginTypeScript(),
    utils.pluginCSS(),
    utils.pluginRawImport(),
    utils.pluginHTML({
      filename: 'index.html',
      template: './src/index.html',
      chunks: ['showcase'],
    }),
    utils.pluginHTML({
      filename: 'sandbox.html',
      template: './src/index.html',
      chunks: ['sandbox'],
    }),
  ],
  experiments: {
    css: false,
  },
  devServer: {
    port: 3000,
    static: false,
    hot: false,
    liveReload: true,
  },
} satisfies Configuration;
