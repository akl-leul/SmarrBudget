import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { ProfilePicture } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';

export const useProfilePictures = () => {
  const { user, updateProfile } = useAuth();
  const [pictures, setPictures] = useState<ProfilePicture[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      loadPictures();
    }
  }, [user]);

  const loadPictures = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profile_pictures')
        .select('*')
        .eq('user_id', user.id)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setPictures(data || []);
    } catch (error) {
      console.error('Error loading profile pictures:', error);
    } finally {
      setLoading(false);
    }
  };

  const pickAndUploadPicture = async (
    onSuccess?: (url: string) => void,
    onError?: (error: string) => void
  ) => {
    try {
      // Request permission first
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        onError?.('Permission to access media library is required. Please enable it in your device settings.');
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) {
        return null;
      }

      const uri = result.assets[0].uri;
      setUploading(true);

      // Fetch the image as ArrayBuffer (works in React Native)
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();

      const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpeg';
      const fileName = `${user!.id}-${Date.now()}.${fileExt}`;
      const filePath = `${user!.id}/${fileName}`;

      // Upload ArrayBuffer to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, {
          contentType: `image/${fileExt}`,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const imageUrl = urlData.publicUrl;

      const isFirstPicture = pictures.length === 0;

      // Save to profile_pictures table
      const { error: dbError } = await supabase
        .from('profile_pictures')
        .insert({
          user_id: user!.id,
          image_url: imageUrl,
          is_primary: isFirstPicture, // First picture is primary
          display_order: pictures.length,
        });

      if (dbError) throw dbError;

      // If this is the first picture, also set it as the user's main avatar
      if (isFirstPicture) {
        await updateProfile({
          avatar_url: imageUrl,
        });
      }

      await loadPictures();
      onSuccess?.(imageUrl);
      setUploading(false);
      return imageUrl;
    } catch (error: any) {
      console.error('Error uploading picture:', error);
      onError?.(error.message || 'Failed to upload picture');
      setUploading(false);
      return null;
    }
  };

  const setPrimaryPicture = async (pictureId: string) => {
    try {
      // Get the picture details first
      const picture = pictures.find(p => p.id === pictureId);
      if (!picture) {
        throw new Error('Picture not found');
      }

      // First, unset all other pictures as non-primary for this user
      const { error: unsetError } = await supabase
        .from('profile_pictures')
        .update({ is_primary: false })
        .eq('user_id', user!.id);

      if (unsetError) throw unsetError;

      // Now set this picture as primary
      const { error: setPrimaryError } = await supabase
        .from('profile_pictures')
        .update({ is_primary: true })
        .eq('id', pictureId);

      if (setPrimaryError) throw setPrimaryError;

      // Update the user's main avatar_url in profiles table
      await updateProfile({
        avatar_url: picture.image_url,
      });

      await loadPictures();
      return true;
    } catch (error) {
      console.error('Error setting primary picture:', error);
      return false;
    }
  };

  const deletePicture = async (pictureId: string, imageUrl: string) => {
    try {
      // Extract file path from URL
      const url = new URL(imageUrl);
      const pathParts = url.pathname.split('/');
      const filePath = pathParts.slice(pathParts.indexOf('avatars') + 1).join('/');

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('avatars')
        .remove([filePath]);

      if (storageError) {
        console.warn('Storage deletion warning:', storageError);
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('profile_pictures')
        .delete()
        .eq('id', pictureId);

      if (dbError) throw dbError;

      await loadPictures();
      return true;
    } catch (error) {
      console.error('Error deleting picture:', error);
      return false;
    }
  };

  const reorderPictures = async (newOrder: ProfilePicture[]) => {
    try {
      const updates = newOrder.map((pic, index) => ({
        id: pic.id,
        display_order: index,
      }));

      for (const update of updates) {
        await supabase
          .from('profile_pictures')
          .update({ display_order: update.display_order })
          .eq('id', update.id);
      }

      await loadPictures();
      return true;
    } catch (error) {
      console.error('Error reordering pictures:', error);
      return false;
    }
  };

  return {
    pictures,
    loading,
    uploading,
    loadPictures,
    pickAndUploadPicture,
    setPrimaryPicture,
    deletePicture,
    reorderPictures,
  };
};
