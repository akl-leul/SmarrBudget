// app/(tabs)/settings/app-lock-settings.tsx
import { useAppLock } from '@/contexts/AppLockContext';
import { useTheme } from '@/contexts/ThemeContext';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

export default function AppLockSettingsScreen() {
  const { 
    lockType, 
    biometricEnabled, 
    removeLock, 
    enableBiometric, 
    disableBiometric,
    changeLock 
  } = useAppLock();
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(false);

  const handleRemoveLock = () => {
    Alert.alert(
      'Remove App Lock',
      'Are you sure you want to remove the app lock? This will make your app less secure.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              await removeLock();
              Alert.alert('Success', 'App lock has been removed');
            } catch (error) {
              Alert.alert('Error', 'Failed to remove app lock');
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleBiometricToggle = async (value: boolean) => {
    setIsLoading(true);
    try {
      if (value) {
        const success = await enableBiometric();
        if (success) {
          Alert.alert('Success', 'Biometric authentication enabled');
        }
      } else {
        await disableBiometric();
        Alert.alert('Success', 'Biometric authentication disabled');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update biometric settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangeLock = () => {
    router.push('/set-app-lock');
  };

  const getLockTypeDisplay = () => {
    switch (lockType) {
      case 'pin':
        return 'PIN';
      case 'password':
        return 'Password';
      case 'pattern':
        return 'Pattern';
      case 'biometric':
        return 'Biometric';
      default:
        return 'None';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Current Lock Method</Text>
        <View style={[styles.currentLock, { backgroundColor: colors.card }]}>
          <Text style={[styles.currentLockText, { color: colors.text }]}>
            {getLockTypeDisplay()}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Biometric Authentication</Text>
        <View style={[styles.settingRow, { backgroundColor: colors.card }]}>
          <Text style={[styles.settingText, { color: colors.text }]}>
            Use fingerprint or face ID
          </Text>
          <Switch
            value={biometricEnabled}
            onValueChange={handleBiometricToggle}
            disabled={isLoading}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Actions</Text>
        
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.card }]}
          onPress={handleChangeLock}
        >
          <Text style={[styles.actionButtonText, { color: colors.primary }]}>
            Change Lock Method
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.removeButton, { backgroundColor: colors.card }]}
          onPress={handleRemoveLock}
          disabled={isLoading}
        >
          <Text style={[styles.actionButtonText, styles.removeButtonText]}>
            Remove App Lock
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
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  currentLock: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  currentLockText: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  settingText: {
    fontSize: 16,
  },
  actionButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  removeButton: {
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  removeButtonText: {
    color: '#FF3B30',
  },
});