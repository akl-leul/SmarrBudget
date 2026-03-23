import React from "react";
import { Platform, View, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  margin?: number;
  shadow?: boolean;
}

export function Card({
  children,
  style,
  padding = 20,
  margin = 0,
  shadow = true,
}: CardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          padding,
          margin,
          ...(Platform.OS === "android" && {
            elevation: shadow ? 4 : 0,
          }),
          ...(Platform.OS === "web" &&
            shadow && {
              boxShadow: "0 4px 8px rgba(0,0,0,0.1)",
            }),
          ...(Platform.OS !== "android" &&
            Platform.OS !== "web" &&
            shadow && {
              shadowColor: colors.text,
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.15,
              shadowRadius: 3.84,
            }),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
  },
});
