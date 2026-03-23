import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAvatarUpload } from '@/hooks/useAvatarUpload';
import { Camera, User } from 'lucide-react-native';
import { Avatar } from '@/components/Avatar';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';

export default function OnboardingScreen() {
  const [username, setUsername] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { user, updateProfile, profile } = useAuth();
  const { colors } = useTheme();
  const { pickAndUploadAvatar } = useAvatarUpload();

  // Redirect if profile already completed
  useEffect(() => {
    if (profile?.username) {
      router.replace('/(tabs)');
    }
  }, [profile]);

  const pickImage = async () => {
    await pickAndUploadAvatar({
      onSuccess: async (url) => {
        setAvatarUri(url);
        
        // Automatically save to profile during onboarding
        await updateProfile({
          avatar_url: url,
        });
      },
      onError: (error) => {
        setError(error);
        setTimeout(() => setError(''), 3000);
      },
    });
  };

  const handleComplete = async () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: updateError } = await updateProfile({
        username: username.trim(),
        avatar_url: avatarUri || null,
      });

      if (updateError) {
        setError('Failed to update profile');
        setLoading(false);
        return;
      }

      router.replace('/(tabs)');
    } catch (err) {
      setError('Something went wrong');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <Typography variant="h1" style={styles.title}>
            Complete Your Profile
          </Typography>
          <Typography variant="body" style={styles.subtitle} color={colors.textSecondary}>
            Add a username and profile picture to get started
          </Typography>

          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={pickImage}
            >
              <Avatar uri={avatarUri} size={100} />
              <View
                style={[
                  styles.cameraButton,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Camera size={16} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <Typography variant="caption" color={colors.textSecondary} style={styles.avatarHint}>
              Tap to add photo
            </Typography>
          </View>

          {error ? (
            <Card style={styles.messageCard}>
              <Typography variant="caption" color={colors.error}>
                {error}
              </Typography>
            </Card>
          ) : null}

          <Card style={styles.formCard}>
            <Typography variant="label" style={styles.label}>Username</Typography>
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

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleComplete}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Typography variant="label" style={styles.buttonText}>Complete Profile</Typography>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipButton}
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.7}
            >
              <Typography variant="body" color={colors.textSecondary}>
                Skip for now
              </Typography>
            </TouchableOpacity>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 32,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarContainer: {
    position: 'relative',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarHint: {
    textAlign: 'center',
    marginTop: 8,
  },
  errorContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  messageCard: {
    padding: 12,
    marginBottom: 20,
  },
  formCard: {
    padding: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  label: {
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 20,
  },
  button: {
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  skipButton: {
    alignItems: 'center',
    marginTop: 16,
  },
});
