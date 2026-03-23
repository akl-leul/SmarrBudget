// components/AppLockWrapper.tsx
import { useAppLock } from "@/contexts/AppLockContext";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter, usePathname } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";

interface AppLockWrapperProps {
  children: React.ReactNode;
}

export default function AppLockWrapper({ children }: AppLockWrapperProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const {
    isLocked,
    lockType,
    isLoading: lockLoading,
    checkLockStatus,
    lockStatus,
  } = useAppLock();

  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [showSetupPrompt, setShowSetupPrompt] = useState(false);

  // Check auth and lock status
  useEffect(() => {
    // Only proceed if auth is not loading
    if (!authLoading) {
      if (user) {
        // User is authenticated, check app lock status
        checkLockStatus().finally(() => {
          setInitialCheckDone(true);
        });
      } else {
        // User is not authenticated, mark initial check done to allow auth flow
        setInitialCheckDone(true);
        // Clear app lock related states if user logs out
        if (lockType !== "none") {
          // You might want to remove lock credentials here or let the user re-set them
          // on next login. For simplicity, we'll just not show the lock screen
          // if there's no authenticated user.
        }
      }
    }
  }, [
    authLoading,
    user,
    checkLockStatus,
    lockType,
    setInitialCheckDone,
    pathname,
  ]);

  // Handle navigation based on auth and lock status
  useEffect(() => {
    // Wait until both authentication and initial app lock status checks are complete
    if (!initialCheckDone) return;

    const currentRoute = pathname;
    const isOnLockSetupScreen = currentRoute.includes("/set-app-lock");
    const isOnAppLockScreen = currentRoute.includes("/app-lock");
    const isOnAuthRelatedScreen =
      currentRoute.includes("/login") ||
      currentRoute.includes("/signup") ||
      currentRoute.includes("/forgot-password") ||
      currentRoute.includes("/index") ||
      currentRoute === "/"; // Include base path for initial app load

    if (!user) {
      // User is not authenticated
      if (!isOnAuthRelatedScreen) {
        // If not on an auth-related screen, redirect to login
        router.replace("/login");
      }
      return; // Let AuthProvider handle navigation on auth-related screens
    }

    // User is authenticated
    if (
      lockStatus === "setup_required" &&
      !isOnLockSetupScreen &&
      !showSetupPrompt
    ) {
      // App lock setup is required, and not currently on the setup screen
      // Prompt the user to set up an app lock
      setShowSetupPrompt(true); // Prevent re-alerting
      Alert.alert(
        "Set Up App Lock",
        "For your security, please set up an app lock to protect your financial data.",
        [
          {
            text: "Set Up Now",
            onPress: () => router.replace("/set-app-lock"), // Redirect to setup screen
            style: "default",
          },
        ],
        { cancelable: false }, // User must set up an app lock
      );
    } else if (
      isLocked &&
      lockType !== "none" &&
      !isOnAppLockScreen &&
      !isOnLockSetupScreen
    ) {
      // App is locked, and not currently on the app lock screen or setup screen
      // Redirect to the app lock screen
      router.replace("/app-lock");
    } else if (
      !isLocked &&
      lockStatus === "unlocked" &&
      (isOnAppLockScreen || isOnLockSetupScreen)
    ) {
      // App is unlocked (or lock removed) and user is on a lock-related screen
      // Navigate them to the main application tabs
      router.replace("/(tabs)");
    }
  }, [
    lockStatus,
    isLocked,
    lockType,
    initialCheckDone,
    showSetupPrompt,
    router,
    user,
    setShowSetupPrompt,
    pathname,
  ]);

  const combinedLoading = authLoading || !initialCheckDone || lockLoading;

  if (combinedLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#fff',
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const currentRoute = pathname;
  const isOnLockOrSetupScreen =
    currentRoute.includes("/app-lock") || currentRoute.includes("/set-app-lock");

  if (user && isLocked && lockType !== "none" && !isOnLockOrSetupScreen) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#fff',
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <>{children}</>;
}
