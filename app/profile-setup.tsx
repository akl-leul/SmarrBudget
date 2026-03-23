import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { User, Camera, ArrowRight } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';

export default function ProfileSetupScreen() {
  const [username, setUsername] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const userId = (params.userId as string) || user?.id;

  // If no userId, redirect to signup
  React.useEffect(() => {
    if (!userId && !user) {
      router.replace('/signup');
    }
  }, [userId, user]);

  const validateUsername = (text: string) => {
    if (!text) {
      setError('Username is required');
      return false;
    }
    if (text.length < 3) {
      setError('Username must be at least 3 characters');
      return false;
    }
    if (text.length > 20) {
      setError('Username must be less than 20 characters');
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(text)) {
      setError('Username can only contain letters, numbers, and underscores');
      return false;
    }
    setError('');
    return true;
  };

  const pickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to select a profile picture.');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadAvatar = async (uri: string): Promise<string | null> => {
    try {
      console.log('Starting upload for:', uri);
      
      // Generate unique filename with proper extension
      const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = fileName;
      
      // Determine content type
      const contentTypeMap: { [key: string]: string } = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
      };
      const contentType = contentTypeMap[fileExt] || 'image/jpeg';

      // Read file as base64 using expo-file-system (React Native compatible)
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64',
      });

      // Convert base64 to binary
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Upload to Supabase Storage - using 'avatar' bucket
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatar')
        .upload(filePath, bytes, {
          contentType,
          upsert: true,
          cacheControl: '3600',
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }

      // Get public URL from 'avatar' bucket
      const { data } = supabase.storage
        .from('avatar')
        .getPublicUrl(filePath);

      console.log('✅ Avatar uploaded successfully:', data.publicUrl);
      return data.publicUrl;
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      Alert.alert('Upload Failed', error.message || 'Could not upload image. Please try again.');
      // Return URI anyway so profile setup can continue
      return uri;
    }
  };

  const handleContinue = async () => {
    if (!validateUsername(username)) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      let avatarUrl = null;

      // Upload avatar if selected
      if (avatarUri) {
        avatarUrl = await uploadAvatar(avatarUri);
        if (!avatarUrl) {
          Alert.alert('Warning', 'Failed to upload profile picture. Continuing without it.');
        }
      }

      // Check if username is already taken
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .neq('id', userId)
        .single();

      if (existingUser) {
        setError('Username is already taken');
        setLoading(false);
        return;
      }

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          username: username,
          avatar_url: avatarUrl,
          onboarding_completed: true,
        })
        .eq('id', userId);

      if (updateError) throw updateError;

      Alert.alert('Success', 'Profile setup complete!', [
        {
          text: 'OK',
          onPress: () => router.replace('/(tabs)'),
        },
      ]);
    } catch (error: any) {
      console.error('Error setting up profile:', error);
      setError(error.message || 'Failed to setup profile');
      setLoading(false);
    }
  };

  const handleSkip = () => {
    Alert.alert(
      'Skip Profile Setup?',
      'You can always add a profile picture and update your username later in settings.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Skip',
          onPress: async () => {
            if (!username) {
              setError('Username is required. You can skip the profile picture only.');
              return;
            }
            await handleContinue();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Typography variant="h1" style={styles.title}>
              Complete Your Profile
            </Typography>
            <Typography
              variant="body"
              style={styles.subtitle}
              color={colors.textSecondary}
            >
              Let's personalize your account
            </Typography>
          </View>

          {error ? (
            <Card style={styles.errorCard}>
              <Typography variant="caption" color={colors.error}>
                {error}
              </Typography>
            </Card>
          ) : null}

          <Card style={styles.formCard}>
            {/* Avatar Selection */}
            <View style={styles.avatarSection}>
              <TouchableOpacity
                style={[
                  styles.avatarContainer,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={pickImage}
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <User size={48} color={colors.textSecondary} />
                  </View>
                )}
                <View
                  style={[
                    styles.cameraButton,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Camera size={20} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
              <Typography variant="caption" color={colors.textSecondary} style={styles.avatarHint}>
                Tap to add profile picture (optional)
              </Typography>
            </View>

            {/* Username Input */}
            <View style={styles.inputSection}>
              <Typography variant="label" style={styles.label}>
                Username *
              </Typography>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: error ? colors.error : colors.border,
                  },
                ]}
                placeholder="Choose a username"
                placeholderTextColor={colors.textSecondary}
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  validateUsername(text);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
              />
              <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
                3-20 characters, letters, numbers, and underscores only
              </Typography>
            </View>

            {/* Continue Button */}
            <TouchableOpacity
              style={[
                styles.button,
                styles.continueButton,
                { backgroundColor: colors.primary },
              ]}
              onPress={handleContinue}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Typography variant="label" style={styles.buttonText}>
                    Continue
                  </Typography>
                  <ArrowRight size={20} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>

            {/* Skip Button */}
            {avatarUri && (
              <TouchableOpacity
                style={[styles.button, styles.skipButton, { borderColor: colors.border }]}
                onPress={handleSkip}
                disabled={loading}
              >
                <Typography variant="body" color={colors.textSecondary}>
                  Skip Photo for Now
                </Typography>
              </TouchableOpacity>
            )}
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
  },
  content: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  errorCard: {
    marginBottom: 16,
    padding: 12,
  },
  formCard: {
    padding: 24,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatar: {
    width: 114,
    height: 114,
    borderRadius: 57,
  },
  avatarPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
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
  avatarHint: {
    marginTop: 12,
    textAlign: 'center',
  },
  inputSection: {
    marginBottom: 24,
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
  hint: {
    marginTop: 6,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  continueButton: {
    marginBottom: 12,
  },
  skipButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
