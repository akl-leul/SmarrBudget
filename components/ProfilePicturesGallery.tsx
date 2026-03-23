import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Camera, Trash2, Star } from 'lucide-react-native';
import { Avatar } from '@/components/Avatar';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { useTheme } from '@/contexts/ThemeContext';
import { useProfilePictures } from '@/hooks/useProfilePictures';

export const ProfilePicturesGallery = () => {
  const { colors } = useTheme();
  const {
    pictures,
    loading,
    uploading,
    pickAndUploadPicture,
    setPrimaryPicture,
    deletePicture,
  } = useProfilePictures();
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleAddPicture = async () => {
    await pickAndUploadPicture(
      (url) => {
        setSuccess('Picture uploaded successfully');
        setTimeout(() => setSuccess(''), 3000);
      },
      (error) => {
        setError(error);
        setTimeout(() => setError(''), 3000);
      }
    );
  };

  const handleSetPrimary = async (pictureId: string) => {
    const success = await setPrimaryPicture(pictureId);
    if (success) {
      setSuccess('Primary picture updated');
      setTimeout(() => setSuccess(''), 2000);
    } else {
      setError('Failed to update primary picture');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleDeletePicture = (pictureId: string, imageUrl: string) => {
    Alert.alert(
      'Delete Picture',
      'Are you sure you want to delete this picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deletePicture(pictureId, imageUrl);
            if (success) {
              setSuccess('Picture deleted successfully');
              setTimeout(() => setSuccess(''), 2000);
            } else {
              setError('Failed to delete picture');
              setTimeout(() => setError(''), 3000);
            }
          },
        },
      ]
    );
  };

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h3">Profile Pictures</Typography>
        <Typography variant="caption" color={colors.textSecondary}>
          {pictures.length}/5 pictures
        </Typography>
      </View>

      {success ? (
        <View style={[styles.messageBox, { backgroundColor: colors.success + '20' }]}>
          <Typography variant="caption" color={colors.success}>
            {success}
          </Typography>
        </View>
      ) : null}

      {error ? (
        <View style={[styles.messageBox, { backgroundColor: colors.error + '20' }]}>
          <Typography variant="caption" color={colors.error}>
            {error}
          </Typography>
        </View>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.gallery}
      >
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            {pictures.map((picture) => (
              <View key={picture.id} style={styles.pictureItem}>
                <Avatar uri={picture.image_url} size={100} />
                {picture.is_primary && (
                  <View
                    style={[
                      styles.primaryBadge,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                )}
                <View style={styles.pictureActions}>
                  {!picture.is_primary && (
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: colors.surface },
                      ]}
                      onPress={() => handleSetPrimary(picture.id)}
                    >
                      <Star size={16} color={colors.text} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      { backgroundColor: colors.surface },
                    ]}
                    onPress={() => handleDeletePicture(picture.id, picture.image_url)}
                  >
                    <Trash2 size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {pictures.length < 5 && (
              <TouchableOpacity
                style={[
                  styles.addButton,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={handleAddPicture}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Camera size={32} color={colors.textSecondary} />
                    <Typography
                      variant="caption"
                      color={colors.textSecondary}
                      style={styles.addButtonText}
                    >
                      Add Photo
                    </Typography>
                  </>
                )}
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>

      <Typography
        variant="caption"
        color={colors.textSecondary}
        style={styles.hint}
      >
        Tap the star icon to set a picture as primary. Primary picture shows on
        your profile.
      </Typography>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  messageBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  gallery: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 8,
  },
  pictureItem: {
    position: 'relative',
  },
  primaryBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pictureActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    marginTop: 4,
  },
  hint: {
    marginTop: 12,
    textAlign: 'center',
  },
});
