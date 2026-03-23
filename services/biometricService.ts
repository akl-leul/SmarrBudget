// services/biometricService.ts
import * as LocalAuthentication from 'expo-local-authentication';
import { Alert } from 'react-native';

export type BiometricType = 'face' | 'fingerprint' | 'none';

export const isSupported = async (): Promise<boolean> => {
  return await LocalAuthentication.hasHardwareAsync();
};

export const getBiometricTypes = async (): Promise<string[]> => {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  return types.map(type => {
    switch (type) {
      case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
        return 'FACIAL_RECOGNITION';
      case LocalAuthentication.AuthenticationType.FINGERPRINT:
        return 'FINGERPRINT';
      default:
        return 'UNKNOWN';
    }
  });
};

export const getBiometricTypeName = (type: string): string => {
  switch (type) {
    case 'FACIAL_RECOGNITION':
      return 'Face ID';
    case 'FINGERPRINT':
      return 'Fingerprint';
    default:
      return 'Biometric';
  }
};

export const authenticate = async (options = {}): Promise<boolean> => {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate to access the app',
      fallbackLabel: 'Use passcode',
      disableDeviceFallback: false,
      ...options,
    });
    return result.success;
  } catch (error) {
    console.error('Biometric authentication error:', error);
    Alert.alert('Error', 'Failed to authenticate. Please try again.');
    return false;
  }
};