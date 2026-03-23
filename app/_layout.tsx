import AppLockWrapper from "@/components/AppLockWrapper";
import { AppLockProvider } from "@/contexts/AppLockContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CategoryProvider } from "@/contexts/CategoryContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { NewsArticleProvider } from "@/contexts/NewsArticleContext";
import { OfflineProvider } from "@/contexts/OfflineContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { LogBox } from "react-native";
import { useFrameworkReady } from "../hooks/UseFrameworkReady";

export default function RootLayout() {
  useFrameworkReady();

  // Suppress known library warnings and external errors
  useEffect(() => {
    LogBox.ignoreLogs([
      "props.pointerEvents is deprecated",
      "Blocked aria-hidden",
      "Failed to fetch",
      "ERR_CONNECTION_TIMED_OUT",
      "expo-notifications",
      "Android Push notifications",
      "not fully supported in Expo Go",
      "Listening to push token changes",
      "shadow*",
    ]);
  }, []);

  return (
    <LanguageProvider>
      <ThemeProvider>
        <OfflineProvider>
          <AuthProvider>
            <AppLockProvider>
              <AppLockWrapper>
                <CategoryProvider>
                  <CurrencyProvider>
                    <NewsArticleProvider>
                      <Stack screenOptions={{ headerShown: false }}>
                        <Stack.Screen name="index" />
                        <Stack.Screen name="welcome-onboarding" />
                        <Stack.Screen name="login" />
                        <Stack.Screen name="signup" />
                        <Stack.Screen name="verify-email" />
                        <Stack.Screen name="profile-setup" />
                        <Stack.Screen name="onboarding" />
                        <Stack.Screen name="profile" />
                        <Stack.Screen name="settings" />
                        <Stack.Screen name="account" />
                        <Stack.Screen name="change-password" />
                        <Stack.Screen name="financial-news" />
                        <Stack.Screen name="news-article" />
                        <Stack.Screen name="set-app-lock" />
                        <Stack.Screen name="app-lock" />
                        <Stack.Screen name="app-lock-settings" />
                        <Stack.Screen name="forgot-password" />
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen name="+not-found" />
                      </Stack>
                      <StatusBar style="auto" />
                    </NewsArticleProvider>
                  </CurrencyProvider>
                </CategoryProvider>
              </AppLockWrapper>
            </AppLockProvider>
          </AuthProvider>
        </OfflineProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
