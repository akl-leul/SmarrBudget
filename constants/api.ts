/**
 * API configuration constants
 */

// API version from environment variables
export const API_VERSION = process.env.EXPO_PUBLIC_API_VERSION || 'v1';

// API base URL configuration
export const API_CONFIG = {
  version: API_VERSION,
  baseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  endpoints: {
    // Versioned endpoints
    auth: `/auth/${API_VERSION}`,
    users: `/users/${API_VERSION}`,
    profiles: `/profiles/${API_VERSION}`,
    settings: `/settings/${API_VERSION}`,
    notifications: `/notifications/${API_VERSION}`,
  },
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'API-Version': API_VERSION,
  },
};

// API version compatibility
export const API_COMPATIBILITY = {
  minSupportedVersion: 'v1',
  maxSupportedVersion: 'v1',
  currentVersion: API_VERSION,
  deprecatedVersions: [] as string[],
};

// API version update settings
export const API_UPDATE_CONFIG = {
  checkInterval: 24 * 60 * 60 * 1000, // 24 hours
  retryAttempts: 3,
  retryDelay: 5000, // 5 seconds
  enableAutoUpdate: process.env.EXPO_PUBLIC_ENV === 'production',
};
