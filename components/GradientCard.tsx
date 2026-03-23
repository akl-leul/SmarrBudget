import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/contexts/ThemeContext';

interface GradientCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  colors?: [string, string];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export function GradientCard({
  children,
  style,
  colors,
  start,
  end,
}: GradientCardProps) {
  const { colors: themeColors } = useTheme();

  const gradientColors: [string, string] = colors || [themeColors.gradientStart, themeColors.gradientEnd];

  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={gradientColors}
        start={start || { x: 0, y: 0 }}
        end={end || { x: 1, y: 1 }}
        style={styles.gradient}
      >
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 6,
  },
  gradient: {
    flex: 1,
    padding: 20,
  },
});
