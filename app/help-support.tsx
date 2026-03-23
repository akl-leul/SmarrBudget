import { Card } from '@/components/Card';
import { Typography } from '@/components/Typography';
import { useTheme } from '@/contexts/ThemeContext';
import { useFAQs } from '@/hooks/useFAQs';
import { useSupportTickets } from '@/hooks/useSupportTickets';
import { useRouter } from 'expo-router';
import {
    ArrowLeft,
    ChevronDown,
    ChevronUp,
    FileText,
    HelpCircle,
    MessageCircle,
    Search,
    Send,
    Shield,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function HelpSupportScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { categories, searchFAQs, loading: faqLoading } = useFAQs();
  const { createTicket, loading: ticketLoading } = useSupportTickets();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<'general' | 'technical' | 'billing' | 'feature_request' | 'bug_report'>('general');

  const filteredFAQs = searchQuery ? searchFAQs(searchQuery) : [];
  const displayCategories = searchQuery ? [] : categories;

  const handleSubmitTicket = async () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const result = await createTicket(subject, message, category);

    if (result.success) {
      Alert.alert(
        'Success',
        'Your support ticket has been submitted. We\'ll get back to you soon!',
        [
          {
            text: 'OK',
            onPress: () => {
              setSubject('');
              setMessage('');
              setShowContactForm(false);
            },
          },
        ]
      );
    } else {
      Alert.alert('Error', result.error || 'Failed to submit ticket');
    }
  };

  const quickLinks = [
    {
      icon: Shield,
      title: 'Privacy Policy',
      onPress: () => router.push('/privacy'),
    },
    {
      icon: FileText,
      title: 'Terms of Service',
      onPress: () => router.push('/terms'),
    },
    {
      icon: MessageCircle,
      title: 'Community Forums',
      onPress: () => Linking.openURL('https://leul-dev.vercel.app'),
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
        <Typography variant="h2">Help & Support</Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Search Bar */}
        <Card style={styles.searchCard}>
          <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
            <Search size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search for help..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </Card>

        {/* FAQ Section */}
        {faqLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : searchQuery ? (
          <View style={styles.section}>
            <Typography variant="h3" style={styles.sectionTitle}>
              Search Results ({filteredFAQs.length})
            </Typography>
            <Card>
              {filteredFAQs.length === 0 ? (
                <View style={styles.emptyState}>
                  <HelpCircle size={48} color={colors.textSecondary} />
                  <Typography variant="body" color={colors.textSecondary} style={styles.emptyText}>
                    No results found. Try different keywords or contact support.
                  </Typography>
                </View>
              ) : (
                filteredFAQs.map((faq, index) => (
                  <TouchableOpacity
                    key={faq.id}
                    style={[
                      styles.faqItem,
                      index < filteredFAQs.length - 1 && styles.faqItemBorder,
                      { borderBottomColor: colors.border },
                    ]}
                    onPress={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.faqHeader}>
                      <Typography variant="body" style={styles.faqQuestion}>
                        {faq.question}
                      </Typography>
                      {expandedFAQ === faq.id ? (
                        <ChevronUp size={20} color={colors.textSecondary} />
                      ) : (
                        <ChevronDown size={20} color={colors.textSecondary} />
                      )}
                    </View>
                    {expandedFAQ === faq.id && (
                      <Typography variant="body" color={colors.textSecondary} style={styles.faqAnswer}>
                        {faq.answer}
                      </Typography>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </Card>
          </View>
        ) : (
          displayCategories.map((cat) => (
            <View key={cat.name} style={styles.section}>
              <Typography variant="h3" style={styles.sectionTitle}>
                {cat.name}
              </Typography>
              <Card>
                {cat.faqs.map((faq, index) => (
                  <TouchableOpacity
                    key={faq.id}
                    style={[
                      styles.faqItem,
                      index < cat.faqs.length - 1 && styles.faqItemBorder,
                      { borderBottomColor: colors.border },
                    ]}
                    onPress={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.faqHeader}>
                      <Typography variant="body" style={styles.faqQuestion}>
                        {faq.question}
                      </Typography>
                      {expandedFAQ === faq.id ? (
                        <ChevronUp size={20} color={colors.textSecondary} />
                      ) : (
                        <ChevronDown size={20} color={colors.textSecondary} />
                      )}
                    </View>
                    {expandedFAQ === faq.id && (
                      <Typography variant="body" color={colors.textSecondary} style={styles.faqAnswer}>
                        {faq.answer}
                      </Typography>
                    )}
                  </TouchableOpacity>
                ))}
              </Card>
            </View>
          ))
        )}

        {/* Contact Support Section */}
        <View style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Contact Support
          </Typography>
          <Card>
            {!showContactForm ? (
              <TouchableOpacity
                style={styles.contactButton}
                onPress={() => setShowContactForm(true)}
                activeOpacity={0.7}
              >
                <Send size={20} color={colors.primary} />
                <Typography variant="body" color={colors.primary} style={styles.contactButtonText}>
                  Send us a message
                </Typography>
              </TouchableOpacity>
            ) : (
              <View style={styles.contactForm}>
                <Typography variant="body" style={styles.formLabel}>
                  Category
                </Typography>
                <View style={styles.categoryContainer}>
                  {(['general', 'technical', 'billing', 'feature_request', 'bug_report'] as const).map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: category === cat ? colors.primary : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={() => setCategory(cat)}
                      activeOpacity={0.7}
                    >
                      <Typography
                        variant="caption"
                        color={category === cat ? '#FFFFFF' : colors.text}
                      >
                        {cat.replace('_', ' ')}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>

                <Typography variant="body" style={styles.formLabel}>
                  Subject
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
                  placeholder="Brief description of your issue"
                  placeholderTextColor={colors.textSecondary}
                  value={subject}
                  onChangeText={setSubject}
                />

                <Typography variant="body" style={styles.formLabel}>
                  Message
                </Typography>
                <TextInput
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="Describe your issue in detail..."
                  placeholderTextColor={colors.textSecondary}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                />

                <View style={styles.formButtons}>
                  <TouchableOpacity
                    style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
                    onPress={() => setShowContactForm(false)}
                    activeOpacity={0.7}
                  >
                    <Typography variant="body" color={colors.text}>
                      Cancel
                    </Typography>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.submitButton, { backgroundColor: colors.primary }]}
                    onPress={handleSubmitTicket}
                    disabled={ticketLoading}
                    activeOpacity={0.7}
                  >
                    {ticketLoading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Typography variant="body" style={styles.submitButtonText}>
                        Submit
                      </Typography>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* Quick Links */}
        <View style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Quick Links
          </Typography>
          <Card>
            {quickLinks.map((link, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.quickLink,
                  index < quickLinks.length - 1 && styles.quickLinkBorder,
                  { borderBottomColor: colors.border },
                ]}
                onPress={link.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.quickLinkLeft}>
                  <link.icon size={20} color={colors.primary} />
                  <Typography variant="body" style={styles.quickLinkText}>
                    {link.title}
                  </Typography>
                </View>
                <ArrowLeft size={20} color={colors.textSecondary} style={{ transform: [{ rotate: '180deg' }] }} />
              </TouchableOpacity>
            ))}
          </Card>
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
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  searchCard: {
    padding: 12,
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  faqItem: {
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  faqItemBorder: {
    borderBottomWidth: 1,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontWeight: '600',
  },
  faqAnswer: {
    marginTop: 12,
    lineHeight: 22,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  contactButtonText: {
    fontWeight: '600',
  },
  contactForm: {
    padding: 8,
  },
  formLabel: {
    marginBottom: 8,
    marginTop: 16,
    fontWeight: '600',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    minHeight: 120,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  submitButton: {},
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  quickLinkBorder: {
    borderBottomWidth: 1,
  },
  quickLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickLinkText: {
    fontWeight: '500',
  },
});
