/**
 * Component for displaying and managing API version information
 */

import { Colors } from '@/constants/theme';
import { useApiVersion } from '@/hooks/useApiVersion';
import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ApiVersionDisplayProps {
  showUpdateButton?: boolean;
  compact?: boolean;
}

export function ApiVersionDisplay({ 
  showUpdateButton = false, 
  compact = false 
}: ApiVersionDisplayProps) {
  const { 
    currentVersion, 
    versionInfo, 
    isChecking, 
    lastCheckResult, 
    checkForUpdates 
  } = useApiVersion();

  const handleCheckForUpdates = async () => {
    try {
      const result = await checkForUpdates();
      
      if (result.needsUpdate) {
        Alert.alert(
          'API Update Available',
          `A new API version (${result.latest}) is available. Current: ${result.current}`,
          [{ text: 'OK' }]
        );
      } else if (result.isCompatible) {
        Alert.alert(
          'API Version',
          `You are using the latest compatible version: ${result.current}`
        );
      } else {
        Alert.alert(
          'API Version Warning',
          `Your API version (${result.current}) may not be fully supported. Latest: ${result.latest}`,
          [{ text: 'OK', style: 'destructive' }]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to check for API updates');
    }
  };

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <Text style={[styles.compactText, { color: Colors.light.text }]}>
          API: {currentVersion}
        </Text>
        {!versionInfo.isCompatible && (
          <Text style={[styles.warningText, { color: '#ff6b6b' }]}>
            ⚠️
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.versionInfo}>
        <Text style={[styles.label, { color: Colors.light.text }]}>
          Current API Version:
        </Text>
        <Text style={[
          styles.version, 
          { 
            color: versionInfo.isCompatible ? Colors.light.tint : '#ff6b6b' 
          }
        ]}>
          {currentVersion}
        </Text>
        {!versionInfo.isCompatible && (
          <Text style={[styles.warning, { color: '#ff6b6b' }]}>
            Version may not be fully supported
          </Text>
        )}
      </View>

      {lastCheckResult && (
        <View style={styles.lastCheck}>
          <Text style={[styles.lastCheckText, { color: Colors.light.icon }]}>
            Latest version: {lastCheckResult.latest}
          </Text>
          {lastCheckResult.needsUpdate && (
            <Text style={[styles.updateAvailable, { color: '#4CAF50' }]}>
              Update available
            </Text>
          )}
        </View>
      )}

      {showUpdateButton && (
        <TouchableOpacity
          style={[styles.checkButton, { backgroundColor: Colors.light.tint }]}
          onPress={handleCheckForUpdates}
          disabled={isChecking}
        >
          <Text style={styles.checkButtonText}>
            {isChecking ? 'Checking...' : 'Check for Updates'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginVertical: 8,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  versionInfo: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  version: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  warning: {
    fontSize: 12,
    marginTop: 4,
  },
  compactText: {
    fontSize: 12,
    fontWeight: '500',
  },
  warningText: {
    fontSize: 12,
  },
  lastCheck: {
    marginBottom: 12,
  },
  lastCheckText: {
    fontSize: 12,
  },
  updateAvailable: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  checkButton: {
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  checkButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});
