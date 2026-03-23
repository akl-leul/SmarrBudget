import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { AppSettings } from '@/types/database';
import { Paths, File as FSFile } from 'expo-file-system';

// Simple unique ID generator for React Native (no crypto dependency)
const generateUniqueId = () => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
};

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('app_settings')
        .select('*')
        .order('key');

      if (fetchError) throw fetchError;
      setSettings(data || []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching app settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const getSetting = (key: string): string | null => {
    const setting = settings.find(s => s.key === key);
    return setting?.value || null;
  };

  const updateSetting = async (key: string, value: string): Promise<{ error: any }> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        return { error: new Error('User not authenticated') };
      }

      // Check if setting exists
      const existing = settings.find(s => s.key === key);

      if (existing) {
        // Update existing setting
        const { error: updateError } = await supabase
          .from('app_settings')
          .update({ 
            value, 
            updated_by: userData.user.id 
          })
          .eq('key', key);

        if (updateError) throw updateError;
      } else {
        // Insert new setting
        const { error: insertError } = await supabase
          .from('app_settings')
          .insert({ 
            key, 
            value, 
            updated_by: userData.user.id 
          });

        if (insertError) throw insertError;
      }

      await fetchSettings();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const uploadIcon = async (uri: string): Promise<{ url?: string; error: any }> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        return { error: new Error('User not authenticated') };
      }

      // Validate and extract file extension
      const uriParts = uri.split('.');
      const ext = uriParts[uriParts.length - 1]?.toLowerCase();
      
      if (!ext || !['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
        return { error: new Error('Invalid image format. Please select JPG, PNG, GIF, or WebP.') };
      }

      // Generate unique filename for app icon (different from personal avatars)
      const appIconId = generateUniqueId();
      const filename = `app-icon-${appIconId}.${ext}`;
      
      console.log('Uploading app icon:', { filename, uri });
      
      // Fetch image as ArrayBuffer (works in React Native)
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      
      console.log('ArrayBuffer created:', { size: arrayBuffer.byteLength });
      
      // Upload to Supabase storage using ArrayBuffer
      // Using 'app-icons' bucket for app icons (separate from user avatars)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('app-icons')
        .upload(filename, arrayBuffer, {
          upsert: true,
          contentType: `image/${ext}`,
        });

      console.log('Upload result:', { uploadData, uploadError });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }

      if (!uploadData) {
        throw new Error('Upload failed - no data returned');
      }

      // Get public URL from app-icons bucket
      const { data: urlData } = supabase.storage
        .from('app-icons')
        .getPublicUrl(filename);
      
      const publicUrl = urlData.publicUrl;
      console.log('Public URL:', publicUrl);

      // Save icon to local file system for persistence
      await saveIconLocally(publicUrl, ext);

      return { url: publicUrl, error: null };
    } catch (err: any) {
      console.error('App icon upload error:', err);
      return { error: err };
    }
  };

  const saveIconLocally = async (iconUrl: string, ext: string): Promise<void> => {
    try {
      // Create a File instance for the app icon in the document directory
      const iconFile = new FSFile(Paths.document, `app-icon.${ext}`);
      
      console.log('Downloading icon to local storage:', iconFile.uri);
      
      // Download the icon from URL to local file system
      const response = await fetch(iconUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch icon: ${response.status}`);
      }
      
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      
      // Write the file to the filesystem
      await iconFile.write(new Uint8Array(arrayBuffer));
      
      console.log('Icon saved locally:', iconFile.uri);
      
      // Store the local path in AsyncStorage for easy access
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('local_app_icon_path', iconFile.uri);
      await AsyncStorage.setItem('local_app_icon_ext', ext);
      
      console.log('Local icon path stored in AsyncStorage');
    } catch (err: any) {
      console.error('Error saving icon locally:', err);
      // Don't throw - local save is optional, upload succeeded
    }
  };

  useEffect(() => {
    fetchSettings();

    // Subscribe to changes
    const subscription = supabase
      .channel('app_settings_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        () => {
          fetchSettings();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    settings,
    loading,
    error,
    getSetting,
    updateSetting,
    uploadIcon,
    refresh: fetchSettings,
  };
}
