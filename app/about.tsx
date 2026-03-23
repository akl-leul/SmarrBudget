import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { DeveloperInfo } from '@/types/database';
import { ArrowLeft, Mail, Globe, User } from 'lucide-react-native';
import { AppIconHeader } from '@/components/AppIconHeader';

export default function AboutScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [developerInfo, setDeveloperInfo] = useState<DeveloperInfo | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeveloperInfo();
  }, []);

  const loadDeveloperInfo = async () => {
    const { data, error } = await supabase
      .from('developer_info')
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('Error loading developer info:', error);
      setLoading(false);
      return;
    }

    setDeveloperInfo(data);
    setLoading(false);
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
        <Text style={[styles.title, { color: colors.text }]}>About</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.appIconSection}>
            <AppIconHeader size={80} showName={true} />
          </View>
          
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            About SmartBudget
          </Text>
          <Text style={[styles.sectionText, { color: colors.textSecondary }]}>
            SmartBudget Tracker is a comprehensive personal finance management
            application designed to help you take control of your financial
            life. Track your income and expenses, set budgets, and gain insights
            into your spending habits with beautiful analytics.
          </Text>
          <Text
            style={[
              styles.sectionText,
              { color: colors.textSecondary, marginTop: 12 },
            ]}
          >
            Features include:
          </Text>
          <Text style={[styles.bullet, { color: colors.textSecondary }]}>
            • Easy transaction tracking
          </Text>
          <Text style={[styles.bullet, { color: colors.textSecondary }]}>
            • Budget management and progress tracking
          </Text>
          <Text style={[styles.bullet, { color: colors.textSecondary }]}>
            • Visual analytics and insights
          </Text>
          <Text style={[styles.bullet, { color: colors.textSecondary }]}>
            • Dark mode support
          </Text>
          <Text style={[styles.bullet, { color: colors.textSecondary }]}>
            • Secure cloud sync
          </Text>
        </View>

        {!loading && developerInfo && (
          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              About the Developer
            </Text>

            <View style={styles.developerInfo}>
              {developerInfo.avatar_url ? (
                <Image
                  source={{ uri: developerInfo.avatar_url }}
                  style={styles.developerAvatar}
                />
              ) : (
                <View
                  style={[
                    styles.developerAvatarPlaceholder,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <User size={32} color="#FFFFFF" />
                </View>
              )}
              <Text style={[styles.developerName, { color: colors.text }]}>
                {developerInfo.name}
              </Text>
            </View>

            <Text style={[styles.sectionText, { color: colors.textSecondary }]}>
              {developerInfo.bio}
            </Text>

            <View style={styles.contactContainer}>
              {developerInfo.email && (
                <TouchableOpacity
                  style={[styles.contactItem, { backgroundColor: colors.surface }]}
                  onPress={() =>
                    Linking.openURL(`mailto:${developerInfo.email}`)
                  }
                >
                  <Mail size={20} color={colors.text} />
                  <Text style={[styles.contactText, { color: colors.text }]}>
                    {developerInfo.email}
                  </Text>
                </TouchableOpacity>
              )}

              {developerInfo.website && (
                <TouchableOpacity
                  style={[styles.contactItem, { backgroundColor: colors.surface }]}
                  onPress={() => Linking.openURL(developerInfo.website!)}
                >
                  <Globe size={20} color={colors.text} />
                  <Text style={[styles.contactText, { color: colors.text }]}>
                    {developerInfo.website}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Version
          </Text>
          <Text style={[styles.sectionText, { color: colors.textSecondary }]}>
            1.0.0
          </Text>
        </View>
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
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  appIconSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 16,
    lineHeight: 24,
  },
  bullet: {
    fontSize: 16,
    lineHeight: 24,
    marginLeft: 8,
  },
  developerInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  developerAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
  },
  developerAvatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  developerName: {
    fontSize: 20,
    fontWeight: '700',
  },
  contactContainer: {
    marginTop: 16,
    gap: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  contactText: {
    fontSize: 14,
    flex: 1,
  },
});
