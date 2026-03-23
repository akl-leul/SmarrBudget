import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useProfileCRUD } from '@/hooks/useProfileCRUD';
import { 
  ArrowLeft, 
  User, 
  Palette, 
  Shield, 
  HelpCircle, 
  FileText, 
  Key,
  Mail,
  Lock,
  Bell,
  CreditCard,
  Globe,
  Smartphone,
  LogOut, 
  Trash2 
} from 'lucide-react-native';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, user, profile } = useAuth();
  const { deleteAccount } = useProfileCRUD();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/login');
          },
        },
      ]
    );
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

  const accountItems = [
    {
      icon: User,
      label: 'Edit Profile',
      onPress: () => router.push('/profile'),
      color: colors.text,
    },
    {
      icon: Palette,
      label: 'Account Settings',
      onPress: () => router.push('/account'),
      color: colors.text,
    },
    {
      icon: Lock,
      label: 'Change Password',
      onPress: () => router.push('/change-password'),
      color: colors.text,
    },
    {
      icon: Mail,
      label: 'Email Preferences',
      onPress: () => {},
      color: colors.text,
    },
    {
      icon: Bell,
      label: 'Notifications',
      onPress: () => {},
      color: colors.text,
    },
  ];

  const preferencesItems = [
    {
      icon: Smartphone,
      label: 'Connected Devices',
      onPress: () => {},
      color: colors.text,
    },
    {
      icon: CreditCard,
      label: 'Billing & Subscription',
      onPress: () => {},
      color: colors.text,
    },
    {
      icon: Globe,
      label: 'Language & Region',
      onPress: () => {},
      color: colors.text,
    },
  ];

  const adminItems = profile?.is_admin ? [
    {
      icon: Shield,
      label: 'Admin Dashboard',
      onPress: () => router.push('/admin-dashboard'),
      color: colors.primary,
    },
  ] : [];

  const supportItems = [
    {
      icon: Shield,
      label: 'Privacy & Security',
      onPress: () => {},
      color: colors.text,
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      onPress: () => {},
      color: colors.text,
    },
    {
      icon: FileText,
      label: 'Terms & Privacy',
      onPress: () => router.push('/privacy'),
      color: colors.text,
    },
  ];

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
          Settings
        </Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.profileSection}>
          <TouchableOpacity
            style={styles.profileContainer}
            onPress={() => router.push('/profile')}
            activeOpacity={0.7}
          >
            <View style={styles.profileInfo}>
              <Avatar uri={profile?.avatar_url} size={60} />
              <View style={styles.profileText}>
                <Typography variant="h3" style={styles.profileName}>
                  {profile?.username || 'User'}
                </Typography>
                <Typography variant="caption" color={colors.textSecondary}>
                  {user?.email}
                </Typography>
              </View>
            </View>
            <ArrowLeft size={20} color={colors.textSecondary} style={{ transform: [{ rotate: '180deg' }] }} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.statsSection}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Account Overview
          </Typography>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Typography variant="h2" style={styles.statValue}>
                {profile?.username ? '✓' : '—'}
              </Typography>
              <Typography variant="caption" color={colors.textSecondary}>
                Profile Complete
              </Typography>
            </View>
            <View style={styles.statItem}>
              <Typography variant="h2" style={styles.statValue}>
                {profile?.avatar_url ? '✓' : '—'}
              </Typography>
              <Typography variant="caption" color={colors.textSecondary}>
                Photo Set
              </Typography>
            </View>
            <View style={styles.statItem}>
              <Typography variant="h2" style={styles.statValue}>
                {user?.email ? '✓' : '—'}
              </Typography>
              <Typography variant="caption" color={colors.textSecondary}>
                Email Verified
              </Typography>
            </View>
          </View>
        </Card>

        <Card style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Account
          </Typography>
          {accountItems.map((item: any, index: number) => (
            <TouchableOpacity
              key={index}
              style={styles.item}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={styles.itemLeft}>
                <item.icon size={20} color={item.color} />
                <Typography variant="body" style={styles.itemLabel}>
                  {item.label}
                </Typography>
              </View>
            </TouchableOpacity>
          ))}
        </Card>

        <Card style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Preferences
          </Typography>
          {preferencesItems.map((item: any, index: number) => (
            <TouchableOpacity
              key={index}
              style={styles.item}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={styles.itemLeft}>
                <item.icon size={20} color={item.color} />
                <Typography variant="body" style={styles.itemLabel}>
                  {item.label}
                </Typography>
              </View>
            </TouchableOpacity>
          ))}
        </Card>

        {adminItems.length > 0 && (
          <Card style={styles.section}>
            <Typography variant="h3" style={styles.sectionTitle}>
              Administration
            </Typography>
            {adminItems.map((item: any, index: number) => (
              <TouchableOpacity
                key={index}
                style={styles.item}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.itemLeft}>
                  <item.icon size={20} color={item.color} />
                  <Typography variant="body" style={styles.itemLabel} color={item.color}>
                    {item.label}
                  </Typography>
                </View>
              </TouchableOpacity>
            ))}
          </Card>
        )}

        <Card style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Support
          </Typography>
          {supportItems.map((item: any, index: number) => (
            <TouchableOpacity
              key={index}
              style={styles.item}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={styles.itemLeft}>
                <item.icon size={20} color={item.color} />
                <Typography variant="body" style={styles.itemLabel}>
                  {item.label}
                </Typography>
              </View>
            </TouchableOpacity>
          ))}
        </Card>

        <Card style={styles.section}>
          <TouchableOpacity
            style={[styles.item, styles.signOutItem]}
            onPress={handleSignOut}
            activeOpacity={0.7}
          >
            <View style={styles.itemLeft}>
              <LogOut size={20} color={colors.error} />
              <Typography variant="body" color={colors.error}>
                Sign Out
              </Typography>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.item, styles.deleteItem]}
            onPress={handleDeleteAccount}
            disabled={loading}
            activeOpacity={0.7}
          >
            <View style={styles.itemLeft}>
              <Trash2 size={20} color={colors.error} />
              <Typography variant="body" color={colors.error}>
                Delete Account
              </Typography>
            </View>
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
  profileSection: {
    marginBottom: 20,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    marginBottom: 4,
  },
  statsSection: {
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemLabel: {
    flex: 1,
  },
  signOutItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  deleteItem: {
    paddingTop: 16,
  },
});
