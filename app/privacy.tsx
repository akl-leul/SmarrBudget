import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { PrivacyPolicy } from '@/types/database';
import { ArrowLeft } from 'lucide-react-native';

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [policy, setPolicy] = useState<PrivacyPolicy | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPolicy();
  }, []);

  const loadPolicy = async () => {
    const { data, error } = await supabase
      .from('privacy_policy')
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('Error loading privacy policy:', error);
      setLoading(false);
      return;
    }

    setPolicy(data);
    setLoading(false);
  };

  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <Text
            key={index}
            style={[styles.heading1, { color: colors.text }]}
          >
            {line.substring(2)}
          </Text>
        );
      } else if (line.startsWith('## ')) {
        return (
          <Text
            key={index}
            style={[styles.heading2, { color: colors.text }]}
          >
            {line.substring(3)}
          </Text>
        );
      } else if (line.startsWith('- ')) {
        return (
          <Text
            key={index}
            style={[styles.bullet, { color: colors.textSecondary }]}
          >
            • {line.substring(2)}
          </Text>
        );
      } else if (line.trim()) {
        return (
          <Text
            key={index}
            style={[styles.paragraph, { color: colors.textSecondary }]}
          >
            {line}
          </Text>
        );
      }
      return <View key={index} style={{ height: 12 }} />;
    });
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
        <Text style={[styles.title, { color: colors.text }]}>
          Privacy Policy
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : policy ? (
          <View style={[styles.policyCard, { backgroundColor: colors.card }]}>
            {renderMarkdown(policy.content)}
            <Text
              style={[
                styles.updateDate,
                { color: colors.textSecondary, marginTop: 24 },
              ]}
            >
              Last updated:{' '}
              {new Date(policy.updated_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>
        ) : (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>
              Failed to load privacy policy
            </Text>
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
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  loadingContainer: {
    padding: 48,
    alignItems: 'center',
  },
  policyCard: {
    padding: 20,
    borderRadius: 16,
  },
  heading1: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 24,
  },
  heading2: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 20,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 12,
  },
  bullet: {
    fontSize: 16,
    lineHeight: 24,
    marginLeft: 16,
    marginBottom: 8,
  },
  updateDate: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  errorContainer: {
    padding: 48,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
  },
});
