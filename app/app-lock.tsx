// app/app-lock.tsx
import { useAppLock } from '@/contexts/AppLockContext';
import { useTheme } from '@/contexts/ThemeContext';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import PatternLock from '@/components/PatternLock';

export default function AppLockScreen() {
  const { unlock, lockType, biometricEnabled, enableBiometric } = useAppLock();
  const { colors } = useTheme();
  const [credential, setCredential] = useState('');
  const [pattern, setPattern] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPatternInput, setShowPatternInput] = useState(false);

  const handleUnlock = async () => {
    if (lockType === 'pattern') {
      if (!pattern) {
        Alert.alert('Error', 'Please draw your pattern');
        return;
      }
      setIsLoading(true);
      try {
        const success = await unlock(pattern);
        if (success) {
          router.replace('/(tabs)');
        } else {
          Alert.alert('Error', 'Invalid pattern');
          setPattern('');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to unlock');
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!credential) {
        Alert.alert('Error', 'Please enter your credential');
        return;
      }
      setIsLoading(true);
      try {
        const success = await unlock(credential);
        if (success) {
          router.replace('/(tabs)');
        } else {
          Alert.alert('Error', 'Invalid credential');
          setCredential('');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to unlock');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleBiometricUnlock = async () => {
    if (biometricEnabled) {
      setIsLoading(true);
      try {
        const success = await enableBiometric();
        if (success) {
          router.replace('/(tabs)');
        }
      } catch (error) {
        console.error('Biometric unlock failed:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const getPlaceholder = () => {
    switch (lockType) {
      case 'pin':
        return 'Enter PIN';
      case 'password':
        return 'Enter Password';
      default:
        return 'Enter Credential';
    }
  };

  const getKeyboardType = () => {
    return lockType === 'pin' ? 'numeric' : 'default';
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Unlock App</Text>
        
        {lockType === 'pattern' ? (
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
                <PatternLock
                  onPatternComplete={(p) => {
                    setPattern(p);
                    setShowPatternInput(false);
                    handleUnlock();
                  }}
                />
              </View>
            )}
          </View>
        ) : (
          <>
            <TextInput
              style={[styles.input, { 
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text
              }]}
              placeholder={getPlaceholder()}
              placeholderTextColor={colors.text + '80'}
              value={credential}
              onChangeText={setCredential}
              secureTextEntry
              keyboardType={getKeyboardType()}
              maxLength={lockType === 'pin' ? 4 : undefined}
            />

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleUnlock}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Unlock</Text>
            </TouchableOpacity>
          </>
        )}

        {biometricEnabled && (
          <TouchableOpacity
            style={[styles.biometricButton, { backgroundColor: colors.card }]}
            onPress={handleBiometricUnlock}
            disabled={isLoading}
          >
            <Text style={[styles.biometricButtonText, { color: colors.text }]}>
              Use Biometric
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    maxWidth: 300,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  biometricButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  biometricButtonText: {
    fontSize: 16,
    fontWeight: '500',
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
});