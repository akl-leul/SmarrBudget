// contexts/AppLockContext.tsx
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { useAuth } from "./AuthContext";

export type LockType = "password" | "pin" | "pattern" | "biometric" | "none";
export type LockStatus = "locked" | "unlocked" | "setup_required";

interface AppLockContextType {
  isLocked: boolean;
  lockStatus: LockStatus;
  lockType: LockType;
  biometricEnabled: boolean;
  isLoading: boolean;
  setLock: (type: LockType, credential: string) => Promise<boolean>;
  removeLock: () => Promise<void>;
  unlock: (credential: string) => Promise<boolean>;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  checkLockStatus: () => Promise<void>;
  changeLock: (newType: LockType, newCredential: string) => Promise<boolean>;
}

const AppLockContext = createContext<AppLockContextType | undefined>(undefined);

const STORAGE_KEYS = {
  LOCK_TYPE: "appLockType",
  LOCK_CREDENTIAL: "appLockCredentials",
  BIOMETRIC_ENABLED: "biometricEnabled",
  LOCK_ENABLED: "appLockEnabled",
};

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const [isLocked, setIsLocked] = useState(true);
  const [lockStatus, setLockStatus] = useState<LockStatus>("setup_required");
  const [lockType, setLockType] = useState<LockType>("none");
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth(); // Get user from AuthContext

  const saveToStorage = useCallback(async (key: string, value: any) => {
    try {
      // For lockType, store as plain string instead of JSON
      if (key === STORAGE_KEYS.LOCK_TYPE) {
        await SecureStore.setItemAsync(key, value);
      } else {
        await SecureStore.setItemAsync(key, JSON.stringify(value));
      }
      return true;
    } catch (error) {
      console.error(`Error saving ${key}:`, error);
      return false;
    }
  }, []);

  const loadFromStorage = useCallback(
    async (key: string, defaultValue: any) => {
      try {
        const value = await SecureStore.getItemAsync(key);
        if (value === null) return defaultValue;

        // For lockType, return as plain string
        if (key === STORAGE_KEYS.LOCK_TYPE) {
          return value;
        }

        // For other values, try to parse as JSON
        try {
          return JSON.parse(value);
        } catch {
          // If JSON parsing fails, return the value as is
          return value;
        }
      } catch (error) {
        console.error(`Error loading ${key}:`, error);
        return defaultValue;
      }
    },
    [],
  );

  // contexts/AppLockContext.tsx
  // Update the checkLockStatus function
  const checkLockStatus = useCallback(async () => {
    try {
      setIsLoading(true);

      const [savedLockType, savedCredential, isBioEnabled, lockEnabled] =
        await Promise.all([
          loadFromStorage(STORAGE_KEYS.LOCK_TYPE, "none"),
          loadFromStorage(STORAGE_KEYS.LOCK_CREDENTIAL, null),
          loadFromStorage(STORAGE_KEYS.BIOMETRIC_ENABLED, false),
          loadFromStorage(STORAGE_KEYS.LOCK_ENABLED, false),
        ]);

      const hasValidLock =
        lockEnabled &&
        savedLockType &&
        savedLockType !== "none" &&
        savedCredential;

      setLockType(savedLockType || "none");
      setBiometricEnabled(!!isBioEnabled);

      if (hasValidLock) {
        setIsLocked(true);
        setLockStatus("locked");
      } else {
        setIsLocked(false);
        // If lock was enabled but no valid lock data, set to setup_required
        setLockStatus(lockEnabled ? "setup_required" : "unlocked");
      }
    } catch (error) {
      console.error("Error checking lock status:", error);
      // On error, default to unlocked state
      setIsLocked(false);
      setLockStatus("unlocked");
      setLockType("none");
      setBiometricEnabled(false);
    } finally {
      setIsLoading(false);
    }
  }, [loadFromStorage]);
  // contexts/AppLockContext.tsx
  // Update the setLock function to properly handle navigation
  const setLock = useCallback(
    async (type: LockType, credential: string): Promise<boolean> => {
      if (!credential || type === "none") return false;

      try {
        await Promise.all([
          saveToStorage(STORAGE_KEYS.LOCK_TYPE, type),
          saveToStorage(STORAGE_KEYS.LOCK_CREDENTIAL, credential),
          saveToStorage(STORAGE_KEYS.LOCK_ENABLED, true),
        ]);

        // Update state immediately
        setLockType(type);
        setIsLocked(true);
        setLockStatus("locked");

        // Also update the lock status to ensure consistency
        await checkLockStatus();

        return true;
      } catch (error) {
        console.error("Error setting lock:", error);
        return false;
      }
    },
    [saveToStorage, checkLockStatus],
  );
  const unlock = useCallback(
    async (credential: string): Promise<boolean> => {
      try {
        const savedCredential = await loadFromStorage(
          STORAGE_KEYS.LOCK_CREDENTIAL,
          null,
        );

        if (savedCredential === credential) {
          setIsLocked(false);
          setLockStatus("unlocked");
          return true;
        }
        return false;
      } catch (error) {
        console.error("Error unlocking:", error);
        return false;
      }
    },
    [loadFromStorage],
  );

  const removeLock = useCallback(async (): Promise<void> => {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(STORAGE_KEYS.LOCK_TYPE),
        SecureStore.deleteItemAsync(STORAGE_KEYS.LOCK_CREDENTIAL),
        SecureStore.deleteItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED),
        SecureStore.deleteItemAsync(STORAGE_KEYS.LOCK_ENABLED),
      ]);

      setLockType("none");
      setIsLocked(false);
      setLockStatus("unlocked");
      setBiometricEnabled(false);
    } catch (error) {
      console.error("Error removing lock:", error);
      throw error;
    }
  }, []);

  const enableBiometric = useCallback(async (): Promise<boolean> => {
    try {
      const [hasHardware, isEnrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync()
      ]);

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          "Biometric Not Available",
          "Your device does not support biometric authentication or no biometric is enrolled.",
        );
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Enable Biometric Lock",
        fallbackLabel: "Use Passcode",
      });

      if (result.success) {
        await saveToStorage(STORAGE_KEYS.BIOMETRIC_ENABLED, true);
        setBiometricEnabled(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error enabling biometric:", error);
      return false;
    }
  }, [saveToStorage]);

  const disableBiometric = useCallback(async (): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED);
      setBiometricEnabled(false);
    } catch (error) {
      console.error("Error disabling biometric:", error);
      throw error;
    }
  }, []);

  const changeLock = useCallback(
    async (newType: LockType, newCredential: string): Promise<boolean> => {
      if (!newCredential || newType === "none") return false;

      try {
        await Promise.all([
          saveToStorage(STORAGE_KEYS.LOCK_TYPE, newType),
          saveToStorage(STORAGE_KEYS.LOCK_CREDENTIAL, newCredential),
        ]);

        setLockType(newType);
        setIsLocked(true);
        setLockStatus("locked");

        return true;
      } catch (error) {
        console.error("Error changing lock:", error);
        return false;
      }
    },
    [saveToStorage],
  );

  // Check lock status on mount and when user authentication changes
  useEffect(() => {
    checkLockStatus();
  }, [checkLockStatus, user]);

  const value: AppLockContextType = {
    isLocked,
    lockStatus,
    lockType,
    biometricEnabled,
    isLoading,
    setLock,
    removeLock,
    unlock,
    enableBiometric,
    disableBiometric,
    checkLockStatus,
    changeLock,
  };

  return (
    <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>
  );
}

export const useAppLock = (): AppLockContextType => {
  const context = useContext(AppLockContext);
  if (context === undefined) {
    throw new Error("useAppLock must be used within an AppLockProvider");
  }
  return context;
};
