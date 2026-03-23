import { Card } from "@/components/Card";
import { Typography } from "@/components/Typography";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import platformUtils from "@/utils/platform";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { Check, Eye, EyeOff, Lock, Mail } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

const REMEMBER_ME_KEY = "remember_me";
const REMEMBERED_EMAIL_KEY = "remembered_email";

const { width, height } = Dimensions.get("window");
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const Bubble = ({ color, radius, initialX, initialY, duration, delay }: any) => {
  const x = useSharedValue(initialX);
  const y = useSharedValue(initialY);
  const scale = useSharedValue(1);

  useEffect(() => {
    const moveX = () => {
      x.value = withRepeat(
        withSequence(
          withTiming(Math.random() * width, {
            duration: duration,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(Math.random() * width, {
            duration: duration,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        true
      );
    };

    const moveY = () => {
      y.value = withRepeat(
        withSequence(
          withTiming(Math.random() * height, {
            duration: duration,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(Math.random() * height, {
            duration: duration,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        true
      );
    };

    scale.value = withDelay(
      delay,
      withRepeat(
        withTiming(1.2, {
          duration: duration / 2,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      )
    );

    moveX();
    moveY();
  }, []);

  const animatedProps = useAnimatedProps(() => ({
    cx: x.value,
    cy: y.value,
    r: radius * scale.value,
  }));

  return <AnimatedCircle animatedProps={animatedProps} fill={color} opacity={0.6} />;
};

const AnimatedBackground = ({ colors }: any) => {
  const bubbleColor = colors.primary;

  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="grad" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={bubbleColor} stopOpacity="0.15" />
            <Stop offset="100%" stopColor={bubbleColor} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Bubble
          color="url(#grad)"
          radius={width * 0.4}
          initialX={width * 0.2}
          initialY={height * 0.2}
          duration={15000}
          delay={0}
        />
        <Bubble
          color="url(#grad)"
          radius={width * 0.25}
          initialX={width * 0.8}
          initialY={height * 0.8}
          duration={12000}
          delay={1000}
        />
        <Bubble
          color="url(#grad)"
          radius={width * 0.35}
          initialX={width * 0.5}
          initialY={height * 0.5}
          duration={18000}
          delay={2000}
        />
      </Svg>
      {Platform.OS === "ios" && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "transparent" }]} />
      )}
    </View>
  );
};

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const router = useRouter();
  const { signIn, session, enablePersistentLogin } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();

  useEffect(() => {
    let isMounted = true;
    
    const loadRememberPreferences = async () => {
      try {
        const [storedRememberMe, storedEmail] = await Promise.all([
          AsyncStorage.getItem(REMEMBER_ME_KEY),
          AsyncStorage.getItem(REMEMBERED_EMAIL_KEY),
        ]);

        if (!isMounted) return;

        const rememberEnabled = storedRememberMe === "true";
        setRememberMe(rememberEnabled);

        if (rememberEnabled && storedEmail) {
          setEmail(storedEmail);
        }
      } catch (error) {
        console.error("Error loading remember me preference:", error);
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    };

    loadRememberPreferences();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (rememberMe && session) {
      router.replace("/(tabs)");
    }
  }, [rememberMe, session, router]);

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
    setPasswordError("");
    return true;
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) {
      setError("Please fix the errors below");
      return;
    }

    setLoading(true);
    setError("");

    const { error: signInError, user } = await signIn(email, password);

    if (signInError) {
      setError(signInError.message || "Failed to sign in");
      setLoading(false);
    } else if (user) {
      await enablePersistentLogin();

      if (rememberMe) {
        await AsyncStorage.multiSet([
          [REMEMBER_ME_KEY, "true"],
          [REMEMBERED_EMAIL_KEY, email],
        ]);
      } else {
        await AsyncStorage.multiRemove([REMEMBER_ME_KEY, REMEMBERED_EMAIL_KEY]);
      }

      router.replace("/(tabs)");
    } else {
      setLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AnimatedBackground colors={colors} />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={platformUtils.getKeyboardBehavior()}
        keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.innerContent}>
              <Animated.View
                entering={FadeInDown.delay(100).duration(600).springify()}
                style={styles.headerContainer}
              >
                <Typography variant="h1" style={styles.title} color={colors.text}>
                  {t("home.welcome")}
                </Typography>
                <Typography variant="body" style={styles.subtitle} color={colors.textSecondary}>
                  {t("auth.login")}
                </Typography>
              </Animated.View>

              {error ? (
                <Animated.View
                  entering={FadeInDown.duration(400)}
                  style={[
                    styles.errorContainer,
                    {
                      backgroundColor: colors.error + "15",
                      borderColor: colors.error + "40",
                    },
                  ]}
                >
                  <Typography variant="caption" color={colors.error} style={styles.errorText}>
                    {error}
                  </Typography>
                </Animated.View>
              ) : null}

              <Animated.View entering={FadeInDown.delay(200).duration(600).springify()}>
                <Card
                  style={[
                    styles.formCard,
                    {
                      shadowColor: colors.text,
                      backgroundColor: colors.surface,
                    },
                  ]}
                >
                  <View style={styles.inputGroup}>
                    <Typography variant="label" style={styles.label} color={colors.text}>
                      {t("auth.email")}
                    </Typography>
                    <View
                      style={[
                        styles.inputContainer,
                        {
                          backgroundColor: colors.background,
                          borderColor: emailError
                            ? colors.error
                            : focusedField === "email"
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      <Mail
                        size={20}
                        color={
                          focusedField === "email" ? colors.primary : colors.textSecondary
                        }
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[styles.inputField, { color: colors.text }]}
                        placeholder="Enter your email"
                        placeholderTextColor={colors.textSecondary + "80"}
                        value={email}
                        onChangeText={(text) => {
                          setEmail(text);
                          if (emailError) validateEmail(text);
                        }}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        onFocus={() => setFocusedField("email")}
                        onBlur={() => {
                          setFocusedField(null);
                          validateEmail(email);
                        }}
                      />
                    </View>
                    {emailError ? (
                      <Typography variant="caption" color={colors.error} style={styles.fieldErrorText}>
                        {emailError}
                      </Typography>
                    ) : null}
                  </View>

                  <View style={styles.inputGroup}>
                    <Typography variant="label" style={styles.label} color={colors.text}>
                      {t("auth.password")}
                    </Typography>
                    <View
                      style={[
                        styles.inputContainer,
                        {
                          backgroundColor: colors.background,
                          borderColor: passwordError
                            ? colors.error
                            : focusedField === "password"
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      <Lock
                        size={20}
                        color={
                          focusedField === "password" ? colors.primary : colors.textSecondary
                        }
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[styles.inputField, { color: colors.text }]}
                        placeholder="Enter your password"
                        placeholderTextColor={colors.textSecondary + "80"}
                        value={password}
                        onChangeText={(text) => {
                          setPassword(text);
                          if (passwordError) validatePassword(text);
                        }}
                        secureTextEntry={!showPassword}
                        onFocus={() => setFocusedField("password")}
                        onBlur={() => {
                          setFocusedField(null);
                          validatePassword(password);
                        }}
                      />
                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowPassword(!showPassword)}
                        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                      >
                        {showPassword ? (
                          <EyeOff size={20} color={colors.textSecondary} />
                        ) : (
                          <Eye size={20} color={colors.textSecondary} />
                        )}
                      </TouchableOpacity>
                    </View>
                    {passwordError ? (
                      <Typography variant="caption" color={colors.error} style={styles.fieldErrorText}>
                        {passwordError}
                      </Typography>
                    ) : null}
                  </View>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.checkboxWrapper}
                      activeOpacity={0.7}
                      onPress={() => setRememberMe(!rememberMe)}
                    >
                      <Animated.View
                        style={[
                          styles.checkbox,
                          {
                            backgroundColor: rememberMe ? colors.primary : "transparent",
                            borderColor: rememberMe ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        {rememberMe && <Check size={14} color="#FFFFFF" />}
                      </Animated.View>
                      <Typography variant="body" color={colors.text} style={styles.checkboxLabel}>
                        {t("auth.rememberMe")}
                      </Typography>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => router.push("/forgot-password")}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Typography variant="body" color={colors.primary} style={styles.forgotText}>
                        {t("auth.forgotPassword")}
                      </Typography>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      {
                        backgroundColor: colors.primary,
                        shadowColor: colors.primary,
                      },
                    ]}
                    onPress={handleLogin}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Typography variant="label" style={styles.submitButtonText}>
                        {t("auth.login")}
                      </Typography>
                    )}
                  </TouchableOpacity>
                </Card>
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(300).duration(600)}
                style={styles.footer}
              >
                <Typography variant="body" color={colors.textSecondary}>
                  {t("auth.noAccount")}{" "}
                </Typography>
                <TouchableOpacity onPress={() => router.push("/signup")}>
                  <Typography variant="label" color={colors.primary} style={styles.signupText}>
                    {t("auth.signup")}
                  </Typography>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  innerContent: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  headerContainer: {
    marginBottom: 40,
    alignItems: "center",
  },
  title: {
    marginBottom: 12,
    textAlign: "center",
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    textAlign: "center",
    fontSize: 16,
    opacity: 0.8,
  },
  errorContainer: {
    padding: 14,
    marginBottom: 24,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    textAlign: "center",
    fontWeight: "600",
  },
  formCard: {
    paddingHorizontal: 28,
    paddingVertical: 32,
    borderRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    marginBottom: 10,
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 4,
    opacity: 0.9,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    height: 60,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 14,
  },
  inputField: {
    flex: 1,
    fontSize: 16,
    height: "100%",
    fontWeight: "500",
  },
  eyeButton: {
    padding: 8,
  },
  fieldErrorText: {
    marginTop: 8,
    marginLeft: 4,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 32,
  },
  checkboxWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  forgotText: {
    fontWeight: "600",
    fontSize: 15,
  },
  submitButton: {
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 36,
    paddingBottom: 20,
  },
  signupText: {
    fontWeight: "800",
    fontSize: 15,
  },
});