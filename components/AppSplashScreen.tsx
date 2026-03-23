import { useTheme } from '@/contexts/ThemeContext';
import { useAppSettings } from '@/hooks/useAppSettings';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

interface AppSplashScreenProps {
  onReady?: () => void;
}

export function AppSplashScreen({ onReady }: AppSplashScreenProps) {
  const { colors } = useTheme();
  const { getSetting, loading } = useAppSettings();
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    // Keep the native splash screen visible while we fetch app settings
    SplashScreen.preventAutoHideAsync();
  }, []);

  useEffect(() => {
    async function prepare() {
      try {
        // Wait for settings to load
        if (!loading) {
          // Small delay for smooth transition
          await new Promise(resolve => setTimeout(resolve, 500));
          setAppReady(true);
        }
      } catch (e) {
        console.warn(e);
        setAppReady(true);
      }
    }

    prepare();
  }, [loading]);

  useEffect(() => {
    if (appReady) {
      // Hide the native splash screen
      SplashScreen.hideAsync();
      onReady?.();
    }
  }, [appReady, onReady]);

  const appIcon = getSetting('app_icon');
  const appName = getSetting('app_name') || 'SmartBudget';

  // Don't render anything if splash is ready (component unmounts)
  if (appReady) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {appIcon ? (
          <Image
            source={{ uri: appIcon }}
            style={styles.icon}
            resizeMode="contain"
          />
        ) : (
          <View style={[styles.iconPlaceholder, { backgroundColor: colors.primary }]}>
            <Text style={styles.iconText}>{appName.charAt(0)}</Text>
          </View>
        )}
        <Text style={[styles.appName, { color: colors.text }]}>{appName}</Text>
        <ActivityIndicator 
          size="large" 
          color={colors.primary} 
          style={styles.loader}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  icon: {
    width: 200,
    height: 200,
    borderRadius: 40,
    marginBottom: 24,
  },
  iconPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconText: {
    fontSize: 80,
    fontWeight: 'bold',
    color: '#fff',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  loader: {
    marginTop: 16,
  },
});
