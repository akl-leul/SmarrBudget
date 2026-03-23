import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/lib/supabase";
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { ArrowLeft, Mail } from 'lucide-react-native';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [emailError, setEmailError] = useState("");
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError(t('auth.emailRequired') || "Email is required");
      return false;
    }
    if (!re.test(email)) {
      setEmailError(t('auth.invalidEmail') || "Invalid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleResetPassword = async () => {
    const isEmailValid = validateEmail(email);

    if (!isEmailValid) {
      setError(t('auth.fixErrors') || "Please fix the errors below");
      return;
    }

    setLoading(true);
    setError("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'myapp://reset-password',
    });

    setLoading(false);

    if (error) {
      setError(error.message || t('auth.resetFailed') || "Failed to send reset email");
    } else {
      setSuccess(true);
    }
  };

  if (success) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <View style={[styles.successIcon, { backgroundColor: colors.primary + '20' }]}>
              <Mail size={48} color={colors.primary} />
            </View>
            
            <Typography variant="h1" style={styles.title}>
              {t('auth.checkEmail') || 'Check Your Email'}
            </Typography>
            <Typography variant="body" style={styles.subtitle} color={colors.textSecondary}>
              {t('auth.resetEmailSent') || `We've sent a password reset link to ${email}`}
            </Typography>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/login")}
              activeOpacity={0.85}
            >
              <Typography variant="label" style={styles.buttonText}>
                {t('auth.backToLogin') || 'Back to Login'}
              </Typography>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resendButton}
              onPress={() => setSuccess(false)}
            >
              <Typography variant="body" color={colors.primary}>
                {t('auth.resendEmail') || 'Resend Email'}
              </Typography>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>

          <Typography variant="h1" style={styles.title}>
            {t('auth.forgotPassword') || 'Forgot Password?'}
          </Typography>
          <Typography variant="body" style={styles.subtitle} color={colors.textSecondary}>
            {t('auth.resetInstructions') || 'Enter your email address and we\'ll send you a link to reset your password'}
          </Typography>

          {error ? (
            <Card style={styles.errorCard}>
              <Typography variant="caption" color={colors.error} style={styles.errorText}>
                {error}
              </Typography>
            </Card>
          ) : null}

          <Card style={styles.formCard}>
            <Typography variant="label" style={styles.label}>
              {t('auth.email')}
            </Typography>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  color: colors.text,
                  borderColor: emailError ? colors.error : colors.border,
                },
              ]}
              placeholder={t('auth.enterEmail') || "Enter your email"}
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                validateEmail(text);
              }}
              autoCapitalize="none"
              keyboardType="email-address"
              onBlur={() => validateEmail(email)}
            />
            {emailError ? (
              <Typography variant="caption" color={colors.error} style={styles.fieldError}>
                {emailError}
              </Typography>
            ) : null}

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleResetPassword}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Typography variant="label" style={styles.buttonText}>
                  {t('auth.sendResetLink') || 'Send Reset Link'}
                </Typography>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Typography variant="body" color={colors.textSecondary}>
                {t('auth.rememberPassword') || 'Remember your password?'}{" "}
              </Typography>
              <TouchableOpacity onPress={() => router.push("/login")}>
                <Typography variant="body" color={colors.primary}>
                  {t('auth.login')}
                </Typography>
              </TouchableOpacity>
            </View>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  content: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  backButton: {
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  title: {
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    textAlign: "center",
    marginBottom: 40,
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  errorCard: {
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    textAlign: "center",
  },
  formCard: {
    padding: 20,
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
    marginBottom: 20,
  },
  fieldError: {
    marginTop: -12,
    marginBottom: 8,
  },
  button: {
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
  },
  resendButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 32,
  },
});
