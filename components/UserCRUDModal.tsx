import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { UserWithAuth } from '@/hooks/useUserManagement';
import { useTheme } from '@/contexts/ThemeContext';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { X, Save, Trash2, Mail, Lock, Shield, UserPlus, Ban, CheckCircle } from 'lucide-react-native';

interface UserCRUDModalProps {
  visible: boolean;
  onClose: () => void;
  user: UserWithAuth | null;
  mode: 'create' | 'edit' | 'view';
  onSave: (userData: any) => Promise<{ error?: any }>;
  onDelete: (userId: string) => Promise<{ error?: any }>;
  onResetPassword: (userId: string, newPassword: string) => Promise<{ error?: any; success?: boolean }>;
  onSuspendUser: (userId: string, suspended: boolean) => Promise<{ error?: any }>;
}

export default function UserCRUDModal({
  visible,
  onClose,
  user,
  mode,
  onSave,
  onDelete,
  onResetPassword,
  onSuspendUser,
}: UserCRUDModalProps) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    is_admin: false,
    suspended: false,
  });
  const [showPasswordFields, setShowPasswordFields] = useState(true); // Always show for admin

  useEffect(() => {
    if (visible && user && mode !== 'create') {
      setFormData({
        email: user.email || '',
        username: user.username || '',
        password: '',
        confirmPassword: '',
        is_admin: user.is_admin || false,
        suspended: !user.email_confirmed_at, // Assume suspended if email not confirmed
      });
    } else if (visible && mode === 'create') {
      setFormData({
        email: '',
        username: '',
        password: '',
        confirmPassword: '',
        is_admin: false,
        suspended: false,
      });
    }
  }, [visible, user, mode]);

  const handleSave = async () => {
    if (!formData.email) {
      Alert.alert('Error', 'Email is required');
      return;
    }

    if (mode === 'create' && !formData.password) {
      Alert.alert('Error', 'Password is required for new users');
      return;
    }

    if (showPasswordFields && formData.password !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    
    try {
      // Build save data with conditional properties
      const baseSaveData = {
        email: formData.email,
        username: formData.username,
        is_admin: formData.is_admin,
        suspended: formData.suspended,
        id: user?.id,
      };

      // Always include password fields for admin management
      let saveData: any = baseSaveData;
      
      if (mode === 'create') {
        // For create mode, password is required
        if (!formData.password) {
          Alert.alert('Error', 'Password is required for new users');
          setLoading(false);
          return;
        }
        saveData = {
          ...baseSaveData,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        };
      } else if (mode === 'edit' && formData.password) {
        // For edit mode, password is optional but included if provided
        saveData = {
          ...baseSaveData,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        };
      }

      const result = await onSave(saveData);
      
      if (result.error) {
        Alert.alert('Error', result.error.message || 'Failed to save user');
      } else {
        Alert.alert('Success', 'User saved successfully');
        onClose();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save user');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (!user?.id) return;

    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.username || user.email}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await onDelete(user.id);
            setLoading(false);
            
            if (result.error) {
              Alert.alert('Error', result.error.message || 'Failed to delete user');
            } else {
              Alert.alert('Success', 'User deleted successfully');
              onClose();
            }
          },
        },
      ]
    );
  };

  const handleResetPassword = () => {
    if (!user?.id) return;

    Alert.alert(
      'Set New Password',
      'Set a new password for this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Set Password',
          onPress: async () => {
            if (!formData.password) {
              Alert.alert('Error', 'Please enter a new password first');
              return;
            }
            
            setLoading(true);
            const result = await onResetPassword(user.id, formData.password);
            setLoading(false);
            
            if (result.error) {
              Alert.alert('Error', result.error.message || 'Failed to set password');
            } else {
              Alert.alert('Success', 'Password set successfully');
              setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
            }
          },
        },
      ]
    );
  };

  const handleToggleSuspend = () => {
    if (!user?.id) return;

    Alert.alert(
      formData.suspended ? 'Unsuspend User' : 'Suspend User',
      formData.suspended 
        ? `Are you sure you want to unsuspend ${user.username || user.email}?`
        : `Are you sure you want to suspend ${user.username || user.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: formData.suspended ? 'Unsuspend' : 'Suspend',
          style: formData.suspended ? 'default' : 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await onSuspendUser(user.id, !formData.suspended);
            setLoading(false);
            
            if (result.error) {
              Alert.alert('Error', result.error.message || 'Failed to update user status');
            } else {
              Alert.alert('Success', `User ${formData.suspended ? 'unsuspended' : 'suspended'} successfully`);
              setFormData(prev => ({ ...prev, suspended: !prev.suspended }));
            }
          },
        },
      ]
    );
  };

  const isReadOnly = mode === 'view';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
          {/* Header */}
          <View style={styles.header}>
            <Typography variant="h2">
              {mode === 'create' ? 'Create User' : mode === 'edit' ? 'Edit User' : 'User Details'}
            </Typography>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* User Info */}
            <Card style={styles.card}>
              <View style={styles.inputGroup}>
                <View style={styles.inputHeader}>
                  <Mail size={20} color={colors.textSecondary} />
                  <Typography variant="label" style={styles.inputLabel}>Email</Typography>
                </View>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  value={formData.email}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
                  placeholder="Enter email"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isReadOnly}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.inputHeader}>
                  <UserPlus size={20} color={colors.textSecondary} />
                  <Typography variant="label" style={styles.inputLabel}>Username</Typography>
                </View>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  value={formData.username}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, username: text }))}
                  placeholder="Enter username"
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="none"
                  editable={!isReadOnly}
                />
              </View>

              {mode === 'create' && (
                <>
                  <View style={styles.inputGroup}>
                    <View style={styles.inputHeader}>
                      <Lock size={20} color={colors.textSecondary} />
                      <Typography variant="label" style={styles.inputLabel}>Password</Typography>
                    </View>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.surface,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={formData.password}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, password: text }))}
                      placeholder="Enter password"
                      placeholderTextColor={colors.textSecondary}
                      secureTextEntry
                      editable={!isReadOnly}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={styles.inputHeader}>
                      <Lock size={20} color={colors.textSecondary} />
                      <Typography variant="label" style={styles.inputLabel}>Confirm Password</Typography>
                    </View>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.surface,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={formData.confirmPassword}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, confirmPassword: text }))}
                      placeholder="Confirm password"
                      placeholderTextColor={colors.textSecondary}
                      secureTextEntry
                      editable={!isReadOnly}
                    />
                  </View>
                </>
              )}

              {mode !== 'create' && (
                <View style={styles.passwordSection}>
                  <View style={styles.inputGroup}>
                    <View style={styles.inputHeader}>
                      <Lock size={20} color={colors.textSecondary} />
                      <Typography variant="label" style={styles.inputLabel}>Password (leave blank to keep current)</Typography>
                    </View>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.surface,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={formData.password}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, password: text }))}
                      placeholder="Enter new password"
                      placeholderTextColor={colors.textSecondary}
                      secureTextEntry
                      editable={!isReadOnly}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={styles.inputHeader}>
                      <Lock size={20} color={colors.textSecondary} />
                      <Typography variant="label" style={styles.inputLabel}>Confirm New Password</Typography>
                    </View>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.surface,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={formData.confirmPassword}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, confirmPassword: text }))}
                      placeholder="Confirm new password"
                      placeholderTextColor={colors.textSecondary}
                      secureTextEntry
                      editable={!isReadOnly}
                    />
                  </View>
                </View>
              )}
            </Card>

            {/* Permissions */}
            <Card style={styles.card}>
              <View style={styles.switchGroup}>
                <View style={styles.switchHeader}>
                  <Shield size={20} color={colors.textSecondary} />
                  <View>
                    <Typography variant="label">Admin Privileges</Typography>
                    <Typography variant="caption" color={colors.textSecondary}>
                      User can access admin dashboard and manage other users
                    </Typography>
                  </View>
                </View>
                <Switch
                  value={formData.is_admin}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, is_admin: value }))}
                  disabled={isReadOnly}
                  trackColor={{ false: colors.border, true: colors.primary + '40' }}
                  thumbColor={formData.is_admin ? colors.primary : colors.textSecondary}
                />
              </View>

              {mode !== 'create' && (
                <View style={styles.switchGroup}>
                  <View style={styles.switchHeader}>
                    {formData.suspended ? (
                      <Ban size={20} color={colors.error} />
                    ) : (
                      <CheckCircle size={20} color={colors.success} />
                    )}
                    <View>
                      <Typography variant="label">Account Status</Typography>
                      <Typography variant="caption" color={colors.textSecondary}>
                        {formData.suspended ? 'Suspended - User cannot login' : 'Active - User can login'}
                      </Typography>
                    </View>
                  </View>
                  <Switch
                    value={formData.suspended}
                    onValueChange={handleToggleSuspend}
                    disabled={isReadOnly}
                    trackColor={{ false: colors.success + '40', true: colors.error + '40' }}
                    thumbColor={formData.suspended ? colors.error : colors.success}
                  />
                </View>
              )}
            </Card>

            {/* User Stats (for existing users) */}
            {user && mode !== 'create' && (
              <Card style={styles.card}>
                <Typography variant="h3" style={styles.cardTitle}>User Information</Typography>
                <View style={styles.statRow}>
                  <Typography variant="caption" color={colors.textSecondary}>User ID</Typography>
                  <Typography variant="caption" style={styles.statValue}>{user.id}</Typography>
                </View>
                <View style={styles.statRow}>
                  <Typography variant="caption" color={colors.textSecondary}>Created</Typography>
                  <Typography variant="caption" style={styles.statValue}>
                    {new Date(user.created_at_auth).toLocaleDateString()}
                  </Typography>
                </View>
                <View style={styles.statRow}>
                  <Typography variant="caption" color={colors.textSecondary}>Last Sign In</Typography>
                  <Typography variant="caption" style={styles.statValue}>
                    {user.last_sign_in_at 
                      ? new Date(user.last_sign_in_at).toLocaleDateString()
                      : 'Never'
                    }
                  </Typography>
                </View>
              </Card>
            )}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            {mode !== 'view' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.saveButton, { backgroundColor: colors.primary }]}
                onPress={handleSave}
                disabled={loading}
              >
                <Save size={20} color="#fff" />
                <Typography variant="label" style={styles.actionButtonText}>
                  {loading ? 'Saving...' : mode === 'create' ? 'Create User' : 'Save Changes'}
                </Typography>
              </TouchableOpacity>
            )}

            {mode !== 'create' && mode !== 'view' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.passwordButton, { backgroundColor: colors.surface }]}
                onPress={handleResetPassword}
                disabled={loading}
              >
                <Lock size={20} color={colors.text} />
                <Typography variant="label" color={colors.text} style={styles.actionButtonText}>
                  {showPasswordFields ? 'Set Password' : 'Reset Password'}
                </Typography>
              </TouchableOpacity>
            )}

            {mode !== 'create' && mode !== 'view' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton, { backgroundColor: colors.error }]}
                onPress={handleDelete}
                disabled={loading}
              >
                <Trash2 size={20} color="#fff" />
                <Typography variant="label" style={styles.actionButtonText}>Delete User</Typography>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    borderRadius: 16,
    padding: 20,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  closeButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  card: {
    marginBottom: 16,
    padding: 16,
  },
  cardTitle: {
    marginBottom: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  passwordSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  switchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statValue: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  actions: {
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  passwordButton: {
    backgroundColor: '#F5F5F5',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
