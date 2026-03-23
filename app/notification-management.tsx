import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Plus, X, Bell } from 'lucide-react-native';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { NotificationManagementTable } from '@/components/NotificationManagementTable';
import { SendNotificationModal } from '@/components/SendNotificationModal';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface EditingNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  action_url: string | null;
  display_duration_hours: number | null;
  display_end_date: string | null;
  priority: number;
  is_active: boolean;
}

export default function NotificationManagementScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingNotification, setEditingNotification] = useState<EditingNotification | null>(null);
  const [saving, setSaving] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Load users on mount
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .order('username', { ascending: true });

      if (error) throw error;
      setUsers(data || []);
      Alert.alert('Success', 'Users loaded successfully');
    } catch (error) {
      console.error('Error loading users:', error);
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  };

  // Check if user is admin
  if (!profile?.is_admin) {
    Alert.alert('Access Denied', 'You do not have permission to access this page.');
    router.back();
    return null;
  }

  const handleCreateNotification = () => {
    Alert.alert('Create Notification', 'Opening notification creation form');
    setCreateModalVisible(true);
  };

  const handleEdit = (notification: any) => {
    Alert.alert('Edit Mode', `Editing notification: ${notification.title}`);
    setEditingNotification({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      action_url: notification.action_url,
      display_duration_hours: notification.display_duration_hours,
      display_end_date: notification.display_end_date,
      priority: notification.priority,
      is_active: notification.is_active,
    });
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    if (!editingNotification) return;

    if (!editingNotification.title.trim() || !editingNotification.message.trim()) {
      Alert.alert('Error', 'Title and message are required');
      return;
    }

    setSaving(true);
    try {
      // Calculate new end date if duration changed
      const displayEndDate = editingNotification.display_duration_hours
        ? new Date(Date.now() + editingNotification.display_duration_hours * 60 * 60 * 1000).toISOString()
        : null;

      const { error } = await supabase
        .from('notifications')
        .update({
          title: editingNotification.title.trim(),
          message: editingNotification.message.trim(),
          type: editingNotification.type,
          action_url: editingNotification.action_url || null,
          display_duration_hours: editingNotification.display_duration_hours,
          display_end_date: displayEndDate,
          priority: editingNotification.priority,
          is_active: editingNotification.is_active,
        })
        .eq('id', editingNotification.id);

      if (error) throw error;

      Alert.alert('Success', 'Notification updated successfully');
      setEditModalVisible(false);
      setEditingNotification(null);
    } catch (error: any) {
      console.error('Error updating notification:', error);
      Alert.alert('Error', error.message || 'Failed to update notification');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (notificationId: string) => {
    // The delete is handled in the table component
    console.log('Notification deleted:', notificationId);
    Alert.alert('Success', 'Notification deleted successfully');
  };

  const handleCloseModal = () => {
    Alert.alert('Cancelled', 'Edit cancelled, no changes were saved');
    setEditModalVisible(false);
    setEditingNotification(null);
  };

  const notificationTypes = [
    { value: 'announcement', label: 'Announcement', color: colors.primary },
    { value: 'info', label: 'Info', color: colors.accent },
    { value: 'success', label: 'Success', color: colors.success },
    { value: 'warning', label: 'Warning', color: colors.warning },
    { value: 'alert', label: 'Alert', color: colors.error },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Alert.alert('Navigation', 'Returning to previous screen');
            router.back();
          }}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Typography variant="h2">Notification Management</Typography>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: colors.primary }]}
          onPress={handleCreateNotification}
        >
          <Plus size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <NotificationManagementTable onEdit={handleEdit} onDelete={handleDelete} />
      </View>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Typography variant="h3">Edit Notification</Typography>
              <TouchableOpacity onPress={handleCloseModal} disabled={saving}>
                <X size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Type */}
              <View style={styles.formSection}>
                <Typography variant="label" style={styles.label}>
                  Type
                </Typography>
                <View style={styles.typeContainer}>
                  {notificationTypes.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.typeChip,
                        {
                          backgroundColor:
                            editingNotification?.type === type.value
                              ? type.color + '20'
                              : colors.surface,
                          borderColor:
                            editingNotification?.type === type.value
                              ? type.color
                              : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Alert.alert('Type Changed', `Notification type set to: ${type.label}`);
                        setEditingNotification((prev) =>
                          prev ? { ...prev, type: type.value } : null
                        );
                      }}
                      disabled={saving}
                    >
                      <Typography
                        variant="caption"
                        color={
                          editingNotification?.type === type.value ? type.color : colors.text
                        }
                      >
                        {type.label}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Title */}
              <View style={styles.formSection}>
                <Typography variant="label" style={styles.label}>
                  Title *
                </Typography>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="Enter title"
                  placeholderTextColor={colors.textSecondary}
                  value={editingNotification?.title || ''}
                  onChangeText={(text) =>
                    setEditingNotification((prev) =>
                      prev ? { ...prev, title: text } : null
                    )
                  }
                  maxLength={100}
                  editable={!saving}
                />
              </View>

              {/* Message */}
              <View style={styles.formSection}>
                <Typography variant="label" style={styles.label}>
                  Message *
                </Typography>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="Enter message"
                  placeholderTextColor={colors.textSecondary}
                  value={editingNotification?.message || ''}
                  onChangeText={(text) =>
                    setEditingNotification((prev) =>
                      prev ? { ...prev, message: text } : null
                    )
                  }
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                  editable={!saving}
                />
                <Typography variant="caption" color={colors.textSecondary} style={styles.charCount}>
                  {editingNotification?.message.length || 0}/500
                </Typography>
              </View>

              {/* Duration */}
              <View style={styles.formSection}>
                <Typography variant="label" style={styles.label}>
                  Display Duration (hours)
                </Typography>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="e.g., 24 (empty = permanent)"
                  placeholderTextColor={colors.textSecondary}
                  value={editingNotification?.display_duration_hours?.toString() || ''}
                  onChangeText={(text) =>
                    setEditingNotification((prev) =>
                      prev
                        ? {
                            ...prev,
                            display_duration_hours: text ? parseInt(text) : null,
                          }
                        : null
                    )
                  }
                  keyboardType="number-pad"
                  editable={!saving}
                />
              </View>

              {/* Priority */}
              <View style={styles.formSection}>
                <Typography variant="label" style={styles.label}>
                  Priority
                </Typography>
                <View style={styles.priorityContainer}>
                  {[0, 1, 2, 3].map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.priorityButton,
                        {
                          backgroundColor:
                            editingNotification?.priority === p
                              ? colors.primary
                              : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={() => {
                        const priorityLabel = p === 0 ? 'Low' : p === 1 ? 'Normal' : p === 2 ? 'High' : 'Urgent';
                        Alert.alert('Priority Changed', `Priority set to: ${priorityLabel}`);
                        setEditingNotification((prev) =>
                          prev ? { ...prev, priority: p } : null
                        );
                      }}
                      disabled={saving}
                    >
                      <Typography
                        variant="caption"
                        color={
                          editingNotification?.priority === p ? '#FFFFFF' : colors.text
                        }
                      >
                        {p === 0 ? 'Low' : p === 1 ? 'Normal' : p === 2 ? 'High' : 'Urgent'}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Active Status */}
              <View style={styles.formSection}>
                <View style={styles.checkboxRow}>
                  <TouchableOpacity
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: editingNotification?.is_active
                          ? colors.primary
                          : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      const newStatus = !editingNotification?.is_active;
                      Alert.alert(
                        'Status Changed',
                        `Notification ${newStatus ? 'activated' : 'deactivated'}`
                      );
                      setEditingNotification((prev) =>
                        prev ? { ...prev, is_active: !prev.is_active } : null
                      );
                    }}
                    disabled={saving}
                  >
                    {editingNotification?.is_active && (
                      <View style={styles.checkmark} />
                    )}
                  </TouchableOpacity>
                  <Typography variant="body">Active (visible to users)</Typography>
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.cancelButton,
                  { borderColor: colors.border },
                ]}
                onPress={handleCloseModal}
                disabled={saving}
              >
                <Typography variant="body" color={colors.text}>
                  Cancel
                </Typography>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  styles.saveButton,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Typography variant="body" style={styles.saveButtonText}>
                    Save Changes
                  </Typography>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Notification Modal */}
      <SendNotificationModal
        visible={createModalVisible}
        onClose={() => {
          Alert.alert('Closed', 'Notification creation form closed');
          setCreateModalVisible(false);
        }}
        users={users}
        selectedUsers={[]}
        mode="broadcast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalBody: {
    padding: 20,
  },
  formSection: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    textAlign: 'right',
    marginTop: 4,
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  saveButton: {},
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
