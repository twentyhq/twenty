const path = require('path');

const evalMockPath = path.resolve(__dirname, 'wyw-eval.mock.mjs');

module.exports = {
  babelOptions: {
    presets: [
      require.resolve('@babel/preset-typescript'),
      require.resolve('@babel/preset-react'),
      require.resolve('@wyw-in-js/babel-preset'),
    ],
    plugins: [require.resolve('@babel/plugin-transform-export-namespace-from')],
    compact: true,
  },
  importOverrides: {
    '@lingui/core/macro': { mock: evalMockPath },
    '@lingui/react/macro': { mock: evalMockPath },
    'next/font/local': { mock: evalMockPath },
  },
};
