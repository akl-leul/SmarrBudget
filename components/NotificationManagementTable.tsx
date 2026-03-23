
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Clock, Edit, Eye, EyeOff, Flag, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Card } from './Card';
import { Typography } from './Typography';

interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  is_active: boolean;
  display_start_date: string;
  display_end_date: string | null;
  display_duration_hours: number | null;
  priority: number;
  created_at: string;
}

interface NotificationManagementTableProps {
  onEdit: (notification: Notification) => void;
  onDelete: (notificationId: string) => void;
}

export const NotificationManagementTable: React.FC<NotificationManagementTableProps> = ({
  onEdit,
  onDelete,
}) => {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterActive, setFilterActive] = useState<boolean | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      // First check if user is admin
      const { data: { user } } = await supabase.auth.getUser();
      console.log('Current user:', user?.id);

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user?.id)
        .single();
      
      console.log('User is admin:', profile?.is_admin);

      if (!profile?.is_admin) {
        Alert.alert('Access Denied', 'You must be an admin to view notifications');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Loaded notifications:', data?.length);
      setNotifications(data || []);
    } catch (error: any) {
      console.error('Error loading notifications:', error);
      Alert.alert(
        'Error', 
        `Failed to load notifications: ${error.message || 'Unknown error'}\n\nPlease ensure:\n1. You are logged in as an admin\n2. The database migration has been run\n3. RLS policies are correctly set up`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (notificationId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_active: !currentStatus })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, is_active: !currentStatus } : n
        )
      );

      Alert.alert('Success', `Notification ${!currentStatus ? 'activated' : 'deactivated'}`);
    } catch (error) {
      console.error('Error toggling notification:', error);
      Alert.alert('Error', 'Failed to update notification');
    }
  };

  const handleDelete = (notificationId: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', notificationId);

              if (error) throw error;

              setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
              Alert.alert('Success', 'Notification deleted');
              onDelete(notificationId);
            } catch (error) {
              console.error('Error deleting notification:', error);
              Alert.alert('Error', 'Failed to delete notification');
            }
          },
        },
      ]
    );
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredNotifications.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNotifications.map((n) => n.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;

    Alert.alert(
      'Delete Selected Notifications',
      `Are you sure you want to delete ${selectedIds.size} notification(s)? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBulkActionLoading(true);
            try {
              const { error } = await supabase
                .from('notifications')
                .delete()
                .in('id', Array.from(selectedIds));

              if (error) throw error;

              setNotifications((prev) =>
                prev.filter((n) => !selectedIds.has(n.id))
              );
              setSelectedIds(new Set());
              Alert.alert('Success', `Deleted ${selectedIds.size} notification(s)`);
            } catch (error) {
              console.error('Error bulk deleting:', error);
              Alert.alert('Error', 'Failed to delete notifications');
            } finally {
              setBulkActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleBulkActivate = async (activate: boolean) => {
    if (selectedIds.size === 0) return;

    setBulkActionLoading(true);
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_active: activate })
        .in('id', Array.from(selectedIds));

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) =>
          selectedIds.has(n.id) ? { ...n, is_active: activate } : n
        )
      );
      setSelectedIds(new Set());
      Alert.alert(
        'Success',
        `${selectedIds.size} notification(s) ${activate ? 'activated' : 'deactivated'}`
      );
    } catch (error) {
      console.error('Error bulk updating:', error);
      Alert.alert('Error', 'Failed to update notifications');
    } finally {
      setBulkActionLoading(false);
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || n.type === filterType;
    const matchesActive =
      filterActive === 'all' || n.is_active === filterActive;

    return matchesSearch && matchesType && matchesActive;
  });

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'alert':
        return colors.error;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'info':
        return colors.accent;
      default:
        return colors.primary;
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 3:
        return 'Urgent';
      case 2:
        return 'High';
      case 1:
        return 'Normal';
      default:
        return 'Low';
    }
  };

  const isExpired = (endDate: string | null) => {
    if (!endDate) return false;
    return new Date(endDate) < new Date();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Typography variant="body" color={colors.textSecondary} style={styles.loadingText}>
          Loading notifications...
        </Typography>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Bulk Actions Toolbar */}
      {selectedIds.size > 0 && (
        <View style={[styles.bulkToolbar, { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}>
          <Typography variant="body" color={colors.primary} style={styles.bulkText}>
            {selectedIds.size} selected
          </Typography>
          <View style={styles.bulkActions}>
            <TouchableOpacity
              style={[styles.bulkButton, { backgroundColor: colors.success }]}
              onPress={() => handleBulkActivate(true)}
              disabled={bulkActionLoading}
            >
              <Typography variant="caption" style={styles.bulkButtonText}>
                Activate
              </Typography>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkButton, { backgroundColor: colors.warning }]}
              onPress={() => handleBulkActivate(false)}
              disabled={bulkActionLoading}
            >
              <Typography variant="caption" style={styles.bulkButtonText}>
                Deactivate
              </Typography>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkButton, { backgroundColor: colors.error }]}
              onPress={handleBulkDelete}
              disabled={bulkActionLoading}
            >
              <Typography variant="caption" style={styles.bulkButtonText}>
                Delete
              </Typography>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
              onPress={() => setSelectedIds(new Set())}
              disabled={bulkActionLoading}
            >
              <Typography variant="caption" color={colors.text}>
                Cancel
              </Typography>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Reload and Select All */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[styles.reloadButton, { backgroundColor: colors.primary }]}
          onPress={loadNotifications}
          disabled={loading}
        >
          <Typography variant="body" style={styles.reloadButtonText}>
            {loading ? 'Loading...' : 'Reload'}
          </Typography>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.selectAllButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={toggleSelectAll}
        >
          <Typography variant="body" color={colors.text}>
            {selectedIds.size === filteredNotifications.length && filteredNotifications.length > 0
              ? 'Deselect All'
              : 'Select All'}
          </Typography>
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <TextInput
          style={[
            styles.searchInput,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          placeholder="Search notifications..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  filterType === 'all' ? colors.primary : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setFilterType('all')}
          >
            <Typography
              variant="caption"
              color={filterType === 'all' ? '#FFFFFF' : colors.text}
            >
              All Types
            </Typography>
          </TouchableOpacity>

          {['announcement', 'alert', 'success', 'warning', 'info'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    filterType === type ? getTypeColor(type) : colors.surface,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setFilterType(type)}
            >
              <Typography
                variant="caption"
                color={filterType === type ? '#FFFFFF' : colors.text}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Typography>
            </TouchableOpacity>
          ))}

          <View style={styles.filterDivider} />

          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  filterActive === 'all' ? colors.primary : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setFilterActive('all')}
          >
            <Typography
              variant="caption"
              color={filterActive === 'all' ? '#FFFFFF' : colors.text}
            >
              All Status
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  filterActive === true ? colors.success : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setFilterActive(true)}
          >
            <Typography
              variant="caption"
              color={filterActive === true ? '#FFFFFF' : colors.text}
            >
              Active
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  filterActive === false ? colors.error : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setFilterActive(false)}
          >
            <Typography
              variant="caption"
              color={filterActive === false ? '#FFFFFF' : colors.text}
            >
              Inactive
            </Typography>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Notifications List */}
      <Typography variant="body" color={colors.textSecondary} style={styles.countText}>
        {filteredNotifications.length} notification(s) found
      </Typography>

      <ScrollView style={styles.listContainer}>
        {filteredNotifications.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Typography variant="body" color={colors.textSecondary}>
              No notifications found
            </Typography>
          </Card>
        ) : (
          filteredNotifications.map((notification) => (
            <Card key={notification.id} style={styles.notificationCard}>
              {/* Checkbox and Content */}
              <View style={styles.cardRow}>
                {/* Checkbox */}
                <TouchableOpacity
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: selectedIds.has(notification.id)
                        ? colors.primary
                        : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => toggleSelection(notification.id)}
                >
                  {selectedIds.has(notification.id) && (
                    <View style={styles.checkmark} />
                  )}
                </TouchableOpacity>

                {/* Content */}
                <View style={styles.cardContent}>
                  {/* Header */}
                  <View style={styles.notificationHeader}>
                    <View style={styles.notificationHeaderLeft}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: getTypeColor(notification.type) },
                    ]}
                  >
                    <Typography variant="caption" style={styles.typeBadgeText}>
                      {notification.type}
                    </Typography>
                  </View>

                  <View
                    style={[
                      styles.priorityBadge,
                      {
                        backgroundColor:
                          notification.priority >= 2
                            ? colors.error + '20'
                            : colors.surface,
                      },
                    ]}
                  >
                    <Flag
                      size={12}
                      color={
                        notification.priority >= 2 ? colors.error : colors.textSecondary
                      }
                    />
                    <Typography
                      variant="caption"
                      color={
                        notification.priority >= 2 ? colors.error : colors.textSecondary
                      }
                      style={styles.priorityText}
                    >
                      {getPriorityLabel(notification.priority)}
                    </Typography>
                  </View>

                  {isExpired(notification.display_end_date) && (
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: colors.error + '20' },
                      ]}
                    >
                      <Typography variant="caption" color={colors.error}>
                        Expired
                      </Typography>
                    </View>
                  )}
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() =>
                      handleToggleActive(notification.id, notification.is_active)
                    }
                  >
                    {notification.is_active ? (
                      <Eye size={18} color={colors.success} />
                    ) : (
                      <EyeOff size={18} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => onEdit(notification)}
                  >
                    <Edit size={18} color={colors.primary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDelete(notification.id)}
                  >
                    <Trash2 size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Content */}
              <View style={styles.notificationContent}>
                <Typography variant="h3" style={styles.notificationTitle}>
                  {notification.title}
                </Typography>
                <Typography
                  variant="body"
                  color={colors.textSecondary}
                  numberOfLines={2}
                >
                  {notification.message}
                </Typography>
              </View>

              {/* Footer */}
              <View style={styles.notificationFooter}>
                <View style={styles.footerItem}>
                  <Clock size={14} color={colors.textSecondary} />
                  <Typography variant="caption" color={colors.textSecondary}>
                    {notification.display_duration_hours
                      ? `${notification.display_duration_hours}h`
                      : 'Permanent'}
                  </Typography>
                </View>

                <Typography variant="caption" color={colors.textSecondary}>
                  {new Date(notification.created_at).toLocaleDateString()}
                </Typography>
              </View>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
  },
  reloadContainer: {
    marginBottom: 16,
  },
  reloadButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  reloadButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  filtersContainer: {
    marginBottom: 16,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  filterDivider: {
    width: 1,
    marginHorizontal: 8,
  },
  countText: {
    marginBottom: 12,
  },
  listContainer: {
    flex: 1,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
  },
  notificationCard: {
    padding: 16,
    marginBottom: 12,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  notificationHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  typeBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
  },
  priorityText: {
    fontSize: 10,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  notificationContent: {
    marginBottom: 12,
  },
  notificationTitle: {
    marginBottom: 4,
  },
  notificationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bulkToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  bulkText: {
    fontWeight: '600',
  },
  bulkActions: {
    flexDirection: 'row',
    gap: 8,
  },
  bulkButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  bulkButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  selectAllButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    width: 12,
    height: 12,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  cardContent: {
    flex: 1,
  },
});
