import { Card } from '@/components/Card';
import { IconUploader } from '@/components/IconUploader';
import { SendNotificationModal } from '@/components/SendNotificationModal';
import UserCRUDModal from '@/components/UserCRUDModal';
import { UserEditModal } from '@/components/UserEditModal';
import { UserManagementTable } from '@/components/UserManagementTable';
import { PasswordResetModal } from '@/components/PasswordResetModal';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppSettings } from '@/hooks/useAppSettings';
import { UserWithAuth, useUserManagement } from '@/hooks/useUserManagement';
import { Stack, useRouter } from 'expo-router';
import { ArrowLeft, Bell, Settings, Shield, UserPlus, Users, BellRing } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function AdminDashboard() {
  const { colors } = useTheme();
  const { profile, user } = useAuth();
  const router = useRouter();
  const { settings, loading: settingsLoading, getSetting, updateSetting, uploadIcon } = useAppSettings();
  const { 
    users, 
    loading: usersLoading, 
    updateUser, 
    toggleAdminStatus, 
    deleteUser,
    resetUserPassword,
    createUser,
    updateUserEmail,
    suspendUser,
    getUserStats,
  } = useUserManagement();

  const [selectedUser, setSelectedUser] = useState<UserWithAuth | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isCRUDModalVisible, setIsCRUDModalVisible] = useState(false);
  const [crudMode, setCrudMode] = useState<'create' | 'edit' | 'view'>('view');
  const [activeTab, setActiveTab] = useState<'settings' | 'users'>('settings');
  const [isNotificationModalVisible, setIsNotificationModalVisible] = useState(false);
  const [notificationMode, setNotificationMode] = useState<'broadcast' | 'selected' | 'single'>('broadcast');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isPasswordResetModalVisible, setIsPasswordResetModalVisible] = useState(false);

  // Check if user is admin
  if (!settingsLoading && !profile?.is_admin) {
    Alert.alert('Access Denied', 'You do not have permission to access this page.');
    router.back();
    return null;
  }

  const loading = settingsLoading || usersLoading;

  const handleIconUpload = async (uri: string) => {
    const result = await uploadIcon(uri);
    return result;
  };

  const handleIconSuccess = async (url: string) => {
    await updateSetting('app_icon', url);
  };

  const handleEditUser = (user: UserWithAuth) => {
    setSelectedUser(user);
    setIsEditModalVisible(true);
  };

  const handleDeleteUser = async (user: UserWithAuth) => {
    const { error } = await deleteUser(user.id);
    if (error) {
      Alert.alert('Error', error.message || 'Failed to delete user');
    } else {
      Alert.alert('Success', 'User deleted successfully');
    }
  };

  const handleToggleAdmin = async (user: UserWithAuth) => {
    const { error } = await toggleAdminStatus(user.id, user.is_admin || false);
    if (error) {
      Alert.alert('Error', error.message || 'Failed to update admin status');
    } else {
      Alert.alert('Success', 'Admin status updated successfully');
    }
  };

  // CRUD handlers
  const handleCreateUser = () => {
    setSelectedUser(null);
    setCrudMode('create');
    setIsCRUDModalVisible(true);
  };

  const handleEditUserCRUD = (user: UserWithAuth) => {
    setSelectedUser(user);
    setCrudMode('edit');
    setIsCRUDModalVisible(true);
  };

  const handleViewUser = (user: UserWithAuth) => {
    setSelectedUser(user);
    setCrudMode('view');
    setIsCRUDModalVisible(true);
  };

  const handleSaveUser = async (userData: any) => {
    if (crudMode === 'create') {
      return await createUser(userData);
    } else {
      return await updateUser(userData.id, userData);
    }
  };

  const handleResetPasswordCRUD = async (userId: string, newPassword: string) => {
    return await resetUserPassword(userId, newPassword);
  };

  const handleSuspendUserCRUD = async (userId: string, suspended: boolean) => {
    return await suspendUser(userId, suspended);
  };

  const handleSendBroadcast = () => {
    setNotificationMode('broadcast');
    setSelectedUserIds([]);
    setIsNotificationModalVisible(true);
  };

  const handleSendToUser = (userId: string) => {
    setNotificationMode('single');
    setSelectedUserIds([userId]);
    setIsNotificationModalVisible(true);
  };

  const handleResetPassword = (user: UserWithAuth) => {
    setSelectedUser(user);
    setIsPasswordResetModalVisible(true);
  };

  const stats = getUserStats();

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: 'Admin Dashboard',
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Admin Dashboard',
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeft size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: colors.primary }]}>
            <Shield size={32} color="#fff" />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Admin Dashboard</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Manage app settings and users
          </Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.primary + '20' }]}>
              <Users size={24} color={colors.primary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.total}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Users</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.success + '20' }]}>
              <Shield size={24} color={colors.success} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.admins}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Admins</Text>
          </Card>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'settings' && styles.tabActive,
              { borderBottomColor: activeTab === 'settings' ? colors.primary : 'transparent' },
            ]}
            onPress={() => setActiveTab('settings')}
          >
            <Settings size={20} color={activeTab === 'settings' ? colors.primary : colors.textSecondary} />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'settings' ? colors.primary : colors.textSecondary },
              ]}
            >
              App Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'users' && styles.tabActive,
              { borderBottomColor: activeTab === 'users' ? colors.primary : 'transparent' },
            ]}
            onPress={() => setActiveTab('users')}
          >
            <Users size={20} color={activeTab === 'users' ? colors.primary : colors.textSecondary} />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'users' ? colors.primary : colors.textSecondary },
              ]}
            >
              User Management
            </Text>
          </TouchableOpacity>
        </View>

        {/* Settings Tab Content */}
        {activeTab === 'settings' && (
          <>
            <Card style={styles.section}>
              <View style={styles.sectionHeader}>
                <Settings size={24} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  App Configuration
                </Text>
              </View>
              
              <View style={styles.divider} />

              <IconUploader
                currentIcon={getSetting('app_icon')}
                onUpload={handleIconUpload}
                onSuccess={handleIconSuccess}
              />

              <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  The app icon will be displayed throughout the application and represents your brand.
                  For best results, use a square image (1024x1024px) with a transparent background.
                </Text>
              </View>
            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeader}>
                <BellRing size={24} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Notification Management
                </Text>
              </View>
              
              <View style={styles.divider} />

              <TouchableOpacity
                style={[styles.manageButton, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/notification-management')}
              >
                <BellRing size={20} color="#fff" />
                <Text style={styles.manageButtonText}>Manage All Notifications</Text>
              </TouchableOpacity>

              <View style={[styles.infoBox, { backgroundColor: colors.surface, marginTop: 16 }]}>
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  View, edit, activate/deactivate, and delete notifications. Control display duration and priority for all active notifications.
                </Text>
              </View>
            </Card>

            <Card style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Current Settings
              </Text>
              <View style={styles.divider} />
              
              {settings.map((setting) => (
                <View key={setting.id} style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <Text style={[styles.settingKey, { color: colors.text }]}>
                      {setting.key}
                    </Text>
                    {setting.description && (
                      <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                        {setting.description}
                      </Text>
                    )}
                  </View>
                  {setting.key === 'app_icon' && setting.value ? (
                    <Text style={[styles.settingValue, { color: colors.success }]} numberOfLines={1}>
                      ✓ Set
                    </Text>
                  ) : (
                    <Text
                      style={[styles.settingValue, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {setting.value}
                    </Text>
                  )}
                </View>
              ))}
            </Card>
          </>
        )}

        {/* User Management Tab Content */}
        {activeTab === 'users' && (
          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                User Management
              </Text>
              <View style={styles.headerButtons}>
                <TouchableOpacity
                  style={[styles.notificationButton, { backgroundColor: colors.accent }]}
                  onPress={handleSendBroadcast}
                >
                  <Bell size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Send to All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.createButton, { backgroundColor: colors.primary }]}
                  onPress={handleCreateUser}
                >
                  <UserPlus size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Create User</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.divider} />
            
            <UserManagementTable
              users={users}
              onEdit={handleEditUserCRUD}
              onDelete={handleDeleteUser}
              onToggleAdmin={handleToggleAdmin}
              onResetPassword={handleResetPassword}
              currentUserId={user?.id || ''}
            />
          </Card>
        )}

        {/* Footer Info */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Admin privileges required to make changes
          </Text>
        </View>
      </ScrollView>

      {/* User Edit Modal */}
      <UserEditModal
        visible={isEditModalVisible}
        user={selectedUser}
        onClose={() => {
          setIsEditModalVisible(false);
          setSelectedUser(null);
        }}
        onSave={handleSaveUser}
        currentUserId={user?.id || ''}
      />

      {/* User CRUD Modal */}
      <UserCRUDModal
        visible={isCRUDModalVisible}
        user={selectedUser}
        mode={crudMode}
        onClose={() => {
          setIsCRUDModalVisible(false);
          setSelectedUser(null);
        }}
        onSave={handleSaveUser}
        onDelete={deleteUser}
        onResetPassword={handleResetPasswordCRUD}
        onSuspendUser={handleSuspendUserCRUD}
      />

      {/* Send Notification Modal */}
      <SendNotificationModal
        visible={isNotificationModalVisible}
        onClose={() => setIsNotificationModalVisible(false)}
        users={users}
        selectedUsers={selectedUserIds}
        mode={notificationMode}
      />

      {/* Password Reset Modal */}
      <PasswordResetModal
        visible={isPasswordResetModalVisible}
        onClose={() => {
          setIsPasswordResetModalVisible(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onResetPassword={resetUserPassword}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    marginLeft: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 3,
  },
  tabActive: {
    borderBottomWidth: 3,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
  },
  infoBox: {
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  settingKey: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
  },
  settingValue: {
    fontSize: 14,
    maxWidth: 150,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  footerText: {
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  notificationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  manageButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
