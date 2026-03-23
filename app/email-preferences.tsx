import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useEmailPreferences } from '@/hooks/useEmailPreferences';
import { ArrowLeft, Mail, TrendingUp, Newspaper, Bell, Ban } from 'lucide-react-native';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';

export default function EmailPreferencesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { preferences, loading, updatePreferences, unsubscribeAll } = useEmailPreferences();
  const [saving, setSaving] = useState(false);

  const handleToggle = async (key: string, value: boolean) => {
    if (!preferences) return;

    setSaving(true);
    const result = await updatePreferences({ [key]: value });
    setSaving(false);

    if (!result.success) {
      Alert.alert('Error', result.error || 'Failed to update preferences');
    }
  };

  const handleUnsubscribeAll = () => {
    Alert.alert(
      'Unsubscribe from All',
      'Are you sure you want to unsubscribe from all marketing emails? You will still receive important account notifications.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unsubscribe',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            const result = await unsubscribeAll();
            setSaving(false);

            if (result.success) {
              Alert.alert('Success', 'You have been unsubscribed from all marketing emails.');
            } else {
              Alert.alert('Error', result.error || 'Failed to unsubscribe');
            }
          },
        },
      ]
    );
  };

  if (loading && !preferences) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Typography variant="body" color={colors.textSecondary} style={styles.loadingText}>
            Loading preferences...
          </Typography>
        </View>
      </View>
    );
  }

  const preferenceItems = [
    {
      key: 'weekly_summaries' as const,
      icon: TrendingUp,
      title: 'Weekly Summaries',
      description: 'Receive weekly reports of your spending and income',
      value: preferences?.weekly_summaries || false,
    },
    {
      key: 'budget_updates' as const,
      icon: Bell,
      title: 'Budget Updates',
      description: 'Get notified about your budget performance and alerts',
      value: preferences?.budget_updates || false,
    },
    {
      key: 'financial_news' as const,
      icon: Newspaper,
      title: 'Financial News',
      description: 'Stay updated with curated financial news and tips',
      value: preferences?.financial_news || false,
    },
    {
      key: 'app_announcements' as const,
      icon: Mail,
      title: 'App Announcements',
      description: 'Important updates and new features',
      value: preferences?.app_announcements || false,
    },
    {
      key: 'marketing_emails' as const,
      icon: Mail,
      title: 'Marketing Emails',
      description: 'Promotional offers and product updates',
      value: preferences?.marketing_emails || false,
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Typography variant="h2">Email Preferences</Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.infoCard}>
          <Mail size={32} color={colors.primary} style={styles.infoIcon} />
          <Typography variant="body" color={colors.textSecondary} style={styles.infoText}>
            Manage your email notification preferences. You can choose which types of emails you'd like to receive.
          </Typography>
        </Card>

        <Card>
          {preferenceItems.map((item, index) => (
            <View
              key={item.key}
              style={[
                styles.preferenceItem,
                index < preferenceItems.length - 1 && styles.preferenceItemBorder,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.preferenceLeft}>
                <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
                  <item.icon size={20} color={colors.primary} />
                </View>
                <View style={styles.preferenceText}>
                  <Typography variant="body" style={styles.preferenceTitle}>
                    {item.title}
                  </Typography>
                  <Typography variant="caption" color={colors.textSecondary}>
                    {item.description}
                  </Typography>
                </View>
              </View>
              <Switch
                value={item.value}
                onValueChange={(value) => handleToggle(item.key, value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                disabled={saving}
              />
            </View>
          ))}
        </Card>

        <Card style={styles.unsubscribeCard}>
          <TouchableOpacity
            style={styles.unsubscribeButton}
            onPress={handleUnsubscribeAll}
            disabled={saving}
            activeOpacity={0.7}
          >
            <Ban size={20} color={colors.error} />
            <Typography variant="body" color={colors.error} style={styles.unsubscribeText}>
              Unsubscribe from All Marketing Emails
            </Typography>
          </TouchableOpacity>
          <Typography variant="caption" color={colors.textSecondary} style={styles.unsubscribeNote}>
            You'll still receive important account and security notifications
          </Typography>
        </Card>

        {saving && (
          <View style={styles.savingIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Typography variant="caption" color={colors.textSecondary} style={styles.savingText}>
              Saving...
            </Typography>
          </View>
        )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  infoCard: {
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  infoIcon: {
    marginBottom: 12,
  },
  infoText: {
    textAlign: 'center',
    lineHeight: 22,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  preferenceItemBorder: {
    borderBottomWidth: 1,
  },
  preferenceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  preferenceText: {
    flex: 1,
  },
  preferenceTitle: {
    marginBottom: 4,
  },
  unsubscribeCard: {
    padding: 20,
    marginTop: 20,
    marginBottom: 40,
  },
  unsubscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  unsubscribeText: {
    fontWeight: '600',
  },
  unsubscribeNote: {
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  savingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  savingText: {
    marginLeft: 8,
  },
});
