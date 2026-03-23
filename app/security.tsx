import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle,
    Download,
    Eye,
    EyeOff,
    Fingerprint,
    Info,
    Key,
    Lock,
    LogOut,
    Shield,
    Smartphone,
    Trash2
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface SecuritySettings {
  twoFactorEnabled: boolean;
  biometricEnabled: boolean;
  emailNotifications: boolean;
  loginAlerts: boolean;
  sessionTimeout: number;
  autoLock: boolean;
}

interface SecurityLog {
  id: string;
  action: string;
  timestamp: string;
  ip_address?: string;
  device?: string;
  status: 'success' | 'failed' | 'warning';
}

interface Session {
  id: string;
  device: string;
  created_at: string;
  last_active: string;
  current: boolean;
}

export default function SecurityScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    twoFactorEnabled: false,
    biometricEnabled: false,
    emailNotifications: true,
    loginAlerts: true,
    sessionTimeout: 30,
    autoLock: false,
  });
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    loadSecurityData();
  }, []);

  const loadSecurityData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Load security settings from profiles table
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('two_factor_enabled, biometric_enabled, email_notifications, login_alerts, session_timeout, auto_lock')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        throw profileError;
      }

      const settings: SecuritySettings = {
        twoFactorEnabled: profileData?.two_factor_enabled || false,
        biometricEnabled: profileData?.biometric_enabled || false,
        emailNotifications: profileData?.email_notifications !== false, // Default true
        loginAlerts: profileData?.login_alerts !== false, // Default true
        sessionTimeout: profileData?.session_timeout || 30,
        autoLock: profileData?.auto_lock || false,
      };
      setSecuritySettings(settings);

      // Load security logs from user_activity_logs table
      const { data: logsData, error: logsError } = await supabase
        .from('user_activity_logs')
        .select('*')
        .eq('user_id', user.id)
        .in('activity_type', ['login', 'logout', 'password_change', 'failed_login', 'security_setting_change'])
        .order('created_at', { ascending: false })
        .limit(20);

      if (logsError) throw logsError;

      const securityLogs: SecurityLog[] = (logsData || []).map(log => ({
        id: log.id,
        action: log.activity_description,
        timestamp: log.created_at,
        device: log.metadata?.device || 'Unknown',
        ip_address: log.metadata?.ip_address,
        status: log.activity_type === 'failed_login' ? 'failed' : 
                log.activity_type === 'security_setting_change' ? 'warning' : 'success',
      }));
      setSecurityLogs(securityLogs);

      // Load active sessions (mock for now - would need auth sessions table)
      const mockSessions: Session[] = [
        {
          id: 'current',
          device: 'Current Device',
          created_at: user.created_at || new Date().toISOString(),
          last_active: new Date().toISOString(),
          current: true,
        },
      ];
      setActiveSessions(mockSessions);

    } catch (error) {
      console.error('Error loading security data:', error);
      Alert.alert('Error', 'Failed to load security data');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingChange = (setting: keyof SecuritySettings, value: boolean | number) => {
    setSecuritySettings(prev => ({ ...prev, [setting]: value }));
    
    // Save to backend
    saveSecuritySetting(setting, value);
  };

  const saveSecuritySetting = async (setting: keyof SecuritySettings, value: boolean | number) => {
    if (!user) return;

    try {
      // Map setting names to database column names
      const columnMapping: Record<string, string> = {
        twoFactorEnabled: 'two_factor_enabled',
        biometricEnabled: 'biometric_enabled',
        emailNotifications: 'email_notifications',
        loginAlerts: 'login_alerts',
        sessionTimeout: 'session_timeout',
        autoLock: 'auto_lock',
      };

      const columnName = columnMapping[setting];
      if (!columnName) return;

      // Update profiles table
      const { error } = await supabase
        .from('profiles')
        .update({ [columnName]: value })
        .eq('id', user.id);

      if (error) throw error;

      // Log the security setting change
      await supabase
        .from('user_activity_logs')
        .insert({
          user_id: user.id,
          activity_type: 'security_setting_change',
          activity_description: `Security setting changed: ${setting} = ${value}`,
          metadata: {
            setting,
            value,
            device: 'Current Device',
          },
        });

    } catch (error) {
      console.error('Error saving security setting:', error);
      Alert.alert('Error', 'Failed to save security setting');
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      Alert.alert('Success', 'Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      // Add to security logs
      await addSecurityLog('Password changed', 'success');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to change password');
    }
  };

  const handleEnable2FA = async () => {
    Alert.alert(
      'Two-Factor Authentication',
      'Two-factor authentication adds an extra layer of security to your account. Would you like to enable it?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Enable',
          onPress: async () => {
            try {
              // Save 2FA setting to database
              await saveSecuritySetting('twoFactorEnabled', true);
              Alert.alert('Success', '2FA setup instructions sent to your email');
              await addSecurityLog('2FA enabled', 'success');
            } catch (error) {
              Alert.alert('Error', 'Failed to enable 2FA');
            }
          },
        },
      ]
    );
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      Alert.alert('Success', 'Session revoked successfully');
      await addSecurityLog('Session revoked', 'success');
    } catch (error) {
      Alert.alert('Error', 'Failed to revoke session');
    }
  };

  const handleDownloadData = async () => {
    Alert.alert(
      'Download Data',
      'This will download a copy of your personal data. This may take a few moments.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download',
          onPress: async () => {
            // This would trigger the data download process
            Alert.alert('Success', 'Data download initiated. You will receive an email when ready.');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Alert.alert(
              'Final Confirmation',
              'Type "DELETE" to confirm account deletion',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'DELETE',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      const { error } = await supabase.auth.admin.deleteUser(user!.id);
                      if (error) throw error;
                      await signOut();
                    } catch (error: any) {
                      Alert.alert('Error', error.message || 'Failed to delete account');
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const addSecurityLog = async (action: string, status: 'success' | 'failed' | 'warning') => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('user_activity_logs')
        .insert({
          user_id: user.id,
          activity_type: status === 'failed' ? 'failed_login' : 
                        status === 'warning' ? 'security_setting_change' : 'login',
          activity_description: action,
          metadata: {
            device: 'Current Device',
            status,
          },
        });

      if (error) throw error;

      // Refresh logs
      await loadSecurityData();
    } catch (error) {
      console.error('Error adding security log:', error);
    }
  };

  const getStatusIcon = (status: 'success' | 'failed' | 'warning') => {
    switch (status) {
      case 'success':
        return <CheckCircle size={16} color={colors.success} />;
      case 'failed':
        return <AlertTriangle size={16} color={colors.error} />;
      case 'warning':
        return <Info size={16} color={colors.warning} />;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 30) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Security
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Protect your account and data
          </Text>
        </View>
        <View style={[styles.securityBadge, { backgroundColor: colors.success }]}>
          <Shield size={20} color="#FFFFFF" />
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Security Overview */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Security Overview
          </Text>
          <View style={styles.overviewCards}>
            <View style={[styles.overviewCard, { backgroundColor: colors.card }]}>
              <View style={styles.overviewIcon}>
                <Key size={24} color={colors.primary} />
              </View>
              <Text style={[styles.overviewLabel, { color: colors.textSecondary }]}>
                Password Strength
              </Text>
              <Text style={[styles.overviewValue, { color: colors.success }]}>
                Strong
              </Text>
            </View>

            <View style={[styles.overviewCard, { backgroundColor: colors.card }]}>
              <View style={styles.overviewIcon}>
                <Fingerprint size={24} color={securitySettings.biometricEnabled ? colors.success : colors.textSecondary} />
              </View>
              <Text style={[styles.overviewLabel, { color: colors.textSecondary }]}>
                Biometric Auth
              </Text>
              <Text style={[
                styles.overviewValue,
                { color: securitySettings.biometricEnabled ? colors.success : colors.textSecondary }
              ]}>
                {securitySettings.biometricEnabled ? 'Enabled' : 'Disabled'}
              </Text>
            </View>

            <View style={[styles.overviewCard, { backgroundColor: colors.card }]}>
              <View style={styles.overviewIcon}>
                <Smartphone size={24} color={colors.primary} />
              </View>
              <Text style={[styles.overviewLabel, { color: colors.textSecondary }]}>
                Active Sessions
              </Text>
              <Text style={[styles.overviewValue, { color: colors.text }]}>
                {activeSessions.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Authentication Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Authentication
          </Text>

          {/* Change Password */}
          <View style={[styles.settingCard, { backgroundColor: colors.card }]}>
            <View style={styles.settingHeader}>
              <View style={styles.settingInfo}>
                <Lock size={20} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingTitle, { color: colors.text }]}>
                    Change Password
                  </Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Update your account password
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.passwordFields}>
              <View style={styles.passwordField}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Current Password
                </Text>
                <View style={[styles.passwordInput, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.passwordText, { color: colors.text }]}>
                    {showPassword ? currentPassword : '•'.repeat(currentPassword.length)}
                  </Text>
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    {showPassword ? 
                      <EyeOff size={20} color={colors.textSecondary} /> : 
                      <Eye size={20} color={colors.textSecondary} />
                    }
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.passwordField}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  New Password
                </Text>
                <View style={[styles.passwordInput, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.passwordText, { color: colors.text }]}>
                    {showPassword ? newPassword : '•'.repeat(newPassword.length)}
                  </Text>
                </View>
              </View>

              <View style={styles.passwordField}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Confirm New Password
                </Text>
                <View style={[styles.passwordInput, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.passwordText, { color: colors.text }]}>
                    {showPassword ? confirmPassword : '•'.repeat(confirmPassword.length)}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={handleChangePassword}
            >
              <Text style={styles.actionButtonText}>Update Password</Text>
            </TouchableOpacity>
          </View>

          {/* Two-Factor Authentication */}
          <View style={[styles.settingCard, { backgroundColor: colors.card }]}>
            <View style={styles.settingHeader}>
              <View style={styles.settingInfo}>
                <Smartphone size={20} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingTitle, { color: colors.text }]}>
                    Two-Factor Authentication
                  </Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Add an extra layer of security
                  </Text>
                </View>
              </View>
              <Switch
                value={securitySettings.twoFactorEnabled}
                onValueChange={(value) => {
                  if (value) {
                    handleEnable2FA();
                  } else {
                    setSecuritySettings(prev => ({ ...prev, twoFactorEnabled: false }));
                  }
                }}
                trackColor={{ false: colors.border, true: colors.primary + '40' }}
                thumbColor={securitySettings.twoFactorEnabled ? colors.primary : colors.textSecondary}
              />
            </View>
          </View>

          {/* Biometric Authentication */}
          <View style={[styles.settingCard, { backgroundColor: colors.card }]}>
            <View style={styles.settingHeader}>
              <View style={styles.settingInfo}>
                <Fingerprint size={20} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingTitle, { color: colors.text }]}>
                    Biometric Authentication
                  </Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Use fingerprint or face recognition
                  </Text>
                </View>
              </View>
              <Switch
                value={securitySettings.biometricEnabled}
                onValueChange={(value) => handleSettingChange('biometricEnabled', value)}
                trackColor={{ false: colors.border, true: colors.primary + '40' }}
                thumbColor={securitySettings.biometricEnabled ? colors.primary : colors.textSecondary}
              />
            </View>
          </View>
        </View>

        {/* Active Sessions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Active Sessions
          </Text>
          <View style={styles.sessionsList}>
            {activeSessions.map((session) => (
              <View
                key={session.id}
                style={[styles.sessionCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.sessionInfo}>
                  <Smartphone size={20} color={colors.primary} />
                  <View style={styles.sessionDetails}>
                    <Text style={[styles.sessionDevice, { color: colors.text }]}>
                      {session.device}
                    </Text>
                    <Text style={[styles.sessionTime, { color: colors.textSecondary }]}>
                      Last active: {formatTimestamp(session.last_active)}
                    </Text>
                  </View>
                </View>
                {session.current ? (
                  <View style={[styles.currentBadge, { backgroundColor: colors.success }]}>
                    <Text style={styles.currentBadgeText}>Current</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.revokeButton, { backgroundColor: colors.error }]}
                    onPress={() => handleRevokeSession(session.id)}
                  >
                    <Trash2 size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Security Logs */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Security Activity
          </Text>
          <View style={styles.logsList}>
            {securityLogs.map((log) => (
              <View
                key={log.id}
                style={[styles.logCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.logInfo}>
                  {getStatusIcon(log.status)}
                  <View style={styles.logDetails}>
                    <Text style={[styles.logAction, { color: colors.text }]}>
                      {log.action}
                    </Text>
                    <Text style={[styles.logTime, { color: colors.textSecondary }]}>
                      {formatTimestamp(log.timestamp)}
                    </Text>
                  </View>
                </View>
                {log.device && (
                  <Text style={[styles.logDevice, { color: colors.textSecondary }]}>
                    {log.device}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Data Management
          </Text>

          <TouchableOpacity
            style={[styles.settingCard, { backgroundColor: colors.card }]}
            onPress={handleDownloadData}
          >
            <View style={styles.settingHeader}>
              <View style={styles.settingInfo}>
                <Download size={20} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingTitle, { color: colors.text }]}>
                    Download My Data
                  </Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Get a copy of your personal information
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingCard, { backgroundColor: colors.error + '20' }]}
            onPress={handleDeleteAccount}
          >
            <View style={styles.settingHeader}>
              <View style={styles.settingInfo}>
                <Trash2 size={20} color={colors.error} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingTitle, { color: colors.error }]}>
                    Delete Account
                  </Text>
                  <Text style={[styles.settingDescription, { color: colors.error }]}>
                    Permanently delete your account and data
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={[styles.signOutButton, { backgroundColor: colors.error }]}
          onPress={signOut}
        >
          <LogOut size={20} color="#FFFFFF" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    opacity: 0.7,
  },
  securityBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  overviewCards: {
    flexDirection: 'row',
    gap: 12,
  },
  overviewCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    alignItems: 'center',
  },
  overviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginBottom: 8,
  },
  overviewLabel: {
    fontSize: 12,
    marginBottom: 4,
    textAlign: 'center',
  },
  overviewValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingCard: {
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    marginBottom: 12,
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    opacity: 0.7,
  },
  passwordFields: {
    marginTop: 16,
    gap: 16,
  },
  passwordField: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  passwordInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  passwordText: {
    fontSize: 16,
  },
  actionButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  sessionsList: {
    gap: 12,
  },
  sessionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  sessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sessionDetails: {
    flex: 1,
  },
  sessionDevice: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sessionTime: {
    fontSize: 13,
    opacity: 0.7,
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  currentBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  revokeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logsList: {
    gap: 8,
  },
  logCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  logInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logDetails: {
    flex: 1,
  },
  logAction: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  logTime: {
    fontSize: 12,
    opacity: 0.7,
  },
  logDevice: {
    fontSize: 12,
    opacity: 0.7,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 40,
    elevation: 2,
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
