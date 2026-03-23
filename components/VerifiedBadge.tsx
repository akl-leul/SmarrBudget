import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { CheckCircle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Typography } from './Typography';

interface VerifiedBadgeProps {
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  style?: ViewStyle;
}

export function VerifiedBadge({ 
  size = 'medium', 
  showLabel = false,
  style 
}: VerifiedBadgeProps) {
  const { colors } = useTheme();

  const iconSizes = {
    small: 16,
    medium: 20,
    large: 24,
  };

  const iconSize = iconSizes[size];
  const badgeColor = '#3B82F6'; // Blue verification badge

  if (showLabel) {
    return (
      <View style={[styles.container, style]}>
        <CheckCircle size={iconSize} color={badgeColor} fill={badgeColor} />
        <Typography 
          variant="caption" 
          color={badgeColor}
          style={styles.label}
        >
          Verified
        </Typography>
      </View>
    );
  }

  return (
    <View style={[styles.iconOnly, style]}>
      <CheckCircle size={iconSize} color={badgeColor} fill={badgeColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconOnly: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontWeight: '600',
  },
});
