import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Upload } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface IconUploaderProps {
  currentIcon: string | null;
  onUpload: (uri: string) => Promise<{ url?: string; error: any }>;
  onSuccess: (url: string) => void;
}

export function IconUploader({ currentIcon, onUpload, onSuccess }: IconUploaderProps) {
  const { colors } = useTheme();
  const [uploading, setUploading] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        setPreviewUri(result.assets[0].uri);
        await handleUpload(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUpload = async (uri: string) => {
    try {
      setUploading(true);
      const { url, error } = await onUpload(uri);

      if (error) {
        throw error;
      }

      if (url) {
        onSuccess(url);
        Alert.alert(
          'Success', 
          'App icon updated successfully! The icon has been saved locally and will appear throughout the app.\n\nTo update the build icon (home screen), run: npm run sync-icon'
        );
      }
    } catch (error: any) {
      console.error('Error uploading icon:', error);
      Alert.alert('Upload Failed', error.message || 'Failed to upload icon');
      setPreviewUri(null);
    } finally {
      setUploading(false);
    }
  };

  const displayIcon = previewUri || currentIcon;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>App Icon</Text>
      
      <View style={[styles.iconContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {displayIcon ? (
          <Image 
            source={{ uri: displayIcon }} 
            style={styles.icon}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholder}>
            <Upload size={40} color={colors.textSecondary} />
            <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>No icon set</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.primary }, uploading && styles.buttonDisabled]}
        onPress={pickImage}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Upload size={20} color="#fff" style={styles.buttonIcon} />
            <Text style={styles.buttonText}>
              {currentIcon ? 'Change Icon' : 'Upload Icon'}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Recommended: 1024x1024px PNG with transparent background
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  iconContainer: {
    width: 200,
    height: 200,
    borderRadius: 20,
    borderWidth: 2,
    overflow: 'hidden',
    alignSelf: 'center',
    marginBottom: 16,
  },
  icon: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 14,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
