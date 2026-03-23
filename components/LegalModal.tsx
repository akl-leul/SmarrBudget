import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { PrivacyPolicy } from '@/types/database';
import { X } from 'lucide-react-native';

interface LegalModalProps {
  visible: boolean;
  onClose: () => void;
  type: 'terms' | 'privacy';
}

export function LegalModal({ visible, onClose, type }: LegalModalProps) {
  const { colors } = useTheme();
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadContent();
    }
  }, [visible, type]);

  const loadContent = async () => {
    setLoading(true);
    if (type === 'privacy') {
      const { data, error } = await supabase
        .from('privacy_policy')
        .select('*')
        .maybeSingle();

      if (data && !error) {
        setContent(data.content);
      } else {
        setContent('Failed to load privacy policy. Please try again later.');
      }
    } else {
      setContent(
        `# Terms of Service

## 1. Acceptance of Terms
By using SmartBudget, you agree to these terms.

## 2. Use of Service
You may use our service for lawful purposes only.

## 3. Privacy
Your privacy is important to us. Please review our Privacy Policy.

## 4. Data Storage
We store your financial data securely using industry-standard encryption.

## 5. Account Security
You are responsible for maintaining the security of your account.

## 6. Limitation of Liability
SmartBudget is provided "as is" without warranties.

## 7. Changes to Terms
We may update these terms from time to time.

## 8. Contact
If you have questions about these terms, please contact us.

Last updated: ${new Date().toLocaleDateString()}`
      );
    }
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
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {type === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          </Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {renderMarkdown(content)}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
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
});
