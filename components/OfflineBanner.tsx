import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Wifi, WifiOff } from 'lucide-react-native';
import { useOffline } from '@/contexts/OfflineContext';
import { useTheme } from '@/contexts/ThemeContext';

export function OfflineBanner() {
  const { isOnline, isConnected } = useOffline();
  const { colors } = useTheme();

  if (isConnected === null) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: isOnline ? colors.success + '20' : colors.warning + '20',
          borderColor: isOnline ? colors.success : colors.warning,
        },
      ]}
    >
      {isOnline ? (
        <Wifi size={16} color={colors.success} />
      ) : (
        <WifiOff size={16} color={colors.warning} />
      )}
      <Text
        style={[
          styles.text,
          {
            color: isOnline ? colors.success : colors.warning,
          },
        ]}
      >
        {isOnline ? 'Online' : 'Offline Mode'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    gap: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
