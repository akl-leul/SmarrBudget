import React from "react";
import { Text, StyleSheet, TextStyle } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";

interface TypographyProps {
  children: React.ReactNode;
  variant?: "h1" | "h2" | "h3" | "body" | "caption" | "label";
  color?: string;
  style?: TextStyle;
  numberOfLines?: number;
}

export function Typography({
  children,
  variant = "body",
  color,
  style,
  numberOfLines,
}: TypographyProps) {
  const { colors } = useTheme();

  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case "h1":
        return {
          fontSize: 32,
          fontWeight: "800" as const,
          lineHeight: 40,
          letterSpacing: -0.5,
        };
      case "h2":
        return {
          fontSize: 24,
          fontWeight: "700" as const,
          lineHeight: 32,
          letterSpacing: -0.25,
        };
      case "h3":
        return {
          fontSize: 20,
          fontWeight: "700" as const,
          lineHeight: 28,
        };
      case "body":
        return {
          fontSize: 16,
          fontWeight: "400" as const,
          lineHeight: 24,
        };
      case "caption":
        return {
          fontSize: 14,
          fontWeight: "500" as const,
          lineHeight: 20,
        };
      case "label":
        return {
          fontSize: 12,
          fontWeight: "600" as const,
          lineHeight: 16,
          textTransform: "uppercase" as const,
        };
      default:
        return {};
    }
  };

  return (
    <Text
      style={[
        styles.text,
        getVariantStyle(),
        {
          color: color || colors.text,
        },
        style,
      ]}
      numberOfLines={numberOfLines}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    textAlign: "left",
  },
});
