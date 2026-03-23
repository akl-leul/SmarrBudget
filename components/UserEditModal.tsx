import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { UserWithAuth } from '@/hooks/useUserManagement';
import { Avatar } from '@/components/Avatar';
import { X, Save, Upload } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

interface UserEditModalProps {
  visible: boolean;
  user: UserWithAuth | null;
  onClose: () => void;
  onSave: (userId: string, updates: any) => Promise<{ error: any }>;
  currentUserId: string;
}

export function UserEditModal({
  visible,
  user,
  onClose,
  onSave,
  currentUserId,
}: UserEditModalProps) {
  const { colors } = useTheme();
  const [username, setUsername] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setIsAdmin(user.is_admin);
      setAvatarUrl(user.avatar_url);
    }
  }, [user]);

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await handleUploadAvatar(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUploadAvatar = async (uri: string) => {
    if (!user) return;

    try {
      setUploadingImage(true);

      // Convert URI to blob
      const response = await fetch(uri);
      const blob = await response.blob();
      
      // Generate unique filename
      const filename = `avatar-${user.id}-${Date.now()}.png`;
      const filePath = `avatars/${filename}`;

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('app-assets')
        .upload(filePath, blob, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('app-assets')
        .getPublicUrl(filePath);

      setAvatarUrl(urlData.publicUrl);
      Alert.alert('Success', 'Avatar uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      Alert.alert('Upload Failed', error.message || 'Failed to upload avatar');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    if (!username.trim()) {
      Alert.alert('Validation Error', 'Username is required');
      return;
    }

    try {
      setLoading(true);

      const updates: any = {
        username: username.trim(),
        avatar_url: avatarUrl,
      };

      // Only allow changing admin status if not editing own account
      if (user.id !== currentUserId) {
        updates.is_admin = isAdmin;
      }

      const { error } = await onSave(user.id, updates);

      if (error) {
        throw error;
      }

      Alert.alert('Success', 'User updated successfully!');
      onClose();
    } catch (error: any) {
      console.error('Error saving user:', error);
      Alert.alert('Save Failed', error.message || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  if (!user) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>Edit User</Text>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Avatar Section */}
            <View style={styles.avatarSection}>
              <Avatar uri={avatarUrl} size={100} />
              <TouchableOpacity
                style={[styles.uploadButton, { backgroundColor: colors.primary }]}
                onPress={handlePickImage}
                disabled={uploadingImage || loading}
              >
                {uploadingImage ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Upload size={16} color="#fff" />
                    <Text style={styles.uploadButtonText}>Change Avatar</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* User Email (Read-only) */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>Email</Text>
              <View style={[styles.readOnlyInput, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.readOnlyText, { color: colors.textSecondary }]}>
                  {user.email}
                </Text>
              </View>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Email cannot be changed
              </Text>
            </View>

            {/* Username */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>Username *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter username"
                placeholderTextColor={colors.textSecondary}
                editable={!loading}
              />
            </View>

            {/* Admin Status */}
            {user.id !== currentUserId && (
              <View style={styles.field}>
                <View style={styles.switchRow}>
                  <View style={styles.switchLabel}>
                    <Text style={[styles.label, { color: colors.text }]}>Admin Privileges</Text>
                    <Text style={[styles.hint, { color: colors.textSecondary }]}>
                      Grant administrative access to this user
                    </Text>
                  </View>
                  <Switch
                    value={isAdmin}
                    onValueChange={setIsAdmin}
                    disabled={loading}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#fff"
                  />
                </View>
              </View>
            )}

            {/* User Info */}
            <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                User ID: {user.id}
              </Text>
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                Created: {new Date(user.created_at).toLocaleDateString()}
              </Text>
              {user.last_sign_in_at && (
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Last sign in: {new Date(user.last_sign_in_at).toLocaleDateString()}
                </Text>
              )}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
              onPress={handleClose}
              disabled={loading}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton, { backgroundColor: colors.primary }]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Save size={16} color="#fff" />
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  content: {
    padding: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  readOnlyInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  readOnlyText: {
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    flex: 1,
    marginRight: 16,
  },
  infoBox: {
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 13,
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    gap: 12,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {},
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
