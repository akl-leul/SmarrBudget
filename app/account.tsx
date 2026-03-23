import { Card } from '@/components/Card';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useProfileCRUD } from '@/hooks/useProfileCRUD';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { ArrowLeft, Mail, Save, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function AccountScreen() {
  const router = useRouter();
  const { signOut, user } = useAuth();
  const { deleteAccount } = useProfileCRUD();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState(user?.email || '');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleUpdateProfile = async () => {
    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ username: username.trim() })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setSuccess('Profile updated successfully');
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
      setLoading(false);
    }
  };

  const handleChangeEmail = async () => {
    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error: updateError } = await supabase.auth.updateUser({ email: email.trim() });
      if (updateError) throw updateError;

      setSuccess('Email updated. Please check your inbox to verify.');
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to update email');
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    router.push('/change-password');
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await deleteAccount();
            setLoading(false);
            
            if (result.success) {
              router.replace('/signup');
            } else {
              Alert.alert('Error', result.error || 'Failed to delete account');
            }
          },
        },
      ]
    );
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
          Account Settings
        </Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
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

        <Card style={styles.card}>
          <Typography variant="h3" style={styles.cardTitle}>
            Profile Information
          </Typography>
          
          <View style={styles.inputGroup}>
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
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleUpdateProfile}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={styles.buttonContent}>
                <Save size={16} color="#FFFFFF" />
                <Typography variant="label" style={styles.buttonText}>
                  Update Profile
                </Typography>
              </View>
            )}
          </TouchableOpacity>
        </Card>

        <Card style={styles.card}>
          <Typography variant="h3" style={styles.cardTitle}>
            Email Settings
          </Typography>
          
          <View style={styles.inputGroup}>
            <Typography variant="label" style={styles.label}>
              Email Address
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
              placeholder="Enter your email"
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleChangeEmail}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={styles.buttonContent}>
                <Mail size={16} color="#FFFFFF" />
                <Typography variant="label" style={styles.buttonText}>
                  Update Email
                </Typography>
              </View>
            )}
          </TouchableOpacity>
        </Card>

        <Card style={styles.card}>
          <Typography variant="h3" style={styles.cardTitle}>
            Security
          </Typography>
          
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.secondary }]}
            onPress={handleChangePassword}
            activeOpacity={0.85}
          >
            <Typography variant="label" style={styles.buttonText}>
              Change Password
            </Typography>
          </TouchableOpacity>
        </Card>

        <Card style={styles.dangerCard}>
          <Typography variant="h3" style={styles.cardTitle}>
            Danger Zone
          </Typography>
          
          <TouchableOpacity
            style={[styles.button, styles.deleteButton]}
            onPress={handleDeleteAccount}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={colors.error} />
            ) : (
              <View style={styles.buttonContent}>
                <Trash2 size={16} color={colors.error} />
                <Typography variant="label" style={styles.deleteButtonText}>
                  Delete Account
                </Typography>
              </View>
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
  messageCard: {
    padding: 12,
    marginBottom: 16,
  },
  card: {
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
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
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  dangerCard: {
    padding: 20,
    marginBottom: 16,
    borderColor: '#FEE2E2',
    borderWidth: 1,
  },
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  deleteButtonText: {
    color: '#EF4444',
  },
});
