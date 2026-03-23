import { Platform, ViewStyle } from 'react-native';

/**
 * Create platform-specific shadow/elevation styles
 * - Uses elevation on Android
 * - Uses shadowOffset, shadowOpacity, shadowRadius on iOS
 * - Uses boxShadow on Web (React Native Web 0.19+)
 * 
 * @param elevation - Elevation level (0-24)
 * @returns Platform-specific shadow styles
 */
export function createShadow(elevation: number): ViewStyle {
  if (elevation === 0) {
    return {};
  }

  // Android uses elevation
  if (Platform.OS === 'android') {
    return {
      elevation,
    };
  }

  // iOS uses shadow properties
  if (Platform.OS === 'ios') {
    return {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: elevation * 0.5,
      },
      shadowOpacity: 0.15 + (elevation * 0.01),
      shadowRadius: elevation * 0.8,
    };
  }

  // Web uses boxShadow (for React Native Web)
  // This is the new standard and suppresses deprecation warnings
  if (Platform.OS === 'web') {
    const shadowOpacity = 0.15 + (elevation * 0.01);
    const shadowHeight = elevation * 0.5;
    const shadowRadius = elevation * 0.8;
    
    return {
      // @ts-ignore - boxShadow is valid on web but not in RN types
      boxShadow: `0px ${shadowHeight}px ${shadowRadius}px rgba(0, 0, 0, ${shadowOpacity})`,
    };
  }

  return {};
}

/**
 * Predefined shadow presets for common use cases
 */
export const shadows = {
  none: createShadow(0),
  small: createShadow(2),
  medium: createShadow(4),
  large: createShadow(8),
  xlarge: createShadow(12),
};

/**
 * Card shadow - commonly used for cards
 */
export const cardShadow = createShadow(3);

/**
 * Button shadow - for elevated buttons
 */
export const buttonShadow = createShadow(5);

/**
 * Modal shadow - for modals and overlays
 */
export const modalShadow = createShadow(10);
