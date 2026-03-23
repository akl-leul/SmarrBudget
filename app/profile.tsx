import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAvatarUpload } from '@/hooks/useAvatarUpload';
import { ArrowLeft, Camera, Trash2, Link, Image as ImageIcon } from 'lucide-react-native';
import { Avatar } from '@/components/Avatar';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { ProfilePicturesGallery } from '@/components/ProfilePicturesGallery';
import { VerifiedBadge } from '@/components/VerifiedBadge';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, profile, updateProfile } = useAuth();
  const { pickAndUploadAvatar, removeAvatar } = useAvatarUpload();
  const router = useRouter();
  const [username, setUsername] = useState(profile?.username || '');
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_url || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [avatarSource, setAvatarSource] = useState<'upload' | 'url'>('upload');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Initialize avatar source based on existing avatar
  React.useEffect(() => {
    if (profile?.avatar_url) {
      // If it's a Supabase URL, treat as upload; otherwise as URL
      if (profile.avatar_url.includes('supabase')) {
        setAvatarSource('upload');
      } else {
        setAvatarSource('url');
        setAvatarUrl(profile.avatar_url);
      }
    }
  }, [profile?.avatar_url]);

  const pickImage = async () => {
    const url = await pickAndUploadAvatar({
      onSuccess: async (url) => {
        setAvatarUri(url);
        setAvatarSource('upload');
        
        // Automatically save to profile
        const { error: updateError } = await updateProfile({
          avatar_url: url,
        });
        
        if (updateError) {
          setError('Photo uploaded but failed to save to profile');
          setTimeout(() => setError(''), 3000);
        } else {
          setSuccess('Profile picture updated successfully!');
          setTimeout(() => setSuccess(''), 3000);
        }
      },
      onError: (error) => {
        setError(error);
        setTimeout(() => setError(''), 3000);
      },
    });
  };

  const validateImageUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleUrlChange = (url: string) => {
    setAvatarUrl(url);
    if (validateImageUrl(url)) {
      setAvatarUri(url);
      setAvatarSource('url');
    }
  };

  const removePhoto = async () => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove your profile photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const success = await removeAvatar({
              onSuccess: () => {
                setAvatarUri('');
                setAvatarUrl('');
                setAvatarSource('upload');
                setSuccess('Photo removed successfully');
                setTimeout(() => setSuccess(''), 3000);
              },
              onError: (error) => {
                setError(error);
                setTimeout(() => setError(''), 3000);
              },
            });

            if (success) {
              await updateProfile({ avatar_url: null });
            }
          },
        },
      ]
    );
  };

  const handleUpdate = async () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    if (avatarSource === 'url' && avatarUrl && !validateImageUrl(avatarUrl)) {
      setError('Please enter a valid image URL');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const finalAvatarUrl = avatarSource === 'url' ? avatarUrl : avatarUri;
      
      const { error: updateError } = await updateProfile({
        username: username.trim(),
        avatar_url: finalAvatarUrl || null,
      });

      if (updateError) {
        setError('Failed to update profile');
        setLoading(false);
        return;
      }

      setSuccess('Profile updated successfully');
      setLoading(false);
    } catch (err) {
      setError('Something went wrong');
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Typography variant="h2">
          Profile
        </Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <ProfilePicturesGallery />
        
        <Card style={styles.avatarCard}>
          <View style={styles.avatarSection}>
            <View style={[styles.avatarSourceToggle, { backgroundColor: colors.surface }]}>
              <TouchableOpacity
                style={[
                  styles.sourceButton,
                  avatarSource === 'upload' && styles.sourceButtonActive,
                  { backgroundColor: avatarSource === 'upload' ? colors.primary : colors.surface }
                ]}
                onPress={() => setAvatarSource('upload')}
              >
                <Camera size={16} color={avatarSource === 'upload' ? '#FFFFFF' : colors.text} />
                <Typography 
                  variant="caption" 
                  color={avatarSource === 'upload' ? '#FFFFFF' : colors.text}
                  style={styles.sourceButtonText}
                >
                  Upload
                </Typography>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sourceButton,
                  avatarSource === 'url' && styles.sourceButtonActive,
                  { backgroundColor: avatarSource === 'url' ? colors.primary : colors.surface }
                ]}
                onPress={() => setAvatarSource('url')}
              >
                <Link size={16} color={avatarSource === 'url' ? '#FFFFFF' : colors.text} />
                <Typography 
                  variant="caption" 
                  color={avatarSource === 'url' ? '#FFFFFF' : colors.text}
                  style={styles.sourceButtonText}
                >
                  URL
                </Typography>
              </TouchableOpacity>
            </View>

            {avatarSource === 'upload' ? (
              <TouchableOpacity
                style={styles.avatarContainer}
                onPress={pickImage}
              >
                <Avatar uri={avatarUri} size={120} />
                <View
                  style={[
                    styles.cameraButton,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Camera size={16} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.urlInputSection}>
                <TextInput
                  style={[
                    styles.urlInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="Enter image URL (https://...)"
                  placeholderTextColor={colors.textSecondary}
                  value={avatarUrl}
                  onChangeText={handleUrlChange}
                  autoCapitalize="none"
                  keyboardType="url"
                />
                {avatarUri && validateImageUrl(avatarUrl) && (
                  <View style={styles.urlPreview}>
                    <Avatar uri={avatarUri} size={80} />
                    <Typography variant="caption" color={colors.textSecondary}>
                      Preview
                    </Typography>
                  </View>
                )}
              </View>
            )}

            <Typography variant="caption" color={colors.textSecondary}>
              {avatarSource === 'upload' ? 'Tap to change photo' : 'Enter a valid image URL'}
            </Typography>
            
            {avatarUri ? (
              <TouchableOpacity
                style={[styles.removeButton, { borderColor: colors.error }]}
                onPress={removePhoto}
              >
                <Trash2 size={16} color={colors.error} />
                <Typography variant="caption" color={colors.error}>
                  Remove Photo
                </Typography>
              </TouchableOpacity>
            ) : null}
          </View>
        </Card>

        {error ? (
          <Card style={styles.messageCard}>
            <Typography variant="caption" color={colors.error}>
              {error}
            </Typography>
          </Card>
        ) : null}

        {success ? (
          <Card style={styles.messageCard}>
            <Typography variant="caption" color={colors.success}>
              {success}
            </Typography>
          </Card>
        ) : null}

        <Card style={styles.formCard}>
          <Typography variant="label" style={styles.label}>
            Username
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
            placeholder="Enter your username"
            placeholderTextColor={colors.textSecondary}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />

          <Typography variant="label" style={styles.label}>
            Email
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                color: colors.textSecondary,
                borderColor: colors.border,
              },
            ]}
            value={user?.email}
            editable={false}
          />

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleUpdate}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Typography variant="label" style={styles.buttonText}>
                Update Profile
              </Typography>
            )}
          </TouchableOpacity>
        </Card>
      </ScrollView>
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
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  avatarCard: {
    padding: 20,
    marginBottom: 16,
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatarSourceToggle: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 12,
    padding: 4,
  },
  sourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  sourceButtonActive: {
    elevation: 3,
  },
  sourceButtonText: {
    fontSize: 12,
  },
  avatarContainer: {
    position: 'relative',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  urlInputSection: {
    width: '100%',
    alignItems: 'center',
  },
  urlInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
    width: '100%',
  },
  urlPreview: {
    alignItems: 'center',
    marginTop: 8,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  messageCard: {
    padding: 12,
    marginBottom: 16,
  },
  formCard: {
    padding: 20,
  },
  label: {
    marginBottom: 8,
  },
  emailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
});
