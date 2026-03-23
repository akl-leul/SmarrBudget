import React from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Typography } from '@/components/Typography';
import { Card } from '@/components/Card';
import { X } from 'lucide-react-native';

interface WelcomeMessage {
  id: string;
  image_url: string;
  title: string;
  message: string;
  button_text: string;
  button_link: string;
}

interface WelcomeModalProps {
  visible: boolean;
  welcomeMessage: WelcomeMessage | null;
  onClose: () => void;
  onNavigate: (link: string) => void;
}

export function WelcomeModal({
  visible,
  welcomeMessage,
  onClose,
  onNavigate,
}: WelcomeModalProps) {
  const { colors } = useTheme();

  if (!welcomeMessage) return null;

  const handleButtonPress = () => {
    const link = welcomeMessage.button_link;
    
    // Check if it's an external link
    if (link.startsWith('http://') || link.startsWith('https://')) {
      Linking.openURL(link);
    } else {
      // Internal navigation
      onNavigate(link);
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <Card style={styles.card}>
            {/* Close Button */}
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.background }]}
              onPress={onClose}
            >
              <X size={20} color={colors.text} />
            </TouchableOpacity>

            {/* Welcome Image */}
            <Image
              source={{ uri: welcomeMessage.image_url }}
              style={styles.image}
              resizeMode="cover"
            />

            {/* Content */}
            <View style={styles.content}>
              {/* Title */}
              <Typography
                variant="h2"
                style={styles.title}
                color={colors.text}
              >
                {welcomeMessage.title}
              </Typography>

              {/* Message */}
              <Typography
                variant="body"
                style={styles.message}
                color={colors.textSecondary}
              >
                {welcomeMessage.message}
              </Typography>

              {/* Action Button */}
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.primary }]}
                onPress={handleButtonPress}
              >
                <Typography
                  variant="body"
                  style={styles.buttonText}
                  color="#FFFFFF"
                >
                  {welcomeMessage.button_text}
                </Typography>
              </TouchableOpacity>
            </View>
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 500,
  },
  card: {
    padding: 0,
    borderRadius: 20,
    overflow: 'hidden',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  image: {
    width: '100%',
    height: 250,
  },
  content: {
    padding: 24,
  },
  title: {
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    fontWeight: '600',
  },
});
