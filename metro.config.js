const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add platform-specific configurations
config.resolver.platforms = ['ios', 'android', 'web', 'native'];

module.exports = config;
