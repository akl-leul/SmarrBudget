import { Card } from '@/components/Card';
import { Typography } from '@/components/Typography';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { AlertCircle, ArrowLeft, FileText, Mail, Shield, Users } from 'lucide-react-native';
import React from 'react';
import {
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function TermsOfServiceScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const sections = [
    {
      icon: FileText,
      title: '1. Acceptance of Terms',
      content: `By accessing and using SmartBudget ("the App"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms of Service, please do not use the App.`,
    },
    {
      icon: Users,
      title: '2. Use License',
      content: `Permission is granted to temporarily download one copy of SmartBudget for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
      
• Modify or copy the materials
• Use the materials for any commercial purpose
• Attempt to decompile or reverse engineer any software contained in SmartBudget
• Remove any copyright or other proprietary notations from the materials
• Transfer the materials to another person or "mirror" the materials on any other server`,
    },
    {
      icon: Shield,
      title: '3. Privacy and Data Protection',
      content: `Your privacy is important to us. SmartBudget collects and processes personal data in accordance with our Privacy Policy. By using the App, you consent to:

• Collection of financial transaction data
• Storage of personal information on secure servers
• Use of cookies and similar technologies
• Processing of data for app functionality and improvements

All data is encrypted and stored securely using industry-standard practices.`,
    },
    {
      icon: AlertCircle,
      title: '4. Disclaimer',
      content: `The materials within SmartBudget are provided on an 'as is' basis. SmartBudget makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.

SmartBudget does not provide financial advice. The app is a tool for tracking and managing personal finances only.`,
    },
    {
      icon: FileText,
      title: '5. Limitations',
      content: `In no event shall SmartBudget or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use SmartBudget, even if SmartBudget or a SmartBudget authorized representative has been notified orally or in writing of the possibility of such damage.`,
    },
    {
      icon: Users,
      title: '6. User Responsibilities',
      content: `As a user of SmartBudget, you agree to:

• Provide accurate and complete information
• Maintain the security of your account credentials
• Not use the App for any illegal or unauthorized purpose
• Not interfere with or disrupt the App or servers
• Comply with all applicable local, state, national, and international laws`,
    },
    {
      icon: Shield,
      title: '7. Account Termination',
      content: `We reserve the right to terminate or suspend your account and access to the App immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.

You may delete your account at any time through the app settings. Upon termination, your right to use the App will immediately cease.`,
    },
    {
      icon: FileText,
      title: '8. Intellectual Property',
      content: `The App and its original content, features, and functionality are and will remain the exclusive property of SmartBudget and its licensors. The App is protected by copyright, trademark, and other laws of both the United States and foreign countries.`,
    },
    {
      icon: AlertCircle,
      title: '9. Changes to Terms',
      content: `SmartBudget reserves the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, we will try to provide at least 30 days' notice prior to any new terms taking effect.

By continuing to access or use our App after those revisions become effective, you agree to be bound by the revised terms.`,
    },
    {
      icon: Mail,
      title: '10. Contact Information',
      content: `If you have any questions about these Terms of Service, please contact us through the Help & Support section in the app or email us at layfokru@gmail.com.`,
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
        <Typography variant="h2">Terms of Service</Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.introCard}>
          <FileText size={48} color={colors.primary} style={styles.introIcon} />
          <Typography variant="h3" style={styles.introTitle}>
            SmartBudget Terms of Service
          </Typography>
          <Typography variant="caption" color={colors.textSecondary} style={styles.introDate}>
            Last Updated: November 8, 2025
          </Typography>
          <Typography variant="body" color={colors.textSecondary} style={styles.introText}>
            Please read these Terms of Service carefully before using SmartBudget. These terms govern your use of our personal finance management application.
          </Typography>
        </Card>

        {sections.map((section, index) => (
          <Card key={index} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
                <section.icon size={24} color={colors.primary} />
              </View>
              <Typography variant="h3" style={styles.sectionTitle}>
                {section.title}
              </Typography>
            </View>
            <Typography variant="body" color={colors.textSecondary} style={styles.sectionContent}>
              {section.content}
            </Typography>
          </Card>
        ))}

        <Card style={styles.footerCard}>
          <Typography variant="body" color={colors.textSecondary} style={styles.footerText}>
            By using SmartBudget, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
          </Typography>
          <Typography variant="caption" color={colors.textSecondary} style={styles.footerNote}>
            © 2025 SmartBudget. All rights reserved.
          </Typography>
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
  introCard: {
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  introIcon: {
    marginBottom: 16,
  },
  introTitle: {
    marginBottom: 8,
    textAlign: 'center',
  },
  introDate: {
    marginBottom: 16,
    textAlign: 'center',
  },
  introText: {
    textAlign: 'center',
    lineHeight: 22,
  },
  sectionCard: {
    padding: 20,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    flex: 1,
  },
  sectionContent: {
    lineHeight: 24,
  },
  footerCard: {
    padding: 24,
    marginTop: 8,
    marginBottom: 40,
    alignItems: 'center',
  },
  footerText: {
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  footerNote: {
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
