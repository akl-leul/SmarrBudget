module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Ensure platform-specific imports work correctly
      'react-native-reanimated/plugin',
    ],
  };
};
