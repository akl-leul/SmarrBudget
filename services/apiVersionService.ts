/**
 * API Version Management Service
 * Handles API version checking, updating, and compatibility
 */

import { API_COMPATIBILITY, API_CONFIG, API_UPDATE_CONFIG } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface VersionInfo {
  version: string;
  isCompatible: boolean;
  updateRequired: boolean;
  deprecationWarning?: string;
  supportedUntil?: string;
}

export interface VersionCheckResult {
  current: string;
  latest: string;
  needsUpdate: boolean;
  isCompatible: boolean;
  minSupported: string;
  maxSupported: string;
}

class ApiVersionService {
  private static instance: ApiVersionService;
  private readonly STORAGE_KEYS = {
    LAST_VERSION_CHECK: 'api_last_version_check',
    CACHED_VERSION_INFO: 'api_cached_version_info',
    VERSION_UPDATE_PROMPTED: 'api_version_update_prompted',
  };

  static getInstance(): ApiVersionService {
    if (!ApiVersionService.instance) {
      ApiVersionService.instance = new ApiVersionService();
    }
    return ApiVersionService.instance;
  }

  /**
   * Get current API version
   */
  getCurrentVersion(): string {
    return API_CONFIG.version;
  }

  /**
   * Check if current version is compatible
   */
  isVersionCompatible(version: string = this.getCurrentVersion()): boolean {
    const { minSupportedVersion, maxSupportedVersion } = API_COMPATIBILITY;
    
    // Simple version comparison (assumes semantic versioning like v1, v2, etc.)
    const compareVersions = (v1: string, v2: string): number => {
      const num1 = parseInt(v1.replace('v', ''));
      const num2 = parseInt(v2.replace('v', ''));
      return num1 - num2;
    };

    const minCheck = compareVersions(version, minSupportedVersion) >= 0;
    const maxCheck = compareVersions(version, maxSupportedVersion) <= 0;
    
    return minCheck && maxCheck;
  }

  /**
   * Fetch latest API version from server
   */
  async fetchLatestVersion(): Promise<string> {
    try {
      // In a real implementation, this would call your API version endpoint
      // For now, we'll simulate with a timeout and return current version
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Simulate version check - in production, this would be:
      // const response = await fetch(`${API_CONFIG.baseUrl}/api/version`);
      // const data = await response.json();
      // return data.version;
      
      return this.getCurrentVersion(); // Return current for now
    } catch (error) {
      console.warn('Failed to fetch latest API version:', error);
      return this.getCurrentVersion();
    }
  }

  /**
   * Check for API version updates
   */
  async checkForUpdates(): Promise<VersionCheckResult> {
    const currentVersion = this.getCurrentVersion();
    const latestVersion = await this.fetchLatestVersion();
    
    const needsUpdate = currentVersion !== latestVersion;
    const isCompatible = this.isVersionCompatible(currentVersion);
    
    return {
      current: currentVersion,
      latest: latestVersion,
      needsUpdate,
      isCompatible,
      minSupported: API_COMPATIBILITY.minSupportedVersion,
      maxSupported: API_COMPATIBILITY.maxSupportedVersion,
    };
  }

  /**
   * Get version information for display
   */
  getVersionInfo(version?: string): VersionInfo {
    const targetVersion = version || this.getCurrentVersion();
    const isCompatible = this.isVersionCompatible(targetVersion);
    
    return {
      version: targetVersion,
      isCompatible,
      updateRequired: !isCompatible || targetVersion !== this.getCurrentVersion(),
      deprecationWarning: !isCompatible ? 
        `Version ${targetVersion} is no longer supported. Please update.` : 
        undefined,
    };
  }

  /**
   * Schedule periodic version checks
   */
  async scheduleVersionCheck(): Promise<void> {
    if (!API_UPDATE_CONFIG.enableAutoUpdate) {
      return;
    }

    const lastCheck = await AsyncStorage.getItem(this.STORAGE_KEYS.LAST_VERSION_CHECK);
    const now = Date.now();
    
    if (lastCheck) {
      const timeSinceLastCheck = now - parseInt(lastCheck);
      if (timeSinceLastCheck < API_UPDATE_CONFIG.checkInterval) {
        return; // Not time to check yet
      }
    }

    try {
      await this.performVersionCheck();
      await AsyncStorage.setItem(this.STORAGE_KEYS.LAST_VERSION_CHECK, now.toString());
    } catch (error) {
      console.warn('Version check failed:', error);
    }
  }

  /**
   * Perform version check with retry logic
   */
  private async performVersionCheck(attempt = 1): Promise<VersionCheckResult> {
    try {
      return await this.checkForUpdates();
    } catch (error) {
      if (attempt < API_UPDATE_CONFIG.retryAttempts) {
        await new Promise(resolve => 
          setTimeout(resolve, API_UPDATE_CONFIG.retryDelay * attempt)
        );
        return this.performVersionCheck(attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Update API version (for admin/development use)
   */
  async updateVersion(newVersion: string): Promise<boolean> {
    try {
      // Validate new version format
      if (!/^v\d+$/.test(newVersion)) {
        throw new Error('Invalid version format. Expected format: v1, v2, etc.');
      }

      // Check if new version is supported
      if (!this.isVersionCompatible(newVersion)) {
        throw new Error(`Version ${newVersion} is not compatible`);
      }

      // In a real implementation, this would update environment variables
      // or configuration files. For now, we'll just store it in AsyncStorage
      await AsyncStorage.setItem('api_override_version', newVersion);
      
      console.log(`API version updated to: ${newVersion}`);
      return true;
    } catch (error) {
      console.error('Failed to update API version:', error);
      return false;
    }
  }

  /**
   * Get API headers with version information
   */
  getApiHeaders(): Record<string, string> {
    return {
      ...API_CONFIG.headers,
      'API-Version': this.getCurrentVersion(),
      'Client-Version': API_CONFIG.version,
    };
  }

  /**
   * Clear cached version information
   */
  async clearCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        this.STORAGE_KEYS.LAST_VERSION_CHECK,
        this.STORAGE_KEYS.CACHED_VERSION_INFO,
        this.STORAGE_KEYS.VERSION_UPDATE_PROMPTED,
        'api_override_version',
      ]);
    } catch (error) {
      console.warn('Failed to clear version cache:', error);
    }
  }
}

// Export singleton instance
export const apiVersionService = ApiVersionService.getInstance();

// Export utility functions for convenience
export const getCurrentApiVersion = () => apiVersionService.getCurrentVersion();
export const isApiVersionCompatible = (version?: string) => apiVersionService.isVersionCompatible(version);
export const checkApiVersionUpdates = () => apiVersionService.checkForUpdates();
export const getApiVersionInfo = (version?: string) => apiVersionService.getVersionInfo(version);
export const getApiHeaders = () => apiVersionService.getApiHeaders();
