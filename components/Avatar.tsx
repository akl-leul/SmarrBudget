import React from 'react';
import { Image, View, Text } from 'react-native';
import { User } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

interface AvatarProps {
  uri: string | null | undefined;
  size?: number;
  style?: any;
  showInitials?: boolean;
}

export function Avatar({ uri, size = 40, style, showInitials = true }: AvatarProps) {
  const { colors } = useTheme();
  const { profile, user } = useAuth();

  // Generate initials from username or email
  const getInitials = () => {
    if (profile?.username) {
      return profile.username
        .split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .slice(0, 2)
        .join('');
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  // Generate background color based on initials
  const getBackgroundColor = () => {
    const initials = getInitials();
    const colors = [
      '#92400E', // Brown-800
      '#B45309', // Amber-700
      '#D97706', // Amber-600
      '#F59E0B', // Amber-500
      '#78716C', // Stone-500
      '#A8A29E', // Stone-400
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.surface,
            borderWidth: 2,
            borderColor: colors.border,
          },
          style,
        ]}
      />
    );
  }

  if (showInitials && (profile?.username || user?.email)) {
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: getBackgroundColor(),
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 2,
            borderColor: colors.border,
          },
          style,
        ]}
      >
        <Text
          style={[
            {
              fontSize: size * 0.4,
              fontWeight: '700',
              color: '#FFFFFF',
              textAlign: 'center',
            },
          ]}
        >
          {getInitials()}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surface,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 2,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <User size={size * 0.5} color={colors.textSecondary} />
    </View>
  );
}
