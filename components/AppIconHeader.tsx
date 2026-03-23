import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppIcon } from '@/hooks/useAppIcon';

interface AppIconHeaderProps {
  size?: number;
  showName?: boolean;
}

/**
 * Displays the app icon and optionally the app name
 * Uses the dynamic icon uploaded by admin, or falls back to app name initial
 */
export function AppIconHeader({ size = 40, showName = false }: AppIconHeaderProps) {
  const { colors } = useTheme();
  const { appIcon, appName } = useAppIcon();

  return (
    <View style={styles.container}>
      {appIcon ? (
        <Image
          source={{ uri: appIcon }}
          style={[styles.icon, { width: size, height: size, borderRadius: size / 5 }]}
          resizeMode="cover"
        />
      ) : (
        <View 
          style={[
            styles.iconPlaceholder, 
            { 
              width: size, 
              height: size, 
              borderRadius: size / 5,
              backgroundColor: colors.primary 
            }
          ]}
        >
          <Text style={[styles.iconText, { fontSize: size / 2 }]}>
            {appName.charAt(0)}
          </Text>
        </View>
      )}
      {showName && (
        <Text style={[styles.appName, { color: colors.text }]}>{appName}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    // Size is set dynamically via props
  },
  iconPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontWeight: 'bold',
    color: '#fff',
  },
  appName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});
