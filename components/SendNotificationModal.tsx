import React, { useState } from 'react';
import {
  View,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { X, Send, Users, User } from 'lucide-react-native';
import { Typography } from './Typography';
import { Card } from './Card';
import { useTheme } from '@/contexts/ThemeContext';
import { useAdminNotifications, NotificationData } from '@/hooks/useAdminNotifications';
import { UserWithAuth } from '@/hooks/useUserManagement';

interface SendNotificationModalProps {
  visible: boolean;
  onClose: () => void;
  users?: UserWithAuth[];
  selectedUsers?: string[];
  mode?: 'broadcast' | 'selected' | 'single';
}

export const SendNotificationModal: React.FC<SendNotificationModalProps> = ({
  visible,
  onClose,
  users = [],
  selectedUsers = [],
  mode = 'broadcast',
}) => {
  const { colors } = useTheme();
  const { loading, sendBroadcastNotification, sendNotificationToUsers, sendNotificationToUser } = useAdminNotifications();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'announcement' | 'alert' | 'info' | 'warning' | 'success'>('announcement');
  const [actionUrl, setActionUrl] = useState('');
  const [displayDuration, setDisplayDuration] = useState('');
  const [priority, setPriority] = useState('0');

  const notificationTypes = [
    { value: 'announcement' as const, label: 'Announcement', color: colors.primary },
    { value: 'info' as const, label: 'Info', color: colors.accent },
    { value: 'success' as const, label: 'Success', color: colors.success },
    { value: 'warning' as const, label: 'Warning', color: colors.warning },
    { value: 'alert' as const, label: 'Alert', color: colors.error },
  ];

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert('Error', 'Please fill in title and message');
      return;
    }

    const notificationData: NotificationData = {
      title: title.trim(),
      message: message.trim(),
      type,
      actionUrl: actionUrl.trim() || undefined,
      displayDurationHours: displayDuration ? parseInt(displayDuration) : undefined,
      priority: parseInt(priority),
    };

    let result;

    if (mode === 'broadcast') {
      result = await sendBroadcastNotification(notificationData);
    } else if (mode === 'selected' && selectedUsers.length > 0) {
      result = await sendNotificationToUsers(selectedUsers, notificationData);
    } else if (mode === 'single' && selectedUsers.length === 1) {
      result = await sendNotificationToUser(selectedUsers[0], notificationData);
    } else {
      Alert.alert('Error', 'No users selected');
      return;
    }

    if (result.success) {
      const successMessage =
        mode === 'broadcast' && 'count' in result
          ? `Notification sent to ${result.count} users`
          : mode === 'selected' && 'count' in result
          ? `Notification sent to ${result.count} users`
          : 'Notification sent successfully';

      Alert.alert('Success', successMessage, [{ text: 'OK', onPress: handleClose }]);
    } else {
      Alert.alert('Error', result.error || 'Failed to send notification');
    }
  };

  const handleClose = () => {
    setTitle('');
    setMessage('');
    setType('announcement');
    setActionUrl('');
    setDisplayDuration('');
    setPriority('0');
    onClose();
  };

  const recipientCount =
    mode === 'broadcast'
      ? users.length || 'all'
      : mode === 'selected'
      ? selectedUsers.length
      : 1;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              {mode === 'broadcast' ? (
                <Users size={24} color={colors.primary} />
              ) : (
                <User size={24} color={colors.primary} />
              )}
              <View style={styles.headerText}>
                <Typography variant="h3">Send Notification</Typography>
                <Typography variant="caption" color={colors.textSecondary}>
                  To {recipientCount} {recipientCount === 1 ? 'user' : 'users'}
                </Typography>
              </View>
            </View>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <X size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.section}>
              <Typography variant="label" style={styles.label}>
                Notification Type
              </Typography>
              <View style={styles.typeContainer}>
                {notificationTypes.map((typeOption) => (
                  <TouchableOpacity
                    key={typeOption.value}
                    style={[
                      styles.typeChip,
                      {
                        backgroundColor:
                          type === typeOption.value
                            ? typeOption.color + '20'
                            : colors.surface,
                        borderColor:
                          type === typeOption.value ? typeOption.color : colors.border,
                      },
                    ]}
                    onPress={() => setType(typeOption.value)}
                    disabled={loading}
                  >
                    <Typography
                      variant="caption"
                      color={type === typeOption.value ? typeOption.color : colors.text}
                      style={styles.typeChipText}
                    >
                      {typeOption.label}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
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
                placeholder="Enter notification title"
                placeholderTextColor={colors.textSecondary}
                value={title}
                onChangeText={setTitle}
                maxLength={100}
                editable={!loading}
              />
            </View>

            <View style={styles.section}>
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
                placeholder="Enter notification message"
                placeholderTextColor={colors.textSecondary}
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                maxLength={500}
                editable={!loading}
              />
              <Typography variant="caption" color={colors.textSecondary} style={styles.charCount}>
                {message.length}/500
              </Typography>
            </View>

            <View style={styles.section}>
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
                placeholder="e.g., 24 (leave empty for permanent)"
                placeholderTextColor={colors.textSecondary}
                value={displayDuration}
                onChangeText={(text) => setDisplayDuration(text.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                editable={!loading}
              />
              <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
                How long to display this notification (empty = permanent)
              </Typography>
            </View>

            <View style={styles.section}>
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
                          priority === p.toString()
                            ? colors.primary
                            : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => setPriority(p.toString())}
                    disabled={loading}
                  >
                    <Typography
                      variant="caption"
                      color={priority === p.toString() ? '#FFFFFF' : colors.text}
                    >
                      {p === 0 ? 'Low' : p === 1 ? 'Normal' : p === 2 ? 'High' : 'Urgent'}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Typography variant="label" style={styles.label}>
                Action URL (Optional)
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
                placeholder="e.g., /transactions or https://example.com"
                placeholderTextColor={colors.textSecondary}
                value={actionUrl}
                onChangeText={setActionUrl}
                autoCapitalize="none"
                editable={!loading}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
              onPress={handleClose}
              disabled={loading}
            >
              <Typography variant="body" color={colors.text}>
                Cancel
              </Typography>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.sendButton, { backgroundColor: colors.primary }]}
              onPress={handleSend}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Send size={18} color="#FFFFFF" />
                  <Typography variant="body" style={styles.sendButtonText}>
                    Send
                  </Typography>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    gap: 4,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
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
  typeChipText: {
    fontSize: 12,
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
  footer: {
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
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    borderWidth: 1,
  },
  sendButton: {},
  sendButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  hint: {
    marginTop: 4,
    fontSize: 12,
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
});
