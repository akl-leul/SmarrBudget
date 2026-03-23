import React from 'react';
import { View, Image, StyleSheet, ViewStyle } from 'react-native';
import { User } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { VerifiedBadge } from './VerifiedBadge';

interface UserAvatarProps {
  avatarUrl?: string | null;
  size?: 'small' | 'medium' | 'large' | 'xlarge';
  isVerified?: boolean;
  showVerifiedBadge?: boolean;
  style?: ViewStyle;
}

export function UserAvatar({
  avatarUrl,
  size = 'medium',
  isVerified = false,
  showVerifiedBadge = true,
  style,
}: UserAvatarProps) {
  const { colors } = useTheme();

  const sizeMap = {
    small: 32,
    medium: 48,
    large: 64,
    xlarge: 96,
  };

  const badgeSizeMap = {
    small: 'small' as const,
    medium: 'small' as const,
    large: 'medium' as const,
    xlarge: 'medium' as const,
  };

  const avatarSize = sizeMap[size];
  const badgeSize = badgeSizeMap[size];
  const borderRadius = avatarSize / 2;

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.avatarContainer,
          {
            width: avatarSize,
            height: avatarSize,
            borderRadius,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={[
              styles.avatar,
              { width: avatarSize, height: avatarSize, borderRadius },
            ]}
          />
        ) : (
          <User size={avatarSize * 0.5} color={colors.textSecondary} />
        )}
      </View>
      {isVerified && showVerifiedBadge && (
        <View style={styles.badgeContainer}>
          <VerifiedBadge size={badgeSize} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  avatarContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  avatar: {
    resizeMode: 'cover',
  },
  badgeContainer: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 2,
  },
});
