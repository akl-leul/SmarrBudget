import { Card } from '@/components/Card';
import { DatePicker } from '@/components/DatePicker';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { WelcomeMessage } from '@/types/database';
import { useRouter } from 'expo-router';
import { ArrowLeft, Calendar, Edit, Eye, ImageIcon, Save, Trash2, Upload } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export default function WelcomeManagementScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [messages, setMessages] = useState<WelcomeMessage[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentMessage, setCurrentMessage] = useState<Partial<WelcomeMessage>>({
    image_url: '',
    title: '',
    message: '',
    button_text: 'Get Started',
    button_link: '/(tabs)',
    is_active: true,
    target_type: 'all',
    target_emails: null,
    scheduled_date: null,
    expiration_date: null,
    max_repetitions: null,
    priority: 0,
  });
  const [emailInput, setEmailInput] = useState('');

  useEffect(() => {
    if (!profile?.is_admin) {
      Alert.alert('Access Denied', 'You must be an admin to access this page');
      router.back();
      return;
    }
    loadMessages();
  }, [profile]);

  const loadMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('welcome_messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMessages(data || []);
    } catch (error: any) {
      console.error('Error loading messages:', error);
      Alert.alert('Error', 'Failed to load welcome messages');
    }
  };

  const handleSave = async () => {
    if (!currentMessage.title || !currentMessage.message || !currentMessage.image_url) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      if (editingId) {
        // Update existing message
        const { error } = await supabase
          .from('welcome_messages')
          .update(currentMessage)
          .eq('id', editingId);

        if (error) throw error;
        Alert.alert('Success', 'Welcome message updated successfully!');
      } else {
        // Create new message
        const { error } = await supabase
          .from('welcome_messages')
          .insert([currentMessage]);

        if (error) throw error;
        Alert.alert('Success', 'Welcome message created successfully!');
      }

      // Reset form
      setCurrentMessage({
        image_url: '',
        title: '',
        message: '',
        button_text: 'Get Started',
        button_link: '/(tabs)',
        is_active: true,
        target_type: 'all',
        target_emails: null,
        scheduled_date: null,
        expiration_date: null,
        max_repetitions: null,
        priority: 0,
      });
      setEmailInput('');
      setEditingId(null);
      loadMessages();
    } catch (error: any) {
      console.error('Error saving message:', error);
      Alert.alert('Error', error.message || 'Failed to save welcome message');
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      console.log('Toggling message status:', id, 'from', currentStatus, 'to', !currentStatus);
      
      const { data, error } = await supabase
        .from('welcome_messages')
        .update({ is_active: !currentStatus })
        .eq('id', id)
        .select();

      if (error) {
        console.error('Toggle error:', error);
        throw error;
      }

      console.log('Status updated successfully:', data);
      await loadMessages();
      
      Alert.alert(
        'Success', 
        `Message ${!currentStatus ? 'activated' : 'deactivated'} successfully!`
      );
    } catch (error: any) {
      console.error('Failed to update status:', error);
      Alert.alert(
        'Error', 
        `Failed to update status: ${error.message || 'Unknown error'}`
      );
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload images');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadImage = async (uri: string) => {
    setUploading(true);
    try {
      // Create unique filename
      const fileExt = uri.split('.').pop();
      const fileName = `welcome-${Date.now()}.${fileExt}`;
      const filePath = `welcome-messages/${fileName}`;

      // For React Native, use FormData with file URI
      const formData = new FormData();
      formData.append('file', {
        uri: uri,
        type: `image/${fileExt}`,
        name: fileName,
      } as any);

      // Upload to Supabase Storage using FormData
      const { data, error } = await supabase.storage
        .from('avatars') // Using existing avatars bucket
        .upload(filePath, formData, {
          contentType: `image/${fileExt}`,
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setCurrentMessage({ ...currentMessage, image_url: urlData.publicUrl });
      Alert.alert('Success', 'Image uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (message: WelcomeMessage) => {
    setEditingId(message.id);
    setCurrentMessage({
      image_url: message.image_url,
      title: message.title,
      message: message.message,
      button_text: message.button_text,
      button_link: message.button_link,
      is_active: message.is_active,
      target_type: message.target_type,
      target_emails: message.target_emails,
      scheduled_date: message.scheduled_date,
      expiration_date: message.expiration_date,
      max_repetitions: message.max_repetitions,
      priority: message.priority,
    });
    setEmailInput(message.target_emails?.join(', ') || '');
    
    // Scroll to top
    Alert.alert('Edit Mode', 'Scroll to the top to edit this message');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setCurrentMessage({
      image_url: '',
      title: '',
      message: '',
      button_text: 'Get Started',
      button_link: '/(tabs)',
      is_active: true,
      target_type: 'all',
      target_emails: null,
      scheduled_date: null,
      expiration_date: null,
      max_repetitions: null,
      priority: 0,
    });
    setEmailInput('');
  };

  const deleteMessage = async (id: string) => {
    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this welcome message?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('welcome_messages')
                .delete()
                .eq('id', id);

              if (error) throw error;
              loadMessages();
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete message');
            }
          },
        },
      ]
    );
  };

  if (!profile?.is_admin) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Typography variant="h2" style={styles.headerTitle}>
          Welcome Messages
        </Typography>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Create/Edit Message Form */}
        <Card style={styles.card}>
          <View style={styles.formHeader}>
            <Typography variant="h3" style={styles.sectionTitle}>
              {editingId ? 'Edit Welcome Message' : 'Create New Welcome Message'}
            </Typography>
            {editingId && (
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: colors.textSecondary }]}
                onPress={cancelEdit}
              >
                <Typography variant="caption" color="#FFFFFF">
                  Cancel
                </Typography>
              </TouchableOpacity>
            )}
          </View>

          <Typography variant="label" style={styles.label}>
            Image *
          </Typography>
          
          <View style={styles.imageUploadContainer}>
            <TextInput
              style={[styles.input, styles.imageInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              placeholder="https://example.com/image.jpg"
              placeholderTextColor={colors.textSecondary}
              value={currentMessage.image_url}
              onChangeText={(text) => setCurrentMessage({ ...currentMessage, image_url: text })}
            />
            <TouchableOpacity
              style={[styles.uploadButton, { backgroundColor: colors.primary }]}
              onPress={pickImage}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Upload size={18} color="#FFFFFF" />
                  <Typography variant="caption" color="#FFFFFF" style={styles.uploadText}>
                    Upload
                  </Typography>
                </>
              )}
            </TouchableOpacity>
          </View>

          {currentMessage.image_url && (
            <Image
              source={{ uri: currentMessage.image_url }}
              style={styles.imagePreview}
              resizeMode="cover"
            />
          )}

          <Typography variant="label" style={styles.label}>
            Title *
          </Typography>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="Welcome to Finance Tracker! 🎉"
            placeholderTextColor={colors.textSecondary}
            value={currentMessage.title}
            onChangeText={(text) => setCurrentMessage({ ...currentMessage, title: text })}
          />

          <Typography variant="label" style={styles.label}>
            Message *
          </Typography>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="We're excited to have you here..."
            placeholderTextColor={colors.textSecondary}
            value={currentMessage.message}
            onChangeText={(text) => setCurrentMessage({ ...currentMessage, message: text })}
            multiline
            numberOfLines={4}
          />

          <Typography variant="label" style={styles.label}>
            Button Text
          </Typography>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="Get Started"
            placeholderTextColor={colors.textSecondary}
            value={currentMessage.button_text}
            onChangeText={(text) => setCurrentMessage({ ...currentMessage, button_text: text })}
          />

          <Typography variant="label" style={styles.label}>
            Button Link
          </Typography>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="/(tabs) or https://example.com"
            placeholderTextColor={colors.textSecondary}
            value={currentMessage.button_link}
            onChangeText={(text) => setCurrentMessage({ ...currentMessage, button_link: text })}
          />

          <Typography variant="label" style={styles.label}>
            Target Audience
          </Typography>
          <View style={styles.targetToggle}>
            <TouchableOpacity
              style={[
                styles.targetButton,
                {
                  backgroundColor: currentMessage.target_type === 'all' ? colors.primary : colors.surface,
                  borderColor: colors.border,
                }
              ]}
              onPress={() => setCurrentMessage({ ...currentMessage, target_type: 'all', target_emails: null })}
            >
              <Typography
                variant="body"
                color={currentMessage.target_type === 'all' ? '#FFFFFF' : colors.text}
              >
                All Users
              </Typography>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.targetButton,
                {
                  backgroundColor: currentMessage.target_type === 'specific' ? colors.primary : colors.surface,
                  borderColor: colors.border,
                }
              ]}
              onPress={() => setCurrentMessage({ ...currentMessage, target_type: 'specific', target_emails: [] })}
            >
              <Typography
                variant="body"
                color={currentMessage.target_type === 'specific' ? '#FFFFFF' : colors.text}
              >
                Specific Users
              </Typography>
            </TouchableOpacity>
          </View>

          {currentMessage.target_type === 'specific' && (
            <>
              <Typography variant="label" style={styles.label}>
                Email Addresses (comma-separated)
              </Typography>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                placeholder="user1@example.com, user2@example.com"
                placeholderTextColor={colors.textSecondary}
                value={emailInput}
                onChangeText={setEmailInput}
                onBlur={() => {
                  // Parse comma-separated emails
                  if (emailInput.trim()) {
                    const emails = emailInput
                      .split(',')
                      .map(e => e.trim())
                      .filter(e => e.length > 0);
                    setCurrentMessage({ ...currentMessage, target_emails: emails });
                  }
                }}
                multiline
                numberOfLines={3}
              />
              <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
                Separate multiple emails with commas. Only these users will see this message.
              </Typography>
            </>
          )}

          {/* Scheduling Section */}
          <View style={[styles.section, { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 16, paddingTop: 16 }]}>
            <View style={styles.sectionHeader}>
              <Calendar size={20} color={colors.primary} />
              <Typography variant="h3" style={styles.schedulingTitle}>
                Scheduling & Repetitions
              </Typography>
            </View>

            <DatePicker
              label="Scheduled Start Date (Optional)"
              value={currentMessage.scheduled_date ? currentMessage.scheduled_date.split(' ')[0] : ''}
              onChangeDate={(date) => setCurrentMessage({ ...currentMessage, scheduled_date: date ? `${date} 00:00` : null })}
              placeholder="Select start date"
            />
            <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
              When to start showing this message. Leave empty to start immediately.
            </Typography>

            <DatePicker
              label="Expiration Date (Optional)"
              value={currentMessage.expiration_date ? currentMessage.expiration_date.split(' ')[0] : ''}
              onChangeDate={(date) => setCurrentMessage({ ...currentMessage, expiration_date: date ? `${date} 23:59` : null })}
              placeholder="Select expiration date"
            />
            <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
              When to stop showing this message. Leave empty for no expiration.
            </Typography>

            <Typography variant="label" style={styles.label}>
              Max Repetitions Per User (Optional)
            </Typography>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              placeholder="e.g., 3 (leave empty for unlimited)"
              placeholderTextColor={colors.textSecondary}
              value={currentMessage.max_repetitions?.toString() || ''}
              onChangeText={(text) => {
                const num = text ? parseInt(text) : null;
                setCurrentMessage({ ...currentMessage, max_repetitions: num });
              }}
              keyboardType="numeric"
            />
            <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
              How many times each user can see this message. Leave empty for unlimited.
            </Typography>

            <Typography variant="label" style={styles.label}>
              Priority (Higher = Shows First)
            </Typography>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              placeholder="0 (default)"
              placeholderTextColor={colors.textSecondary}
              value={currentMessage.priority?.toString() || '0'}
              onChangeText={(text) => {
                const num = parseInt(text) || 0;
                setCurrentMessage({ ...currentMessage, priority: num });
              }}
              keyboardType="numeric"
            />
            <Typography variant="caption" color={colors.textSecondary} style={styles.hint}>
              Messages with higher priority are shown first (0 = normal, 10 = high priority).
            </Typography>
          </View>

          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Save size={20} color="#FFFFFF" />
                <Typography variant="body" style={styles.buttonText} color="#FFFFFF">
                  Save Message
                </Typography>
              </>
            )}
          </TouchableOpacity>
        </Card>

        {/* Existing Messages */}
        <Typography variant="h3" style={styles.listTitle}>
          Existing Messages
        </Typography>

        {messages.map((msg) => (
          <Card key={msg.id} style={styles.messageCard}>
            <Image source={{ uri: msg.image_url }} style={styles.thumbnail} resizeMode="cover" />
            
            <View style={styles.messageContent}>
              <Typography variant="h3" style={styles.messageTitle}>
                {msg.title}
              </Typography>
              <Typography variant="body" style={styles.messageText} color={colors.textSecondary} numberOfLines={2}>
                {msg.message}
              </Typography>
              
              <View style={[styles.targetInfo, { backgroundColor: colors.surface }]}>
                <Typography variant="caption" color={colors.textSecondary}>
                  Target: {msg.target_type === 'all' ? 'All Users' : `${msg.target_emails?.length || 0} Specific User(s)`}
                </Typography>
              </View>

              {(msg.scheduled_date || msg.expiration_date || msg.max_repetitions !== null) && (
                <View style={[styles.scheduleInfo, { backgroundColor: colors.surface }]}>
                  {msg.scheduled_date && (
                    <Typography variant="caption" color={colors.textSecondary}>
                      📅 Starts: {new Date(msg.scheduled_date).toLocaleDateString()}
                    </Typography>
                  )}
                  {msg.expiration_date && (
                    <Typography variant="caption" color={colors.textSecondary}>
                      ⏰ Expires: {new Date(msg.expiration_date).toLocaleDateString()}
                    </Typography>
                  )}
                  {msg.max_repetitions !== null && (
                    <Typography variant="caption" color={colors.textSecondary}>
                      🔄 Max: {msg.max_repetitions}x per user
                    </Typography>
                  )}
                  {msg.priority !== 0 && (
                    <Typography variant="caption" color={colors.textSecondary}>
                      ⭐ Priority: {msg.priority}
                    </Typography>
                  )}
                </View>
              )}
              
              <View style={styles.messageActions}>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: msg.is_active ? colors.success : colors.textSecondary }]}
                  onPress={() => toggleActive(msg.id, msg.is_active)}
                >
                  <Eye size={16} color="#FFFFFF" />
                  <Typography variant="caption" color="#FFFFFF">
                    {msg.is_active ? 'Active' : 'Inactive'}
                  </Typography>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.primary }]}
                  onPress={() => handleEdit(msg)}
                >
                  <Edit size={16} color="#FFFFFF" />
                  <Typography variant="caption" color="#FFFFFF">
                    Edit
                  </Typography>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.error }]}
                  onPress={() => deleteMessage(msg.id)}
                >
                  <Trash2 size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 50,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 20,
  },
  card: {
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  listTitle: {
    marginTop: 8,
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginTop: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    gap: 8,
  },
  buttonText: {
    fontWeight: '600',
  },
  messageCard: {
    marginBottom: 16,
    padding: 0,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: 150,
  },
  messageContent: {
    padding: 16,
  },
  messageTitle: {
    marginBottom: 8,
  },
  messageText: {
    marginBottom: 12,
  },
  messageActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4,
  },
  targetToggle: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  targetButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  hint: {
    marginTop: 4,
    fontStyle: 'italic',
  },
  targetInfo: {
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  section: {
    marginVertical: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  schedulingTitle: {
    marginLeft: 8,
    marginBottom: 0,
  },
  scheduleInfo: {
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
    gap: 4,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  imageUploadContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  imageInput: {
    flex: 1,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
    minWidth: 100,
  },
  uploadText: {
    fontWeight: '600',
  },
});
