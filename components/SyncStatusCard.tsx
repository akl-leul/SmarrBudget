import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Typography } from '@/components/Typography';
import { useTheme } from '@/contexts/ThemeContext';
import { WifiOff, Wifi, ArrowRight, RefreshCw } from 'lucide-react-native';

interface Props {
  pendingCount: number;
  lastSync: string | null;
  onSync: () => void | Promise<void>;
  syncing: boolean;
  isOnline: boolean;
}

export function SyncStatusCard({ pendingCount, lastSync, onSync, syncing, isOnline }: Props) {
  const { colors } = useTheme();
  const statusColor = isOnline ? colors.success : colors.warning;
  const statusIcon = isOnline ? <Wifi size={18} color={statusColor} /> : <WifiOff size={18} color={statusColor} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.left}>
        <View style={[styles.statusPill, { backgroundColor: statusColor + '25' }]}>
          {statusIcon}
          <Typography variant="caption" color={statusColor}>
            {isOnline ? 'Online' : 'Offline'}
          </Typography>
        </View>
        <View style={styles.details}>
          <Typography variant="body">
            {pendingCount > 0 ? `${pendingCount} change${pendingCount > 1 ? 's' : ''} pending sync` : 'All changes synced'}
          </Typography>
          <Typography variant="caption" color={colors.textSecondary}>
            Last sync {lastSync ? new Date(lastSync).toLocaleTimeString() : 'not yet'}
          </Typography>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.syncButton, { borderColor: colors.border }]}
        onPress={onSync}
        disabled={syncing || (!isOnline && pendingCount === 0)}
        activeOpacity={0.8}
      >
        {syncing ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : pendingCount > 0 ? (
          <RefreshCw size={18} color={colors.primary} />
        ) : (
          <ArrowRight size={18} color={colors.primary} />
        )}
        <Typography variant="caption" color={colors.primary}>
          {syncing ? 'Syncing' : pendingCount > 0 ? 'Sync now' : 'Refresh'}
        </Typography>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  left: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  details: {
    flex: 1,
    gap: 4,
  },
  syncButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});

