import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff, AlertCircle } from 'lucide-react-native';
import { useOffline } from '@/contexts/OfflineContext';
import { useTheme } from '@/contexts/ThemeContext';

interface OfflineIndicatorProps {
  message?: string;
  showIcon?: boolean;
}

export function OfflineIndicator({
  message = 'Changes will sync when you’re back online',
  showIcon = true,
}: OfflineIndicatorProps) {
  const { isOnline } = useOffline();
  const { colors } = useTheme();

  if (isOnline) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.warning + '15',
          borderColor: colors.warning + '40',
          borderWidth: 1,
        },
      ]}
    >
      {showIcon && <WifiOff size={14} color={colors.warning} />}
      <Text style={[styles.text, { color: colors.warning }]}>
        {message}
      </Text>
    </View>
  );
}

export function SyncPendingIndicator({ count }: { count: number }) {
  const { colors } = useTheme();

  if (count === 0) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.accent + '15',
          borderColor: colors.accent + '40',
          borderWidth: 1,
        },
      ]}
    >
      <AlertCircle size={14} color={colors.accent} />
      <Text style={[styles.text, { color: colors.accent }]}>
        {count} change{count > 1 ? 's' : ''} pending sync
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 8,
    marginVertical: 4,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
});
