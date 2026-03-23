// app/index.tsx
import { AppSplashScreen } from "@/components/AppSplashScreen";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function IndexScreen() {
  const { session, loading } = useAuth();
  const { colors } = useTheme();
  const [splashReady, setSplashReady] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const hasSeenOnboarding =
          await AsyncStorage.getItem("hasSeenOnboarding");

        if (!session) {
          // User not signed in, go to login
          router.replace("/login");
        } else if (hasSeenOnboarding !== "true") {
          // First time user, show onboarding
          router.replace("/welcome-onboarding");
        } else {
          // User signed in and has seen onboarding, go to main app
          router.replace("/(tabs)");
        }
      } catch (error) {
        console.error("Error checking onboarding status:", error);
        // Fallback to login
        router.replace("/login");
      }
    };

    if (splashReady && !loading) {
      checkOnboarding();
    }
  }, [splashReady, loading, session]);

  if (!splashReady || loading) {
    return <AppSplashScreen onReady={() => setSplashReady(true)} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
