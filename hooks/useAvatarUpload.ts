import { useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import * as ImagePicker from 'expo-image-picker';

interface UploadAvatarOptions {
  onSuccess?: (url: string) => void | Promise<void>;
  onError?: (error: string) => void;
}

export function useAvatarUpload() {
  const { user } = useAuth();

  const uploadAvatar = useCallback(async (
    imageUri: string,
    options: UploadAvatarOptions = {}
  ): Promise<string | null> => {
    if (!user) {
      options.onError?.('User not authenticated');
      return null;
    }

    if (!imageUri) {
      options.onError?.('No image selected');
      return null;
    }

    try {
      // Validate and extract file extension
      const uriParts = imageUri.split('.');
      const ext = uriParts[uriParts.length - 1]?.toLowerCase();
      
      if (!ext || !['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
        options.onError?.('Invalid image format. Please select JPG, PNG, GIF, or WebP.');
        return null;
      }

      const fileName = `${user.id}.${ext}`;
      
      console.log('Uploading avatar:', { fileName, imageUri });
      
      // Fetch image as ArrayBuffer (works in React Native)
      const response = await fetch(imageUri);
      const arrayBuffer = await response.arrayBuffer();
      
      console.log('ArrayBuffer created:', { size: arrayBuffer.byteLength });
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, arrayBuffer, {
          upsert: true,
          contentType: `image/${ext}`,
        });

      console.log('Upload result:', { uploadData, uploadError });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        options.onError?.(`Upload failed: ${uploadError.message}`);
        return null;
      }

      if (!uploadData) {
        options.onError?.('Upload failed - no data returned');
        return null;
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);
      
      const publicUrl = data.publicUrl;
      console.log('Public URL:', publicUrl);
      
      // Call onSuccess and await if it's a promise
      const successResult = options.onSuccess?.(publicUrl);
      if (successResult instanceof Promise) {
        await successResult;
      }
      
      return publicUrl;
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      options.onError?.(error.message || 'Upload failed');
      return null;
    }
  }, [user]);

  const removeAvatar = useCallback(async (
    options: UploadAvatarOptions = {}
  ): Promise<boolean> => {
    if (!user) {
      options.onError?.('User not authenticated');
      return false;
    }

    try {
      // Remove all possible avatar files for this user (jpg, jpeg, png, gif, webp)
      const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
      const filesToRemove = extensions.map(ext => `${user.id}.${ext}`);
      
      const { error: deleteError } = await supabase.storage
        .from('avatars')
        .remove(filesToRemove);

      if (deleteError && deleteError.message !== 'Object not found') {
        console.error('Error removing avatar:', deleteError);
        options.onError?.('Failed to remove avatar');
        return false;
      }

      options.onSuccess?.('');
      return true;
    } catch (error: any) {
      console.error('Avatar removal error:', error);
      options.onError?.(error.message || 'Failed to remove avatar');
      return false;
    }
  }, [user]);

  const pickAndUploadAvatar = useCallback(async (
    options: UploadAvatarOptions = {}
  ): Promise<string | null> => {
    // Request permissions first
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      options.onError?.('Permission to access camera roll is required');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    if (!asset.uri) {
      options.onError?.('Failed to get image URI');
      return null;
    }

    return await uploadAvatar(asset.uri, options);
  }, [uploadAvatar]);

  return {
    uploadAvatar,
    removeAvatar,
    pickAndUploadAvatar,
  };
}
