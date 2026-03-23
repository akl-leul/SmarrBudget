import { useAppSettings } from './useAppSettings';

/**
 * Hook to get the current app icon and name
 * This provides a simple interface for components to access app branding
 */
export function useAppIcon() {
  const { getSetting, loading } = useAppSettings();

  const appIcon = getSetting('app_icon');
  const appName = getSetting('app_name') || 'SmartBudget';

  return {
    appIcon,
    appName,
    loading,
  };
}
