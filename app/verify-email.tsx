import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { Mail, ArrowLeft } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { sendVerificationEmail } from '@/services/emailService';

export default function VerifyEmailScreen() {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams();
  const email = params.email as string;
  const userId = params.userId as string;

  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    // Focus first input on mount
    inputRefs.current[0]?.focus();
  }, []);

  const handleCodeChange = (text: string, index: number) => {
    // Only allow numbers
    if (text && !/^\d+$/.test(text)) return;

    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);
    setError('');

    // Auto-focus next input
    if (text && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all digits are entered
    if (index === 5 && text) {
      const fullCode = newCode.join('');
      if (fullCode.length === 6) {
        verifyCode(fullCode);
      }
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const verifyCode = async (verificationCode: string) => {
    setLoading(true);
    setError('');

    try {
      // Verify the code
      const { data, error } = await supabase
        .from('email_verifications')
        .select('*')
        .eq('user_id', userId)
        .eq('code', verificationCode)
        .eq('is_verified', false)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error || !data) {
        setError('Invalid or expired verification code');
        setLoading(false);
        return;
      }

      // Mark as verified
      await supabase
        .from('email_verifications')
        .update({ is_verified: true })
        .eq('id', data.id);

      Alert.alert('Success', 'Email verified successfully!');
      router.replace({
        pathname: '/profile-setup',
        params: { userId },
      });
    } catch (error: any) {
      setError(error.message || 'Failed to verify code');
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    const verificationCode = code.join('');
    if (verificationCode.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    await verifyCode(verificationCode);
  };

  const handleResendCode = async () => {
    setResending(true);
    setError('');

    try {
      // Generate new code
      const newCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

      // Delete old codes for this user
      await supabase
        .from('email_verifications')
        .delete()
        .eq('user_id', userId);

      // Insert new code
      await supabase.from('email_verifications').insert({
        user_id: userId,
        email: email,
        code: newCode,
        expires_at: expiresAt,
        is_verified: false,
      });

      // Send email with verification code
      const emailResult = await sendVerificationEmail(email, newCode);
      if (!emailResult.success) {
        console.error('Failed to send verification email:', emailResult.error);
      }

      Alert.alert('Code Sent', `New verification code sent to ${email}`);
      
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (error: any) {
      setError(error.message || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.iconContainer}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.primary + '20' },
            ]}
          >
            <Mail size={48} color={colors.primary} />
          </View>
        </View>

        <Typography variant="h1" style={styles.title}>
          Verify Your Email
        </Typography>
        <Typography
          variant="body"
          style={styles.subtitle}
          color={colors.textSecondary}
        >
          We've sent a 6-digit code to {'\n'}
          <Typography variant="body" color={colors.primary}>
            {email}
          </Typography>
        </Typography>

        {error ? (
          <Card style={styles.errorCard}>
            <Typography variant="caption" color={colors.error}>
              {error}
            </Typography>
          </Card>
        ) : null}

        <Card style={styles.formCard}>
          <View style={styles.codeContainer}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                style={[
                  styles.codeInput,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: error ? colors.error : colors.border,
                  },
                  digit && { borderColor: colors.primary },
                ]}
                value={digit}
                onChangeText={(text) => handleCodeChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
              />
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: colors.primary },
              loading && styles.buttonDisabled,
            ]}
            onPress={handleVerify}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Typography variant="label" style={styles.buttonText}>
                Verify Email
              </Typography>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Typography variant="body" color={colors.textSecondary}>
              Didn't receive the code?{' '}
            </Typography>
            <TouchableOpacity onPress={handleResendCode} disabled={resending}>
              <Typography
                variant="body"
                color={resending ? colors.textSecondary : colors.primary}
              >
                {resending ? 'Sending...' : 'Resend'}
              </Typography>
            </TouchableOpacity>
          </View>
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  errorCard: {
    marginBottom: 16,
    padding: 12,
  },
  formCard: {
    padding: 24,
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  codeInput: {
    width: 50,
    height: 60,
    borderWidth: 2,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
