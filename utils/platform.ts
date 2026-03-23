import { Platform } from 'react-native';

export const platformUtils = {
  // Get current platform
  getPlatform: () => Platform.OS,
  
  // Check if running on web
  isWeb: () => Platform.OS === 'web',
  
  // Check if running on mobile
  isMobile: () => Platform.OS === 'ios' || Platform.OS === 'android',
  
  // Check if running on iOS
  isIOS: () => Platform.OS === 'ios',
  
  // Check if running on Android
  isAndroid: () => Platform.OS === 'android',
  
  // Get platform-specific styles
  getPlatformSpecificStyles: (styles: any) => {
    const baseStyles = { ...styles };
    
    // Add platform-specific adjustments
    if (Platform.OS === 'web') {
      return {
        ...baseStyles,
        // Web-specific styles
        maxWidth: 1200,
        marginHorizontal: 'auto',
      };
    }
    
    if (Platform.OS === 'android') {
      return {
        ...baseStyles,
        // Android-specific styles
        elevation: styles.shadowOpacity ? 4 : 0,
      };
    }
    
    return baseStyles;
  },
  
  // Get platform-specific behavior
  getKeyboardBehavior: () => {
    if (Platform.OS === 'ios') return 'padding';
    if (Platform.OS === 'android') return 'height';
    return undefined; // web doesn't need this
  },
  
  // Platform-specific navigation
  getNavigationBehavior: () => {
    const baseHeaderStyle: any = {};
    const baseHeaderTitleStyle: any = {};
    
    if (Platform.OS === 'web') {
      baseHeaderStyle.position = 'sticky' as const;
      baseHeaderStyle.top = 0;
      baseHeaderStyle.zIndex = 100;
      baseHeaderTitleStyle.fontSize = 20;
    }
    
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      baseHeaderTitleStyle.fontSize = 18;
    }
    
    return {
      headerStyle: baseHeaderStyle,
      headerTitleStyle: baseHeaderTitleStyle,
    };
  },
  
  // Platform-specific storage
  getStorageConfig: () => {
    return {
      // Web can use localStorage, mobile needs AsyncStorage
      useAsyncStorage: Platform.OS !== 'web',
    };
  },
  
  // Platform-specific permissions
  requiresPermissions: (permission: string) => {
    // Web doesn't need most native permissions
    const webPermissions = ['camera', 'microphone'];
    const mobilePermissions = ['camera', 'microphone', 'location', 'notifications'];
    
    if (Platform.OS === 'web') {
      return webPermissions.includes(permission);
    }
    return mobilePermissions.includes(permission);
  },
};

export default platformUtils;
