// app/set-app-lock.tsx
import { useAppLock } from '@/contexts/AppLockContext';
import { useTheme } from '@/contexts/ThemeContext';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import PatternLock from '@/components/PatternLock';

type LockType = 'password' | 'pin' | 'pattern' | 'biometric';

interface LockOption {
  type: LockType;
  title: string;
  description: string;
  icon: string;
}

export default function SetAppLockScreen() {
  const { setLock, enableBiometric } = useAppLock();
  const { colors } = useTheme();
  const [selectedType, setSelectedType] = useState<LockType>('pin');
  const [credential, setCredential] = useState('');
  const [confirmCredential, setConfirmCredential] = useState('');
  const [pattern, setPattern] = useState('');
  const [confirmPattern, setConfirmPattern] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [showPatternInput, setShowPatternInput] = useState(false);

  React.useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const LocalAuthentication = require('expo-local-authentication');
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricSupported(hasHardware && isEnrolled);
    } catch (error) {
      console.error('Error checking biometric support:', error);
    }
  };

  const lockOptions: LockOption[] = [
    { type: 'pin', title: 'PIN', description: 'Use a 4-digit PIN', icon: '🔢' },
    { type: 'password', title: 'Password', description: 'Use a strong password', icon: '🔑' },
    { type: 'pattern', title: 'Pattern', description: 'Draw a pattern', icon: '📱' },
  ];

  if (biometricSupported) {
    lockOptions.push({ type: 'biometric', title: 'Biometric', description: 'Use fingerprint or face', icon: '👆' });
  }

  const handleSetup = async () => {
    if (selectedType === 'biometric') {
      setIsLoading(true);
      try {
        const success = await enableBiometric();
        if (success) {
          Alert.alert('Success', 'Biometric lock enabled successfully');
          router.replace('/(tabs)');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to enable biometric');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (selectedType === 'pattern') {
      if (!pattern) {
        Alert.alert('Error', 'Please draw a pattern');
        return;
      }
      if (pattern !== confirmPattern) {
        Alert.alert('Error', 'Patterns do not match');
        return;
      }
      if (pattern.split('-').length < 4) {
        Alert.alert('Error', 'Pattern must connect at least 4 dots');
        return;
      }
    } else {
      if (!credential) {
        Alert.alert('Error', 'Please enter a credential');
        return;
      }
      if (credential !== confirmCredential) {
        Alert.alert('Error', 'Credentials do not match');
        return;
      }
      if (selectedType === 'pin' && credential.length !== 4) {
        Alert.alert('Error', 'PIN must be 4 digits');
        return;
      }
    }

   setIsLoading(true);
  try {
    const success = await setLock(selectedType, selectedType === 'pattern' ? pattern : credential);
    if (success) {
      Alert.alert(
        'Success', 
        'App lock has been set up successfully',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to main app after setting up lock
              router.replace('/(tabs)');
            }
          }
        ]
      );
    } else {
      Alert.alert('Error', 'Failed to set up app lock');
    }
  } catch (error) {
    Alert.alert('Error', 'Failed to set up app lock');
  } finally {
    setIsLoading(false);
  }
};

  const renderInput = () => {
    if (selectedType === 'biometric') {
      return (
        <View style={[styles.biometricInfo, { backgroundColor: colors.card }]}>
          <Text style={[styles.biometricInfoText, { color: colors.text }]}>
            You'll be prompted to authenticate with your fingerprint or face
          </Text>
        </View>
      );
    }

    if (selectedType === 'pattern') {
      return (
        <View style={styles.patternContainer}>
          {!showPatternInput ? (
            <TouchableOpacity
              style={[styles.patternButton, { backgroundColor: colors.card }]}
              onPress={() => setShowPatternInput(true)}
            >
              <Text style={[styles.patternButtonText, { color: colors.text }]}>
                Draw Pattern
              </Text>
            </TouchableOpacity>
          ) : (
            <View>
              <Text style={[styles.patternTitle, { color: colors.text }]}>
                Draw Pattern
              </Text>
              <PatternLock
                onPatternComplete={(p) => {
                  if (!pattern) {
                    setPattern(p);
                    setShowPatternInput(false);
                    Alert.alert('Pattern Set', 'Please draw the pattern again to confirm');
                  } else {
                    setConfirmPattern(p);
                    setShowPatternInput(false);
                  }
                }}
                showPattern={!!pattern}
                pattern={pattern}
              />
              {pattern && (
                <TouchableOpacity
                  style={[styles.clearButton, { borderColor: colors.border }]}
                  onPress={() => {
                    setPattern('');
                    setConfirmPattern('');
                  }}
                >
                  <Text style={[styles.clearButtonText, { color: colors.text }]}>
                    Clear Pattern
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      );
    }

    return (
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, { 
            backgroundColor: colors.card,
            borderColor: colors.border,
            color: colors.text
          }]}
          placeholder={`Enter ${selectedType === 'pin' ? '4-digit PIN' : selectedType}`}
          placeholderTextColor={colors.text + '80'}
          value={credential}
          onChangeText={setCredential}
          secureTextEntry
          keyboardType={selectedType === 'pin' ? 'numeric' : 'default'}
          maxLength={selectedType === 'pin' ? 4 : undefined}
        />
        <TextInput
          style={[styles.input, { 
            backgroundColor: colors.card,
            borderColor: colors.border,
            color: colors.text
          }]}
          placeholder={`Confirm ${selectedType === 'pin' ? 'PIN' : selectedType}`}
          placeholderTextColor={colors.text + '80'}
          value={confirmCredential}
          onChangeText={setConfirmCredential}
          secureTextEntry
          keyboardType={selectedType === 'pin' ? 'numeric' : 'default'}
          maxLength={selectedType === 'pin' ? 4 : undefined}
        />
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Set App Lock</Text>
      <Text style={[styles.subtitle, { color: colors.text + '80' }]}>
        Choose a security method to protect your app
      </Text>

      <View style={styles.optionsContainer}>
        {lockOptions.map((option) => (
          <TouchableOpacity
            key={option.type}
            style={[
              styles.option,
              { 
                backgroundColor: selectedType === option.type ? colors.primary + '20' : colors.card,
                borderColor: selectedType === option.type ? colors.primary : colors.border
              }
            ]}
            onPress={() => {
              setSelectedType(option.type);
              setPattern('');
              setConfirmPattern('');
              setCredential('');
              setConfirmCredential('');
              setShowPatternInput(false);
            }}
          >
            <Text style={styles.icon}>{option.icon}</Text>
            <View style={styles.optionContent}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>
                {option.title}
              </Text>
              <Text style={[styles.optionDescription, { color: colors.text + '80' }]}>
                {option.description}
              </Text>
            </View>
            {selectedType === option.type && (
              <View style={[styles.checkmark, { backgroundColor: colors.primary }]}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {renderInput()}

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.cancelButton, { borderColor: colors.border }]}
          onPress={() => router.back()}
        >
          <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.setupButton, { backgroundColor: colors.primary }]}
          onPress={handleSetup}
          disabled={isLoading}
        >
          <Text style={styles.setupButtonText}>
            {isLoading ? 'Setting up...' : 'Set Lock'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 40,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
  },
  optionsContainer: {
    marginBottom: 30,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  icon: {
    fontSize: 24,
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  biometricInfo: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  biometricInfoText: {
    fontSize: 14,
    textAlign: 'center',
  },
  
  
  
  
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  setupButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  setupButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
   patternContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  patternButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  patternButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  patternTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  clearButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 20,
    maxWidth: 300,
    width: '100%',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});