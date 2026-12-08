module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./'],
        alias: {
          '@': './src',
        },
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
      },
    ],
    // Reanimated 4: use worklets plugin last (replaces react-native-reanimated/plugin).
    'react-native-worklets/plugin',
  ],
};
