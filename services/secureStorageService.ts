import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import * as SecureStore from 'expo-secure-store';

// Storage keys
const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  APP_LOCK_TYPE: 'app_lock_type',
  APP_LOCK_CREDENTIALS: 'app_lock_credentials',
  BIOMETRIC_ENABLED: 'biometric_enabled',
  PERSISTENT_LOGIN: 'persistent_login',
  LAST_UNLOCK_TIME: 'last_unlock_time',
} as const;

// Encryption key (in production, this should be derived from device-specific info)
const ENCRYPTION_KEY = 'smart_budget_app_lock_key_2024';

export type LockType = 'password' | 'pin' | 'pattern' | 'biometric' | 'none';

export interface LockCredentials {
  type: LockType;
  data: string; // Hashed password, PIN, pattern, or biometric public key
  salt: string;
  biometricEnabled?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

class SecureStorageService {
  /**
   * Store authentication tokens securely
   */
  async storeAuthTokens(tokens: AuthTokens): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(
        STORAGE_KEYS.AUTH_TOKEN,
        tokens.accessToken,
        { requireAuthentication: false }
      );
      
      await SecureStore.setItemAsync(
        STORAGE_KEYS.REFRESH_TOKEN,
        tokens.refreshToken,
        { requireAuthentication: false }
      );
      
      await AsyncStorage.setItem(STORAGE_KEYS.PERSISTENT_LOGIN, 'true');
      
      return true;
    } catch (error) {
      console.error('Error storing auth tokens:', error);
      return false;
    }
  }

  /**
   * Retrieve authentication tokens
   */
  async getAuthTokens(): Promise<AuthTokens | null> {
    try {
      const [accessToken, refreshToken, persistentLogin] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN),
        SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.PERSISTENT_LOGIN),
      ]);

      if (!accessToken || !refreshToken || persistentLogin !== 'true') {
        return null;
      }

      return {
        accessToken,
        refreshToken,
        expiresAt: '', // Supabase handles token expiration
      };
    } catch (error) {
      console.error('Error retrieving auth tokens:', error);
      return null;
    }
  }

  /**
   * Clear authentication tokens
   */
  async clearAuthTokens(): Promise<boolean> {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN),
        SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
        AsyncStorage.removeItem(STORAGE_KEYS.PERSISTENT_LOGIN),
      ]);
      return true;
    } catch (error) {
      console.error('Error clearing auth tokens:', error);
      return false;
    }
  }

  /**
   * Store app lock credentials with encryption
   */
  async storeLockCredentials(credentials: LockCredentials): Promise<boolean> {
    try {
      const encryptedData = this.encrypt(JSON.stringify(credentials));
      
      await SecureStore.setItemAsync(
        STORAGE_KEYS.APP_LOCK_CREDENTIALS,
        encryptedData,
        { requireAuthentication: false }
      );
      
      await SecureStore.setItemAsync(
        STORAGE_KEYS.APP_LOCK_TYPE,
        credentials.type,
        { requireAuthentication: false }
      );
      
      if (credentials.biometricEnabled) {
        await SecureStore.setItemAsync(
          STORAGE_KEYS.BIOMETRIC_ENABLED,
          'true',
          { requireAuthentication: false }
        );
      }
      
      return true;
    } catch (error) {
      console.error('Error storing lock credentials:', error);
      return false;
    }
  }

  /**
   * Retrieve and decrypt app lock credentials
   */
  async getLockCredentials(): Promise<LockCredentials | null> {
    try {
      const [encryptedData, lockType, biometricEnabled] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.APP_LOCK_CREDENTIALS),
        SecureStore.getItemAsync(STORAGE_KEYS.APP_LOCK_TYPE),
        SecureStore.getItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED),
      ]);

      if (!encryptedData || !lockType) {
        return null;
      }

      const decryptedData = this.decrypt(encryptedData);
      const credentials: LockCredentials = JSON.parse(decryptedData);
      
      credentials.biometricEnabled = biometricEnabled === 'true';
      
      return credentials;
    } catch (error) {
      console.error('Error retrieving lock credentials:', error);
      return null;
    }
  }

  /**
   * Get current lock type
   */
  async getLockType(): Promise<LockType> {
    try {
      const lockType = await SecureStore.getItemAsync(STORAGE_KEYS.APP_LOCK_TYPE);
      return (lockType as LockType) || 'none';
    } catch (error) {
      console.error('Error getting lock type:', error);
      return 'none';
    }
  }

  /**
   * Check if biometric is enabled
   */
  async isBiometricEnabled(): Promise<boolean> {
    try {
      const enabled = await SecureStore.getItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED);
      return enabled === 'true';
    } catch (error) {
      console.error('Error checking biometric status:', error);
      return false;
    }
  }

  /**
   * Clear app lock credentials
   */
  async clearLockCredentials(): Promise<boolean> {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(STORAGE_KEYS.APP_LOCK_CREDENTIALS),
        SecureStore.deleteItemAsync(STORAGE_KEYS.APP_LOCK_TYPE),
        SecureStore.deleteItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED),
        SecureStore.deleteItemAsync(STORAGE_KEYS.LAST_UNLOCK_TIME),
      ]);
      return true;
    } catch (error) {
      console.error('Error clearing lock credentials:', error);
      return false;
    }
  }

  /**
   * Update last unlock time
   */
  async updateLastUnlockTime(): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(
        STORAGE_KEYS.LAST_UNLOCK_TIME,
        Date.now().toString(),
        { requireAuthentication: false }
      );
      return true;
    } catch (error) {
      console.error('Error updating unlock time:', error);
      return false;
    }
  }

  /**
   * Get last unlock time
   */
  async getLastUnlockTime(): Promise<number | null> {
    try {
      const time = await SecureStore.getItemAsync(STORAGE_KEYS.LAST_UNLOCK_TIME);
      return time ? parseInt(time, 10) : null;
    } catch (error) {
      console.error('Error getting last unlock time:', error);
      return null;
    }
  }

  /**
   * Hash password/PIN/pattern for secure storage
   */
  hashCredential(credential: string, salt?: string): { hash: string; salt: string } {
    const actualSalt = salt || CryptoJS.lib.WordArray.random(32).toString();
    const hash = CryptoJS.PBKDF2(credential, actualSalt, {
      keySize: 256 / 32,
      iterations: 10000,
    }).toString();
    
    return { hash, salt: actualSalt };
  }

  /**
   * Verify credential against stored hash
   */
  verifyCredential(credential: string, storedHash: string, salt: string): boolean {
    const { hash } = this.hashCredential(credential, salt);
    return hash === storedHash;
  }

  /**
   * Encrypt data
   */
  private encrypt(data: string): string {
    return CryptoJS.AES.encrypt(data, ENCRYPTION_KEY).toString();
  }

  /**
   * Decrypt data
   */
  private decrypt(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  /**
   * Check if persistent login is enabled
   */
  async isPersistentLoginEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem(STORAGE_KEYS.PERSISTENT_LOGIN);
      return enabled === 'true';
    } catch (error) {
      console.error('Error checking persistent login:', error);
      return false;
    }
  }

  /**
   * Enable/disable persistent login
   */
  async setPersistentLogin(enabled: boolean): Promise<boolean> {
    try {
      if (enabled) {
        await AsyncStorage.setItem(STORAGE_KEYS.PERSISTENT_LOGIN, 'true');
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.PERSISTENT_LOGIN);
        await this.clearAuthTokens();
      }
      return true;
    } catch (error) {
      console.error('Error setting persistent login:', error);
      return false;
    }
  }
}

export default new SecureStorageService();
