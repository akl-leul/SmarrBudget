/**
 * React hook for API version management
 */

import {
    apiVersionService,
    VersionCheckResult,
    VersionInfo
} from '@/services/apiVersionService';
import { useEffect, useState } from 'react';

export interface UseApiVersionReturn {
  currentVersion: string;
  versionInfo: VersionInfo;
  isChecking: boolean;
  lastCheckResult: VersionCheckResult | null;
  checkForUpdates: () => Promise<VersionCheckResult>;
  updateVersion: (newVersion: string) => Promise<boolean>;
  clearCache: () => Promise<void>;
}

export function useApiVersion(): UseApiVersionReturn {
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheckResult, setLastCheckResult] = useState<VersionCheckResult | null>(null);

  const currentVersion = apiVersionService.getCurrentVersion();
  const versionInfo = apiVersionService.getVersionInfo();

  const checkForUpdates = async (): Promise<VersionCheckResult> => {
    setIsChecking(true);
    try {
      const result = await apiVersionService.checkForUpdates();
      setLastCheckResult(result);
      return result;
    } finally {
      setIsChecking(false);
    }
  };

  const updateVersion = async (newVersion: string): Promise<boolean> => {
    const success = await apiVersionService.updateVersion(newVersion);
    if (success) {
      // Refresh version info
      setLastCheckResult(null);
    }
    return success;
  };

  const clearCache = async (): Promise<void> => {
    await apiVersionService.clearCache();
    setLastCheckResult(null);
  };

  // Schedule periodic version checks
  useEffect(() => {
    apiVersionService.scheduleVersionCheck();
  }, []);

  return {
    currentVersion,
    versionInfo,
    isChecking,
    lastCheckResult,
    checkForUpdates,
    updateVersion,
    clearCache,
  };
}
