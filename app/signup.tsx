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
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage, Language } from "@/contexts/LanguageContext";
import { Eye, EyeOff, Check, Globe, ChevronDown } from 'lucide-react-native';
import { LegalModal } from '@/components/LegalModal';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';

export default function SignUpScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [legalModalVisible, setLegalModalVisible] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy'>('privacy');
  const [languageDropdownVisible, setLanguageDropdownVisible] = useState(false);
  const router = useRouter();
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const languages = [
    { code: 'en' as Language, name: 'English', flag: '🇬🇧' },
    { code: 'am' as Language, name: 'አማርኛ', flag: '🇪🇹' },
    { code: 'om' as Language, name: 'Afaan Oromo', flag: '🇪🇹' },
    { code: 'ti' as Language, name: 'ትግርኛ', flag: '🇪🇹' },
    { code: 'so' as Language, name: 'Soomaali', flag: '🇸🇴' },
    { code: 'fr' as Language, name: 'Français', flag: '🇫🇷' },
    { code: 'es' as Language, name: 'Español', flag: '🇪🇸' },
  ];

  const selectedLang = languages.find(l => l.code === language) || languages[0];

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError("Email is required");
      return false;
    }
    if (!re.test(email)) {
      setEmailError("Invalid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  const validatePassword = (password: string) => {
    if (!password) {
      setPasswordError("Password is required");
      return false;
    }
    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return false;
    }
    setPasswordError("");
    return true;
  };

  const validateConfirmPassword = (confirm: string) => {
    if (!confirm) {
      setConfirmPasswordError("Please confirm your password");
      return false;
    }
    if (confirm !== password) {
      setConfirmPasswordError("Passwords do not match");
      return false;
    }
    setConfirmPasswordError("");
    return true;
  };

  const handleSignUp = async () => {
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isConfirmValid = validateConfirmPassword(confirmPassword);

    if (!isEmailValid || !isPasswordValid || !isConfirmValid) {
      setError("Please fix the errors below");
      return;
    }

    if (!acceptTerms || !acceptPrivacy) {
      setError("You must accept the Terms of Service and Privacy Policy");
      return;
    }

    setLoading(true);
    setError("");

    const { error, userId } = await signUp(email, password);

    if (error) {
      setError(error.message || "Failed to sign up");
      setLoading(false);
    } else {
      // Go directly to profile setup (email verification disabled)
      router.replace({
        pathname: "/profile-setup",
        params: { userId },
      });
      setLoading(false);
    }
  };

  const openLegalModal = (type: 'terms' | 'privacy') => {
    setLegalModalType(type);
    setLegalModalVisible(true);
  };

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
          <Typography variant="h1" style={styles.title}>
            {t('auth.signup')}
          </Typography>
          <Typography variant="body" style={styles.subtitle} color={colors.textSecondary}>
            {t('auth.signupSubtitle')}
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
              placeholder="Enter your email"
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

            <Typography variant="label" style={styles.label}>
              {t('auth.password')}
            </Typography>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={[
                  styles.input,
                  styles.passwordInput,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: passwordError ? colors.error : colors.border,
                  },
                ]}
                placeholder="Enter your password"
                placeholderTextColor={colors.textSecondary}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  validatePassword(text);
                }}
                secureTextEntry={!showPassword}
                onBlur={() => validatePassword(password)}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            </View>
            {passwordError ? (
              <Typography variant="caption" color={colors.error} style={styles.fieldError}>
                {passwordError}
              </Typography>
            ) : null}

            <Typography variant="label" style={styles.label}>
              {t('auth.confirmPassword')}
            </Typography>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={[
                  styles.input,
                  styles.passwordInput,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: confirmPasswordError ? colors.error : colors.border,
                  },
                ]}
                placeholder="Confirm your password"
                placeholderTextColor={colors.textSecondary}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  validateConfirmPassword(text);
                }}
                secureTextEntry={!showConfirmPassword}
                onBlur={() => validateConfirmPassword(confirmPassword)}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            </View>
            {confirmPasswordError ? (
              <Typography variant="caption" color={colors.error} style={styles.fieldError}>
                {confirmPasswordError}
              </Typography>
            ) : null}

            <Typography variant="label" style={styles.label}>
              {t('settings.language')}
            </Typography>
            <TouchableOpacity
              style={[
                styles.languageDropdown,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setLanguageDropdownVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.languageDropdownContent}>
                <Globe size={20} color={colors.text} />
                <Typography variant="body" style={styles.languageDropdownText}>
                  {selectedLang.flag} {selectedLang.name}
                </Typography>
              </View>
              <ChevronDown size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.legalSection}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAcceptTerms(!acceptTerms)}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: acceptTerms ? colors.primary : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {acceptTerms && <Check size={16} color="#FFFFFF" />}
                </View>
                <Typography variant="body">
                  {t('auth.acceptTerms')}{' '}
                  <TouchableOpacity onPress={() => openLegalModal('terms')}>
                    <Typography variant="body" color={colors.primary}>
                      {t('auth.termsOfService')}
                    </Typography>
                  </TouchableOpacity>
                </Typography>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAcceptPrivacy(!acceptPrivacy)}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: acceptPrivacy ? colors.primary : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {acceptPrivacy && <Check size={16} color="#FFFFFF" />}
                </View>
                <Typography variant="body">
                  {t('auth.acceptTerms')}{' '}
                  <TouchableOpacity onPress={() => openLegalModal('privacy')}>
                    <Typography variant="body" color={colors.primary}>
                      {t('auth.privacyPolicy')}
                    </Typography>
                  </TouchableOpacity>
                </Typography>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleSignUp}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Typography variant="label" style={styles.buttonText}>
                  {t('auth.signup')}
                </Typography>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Typography variant="body" color={colors.textSecondary}>
                {t('auth.haveAccount')}{" "}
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

      <LegalModal
        visible={legalModalVisible}
        onClose={() => setLegalModalVisible(false)}
        type={legalModalType}
      />

      <Modal
        visible={languageDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setLanguageDropdownVisible(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Typography variant="h3" style={styles.modalTitle}>
              {t('settings.language')}
            </Typography>
            {languages.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.modalLanguageOption,
                  { borderBottomColor: colors.border },
                ]}
                onPress={() => {
                  setLanguage(lang.code);
                  setLanguageDropdownVisible(false);
                }}
                activeOpacity={0.7}
              >
                <Typography variant="body" style={styles.modalLanguageText}>
                  {lang.flag} {lang.name}
                </Typography>
                {language === lang.code && (
                  <Check size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
  title: {
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    textAlign: "center",
    marginBottom: 40,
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
  passwordWrapper: {
    position: 'relative',
    marginBottom: 20,
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    top: 14,
    padding: 4,
  },
  fieldError: {
    marginTop: -12,
    marginBottom: 8,
  },
  legalSection: {
    marginBottom: 24,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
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
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 32,
  },
  languageSelector: {
    marginBottom: 24,
    gap: 8,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  languageText: {
    fontSize: 15,
  },
  languageDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  languageDropdownContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageDropdownText: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 20,
    elevation: 8,
  },
  modalTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  modalLanguageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalLanguageText: {
    fontSize: 16,
  },
});
