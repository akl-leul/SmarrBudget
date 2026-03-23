import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  TextInput,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { UserWithAuth } from '@/hooks/useUserManagement';
import { Avatar } from '@/components/Avatar';
import { 
  Edit2, 
  Trash2, 
  Shield, 
  ShieldOff, 
  Search,
  User as UserIcon,
  Mail,
  Calendar,
  Key,
} from 'lucide-react-native';

interface UserManagementTableProps {
  users: UserWithAuth[];
  onEdit: (user: UserWithAuth) => void;
  onDelete: (user: UserWithAuth) => void;
  onToggleAdmin: (user: UserWithAuth) => void;
  onResetPassword: (user: UserWithAuth) => void;
  currentUserId: string;
}

export function UserManagementTable({
  users,
  onEdit,
  onDelete,
  onToggleAdmin,
  onResetPassword,
  currentUserId,
}: UserManagementTableProps) {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = users.filter(user => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.username?.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.id.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleDelete = (user: UserWithAuth) => {
    if (user.id === currentUserId) {
      Alert.alert('Error', 'You cannot delete your own account from here.');
      return;
    }

    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.username || user.email}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(user),
        },
      ]
    );
  };

  const handleToggleAdmin = (user: UserWithAuth) => {
    if (user.id === currentUserId) {
      Alert.alert('Error', 'You cannot change your own admin status.');
      return;
    }

    const action = user.is_admin ? 'remove admin privileges from' : 'grant admin privileges to';
    Alert.alert(
      'Change Admin Status',
      `Are you sure you want to ${action} ${user.username || user.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => onToggleAdmin(user),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
        <Search size={20} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search users by name, email, or ID..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <Text style={[styles.statsText, { color: colors.textSecondary }]}>
          {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''} found
        </Text>
      </View>

      {/* Users List */}
      <ScrollView style={styles.usersList} showsVerticalScrollIndicator={false}>
        {filteredUsers.length === 0 ? (
          <View style={styles.emptyState}>
            <UserIcon size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No users found
            </Text>
          </View>
        ) : (
          filteredUsers.map((user) => (
            <View
              key={user.id}
              style={[
                styles.userCard,
                { 
                  backgroundColor: colors.surface,
                  borderColor: user.id === currentUserId ? colors.primary : colors.border,
                  borderWidth: user.id === currentUserId ? 2 : 1,
                },
              ]}
            >
              {/* User Info */}
              <View style={styles.userInfo}>
                <Avatar uri={user.avatar_url} size={50} />
                
                <View style={styles.userDetails}>
                  <View style={styles.userNameRow}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {user.username || 'Unnamed User'}
                    </Text>
                    {user.is_admin && (
                      <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
                        <Shield size={12} color="#fff" />
                        <Text style={styles.adminBadgeText}>Admin</Text>
                      </View>
                    )}
                    {user.id === currentUserId && (
                      <View style={[styles.youBadge, { backgroundColor: colors.accent }]}>
                        <Text style={styles.youBadgeText}>You</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.userMeta}>
                    <Mail size={14} color={colors.textSecondary} />
                    <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
                      {user.email}
                    </Text>
                  </View>

                  <View style={styles.userMeta}>
                    <Calendar size={14} color={colors.textSecondary} />
                    <Text style={[styles.userDate, { color: colors.textSecondary }]}>
                      Joined {formatDate(user.created_at)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.primary }]}
                  onPress={() => onEdit(user)}
                >
                  <Edit2 size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.accent }]}
                  onPress={() => onResetPassword(user)}
                >
                  <Key size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { 
                      backgroundColor: user.is_admin ? colors.warning : colors.success,
                    },
                  ]}
                  onPress={() => handleToggleAdmin(user)}
                  disabled={user.id === currentUserId}
                >
                  {user.is_admin ? (
                    <ShieldOff size={16} color="#fff" />
                  ) : (
                    <Shield size={16} color="#fff" />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.error }]}
                  onPress={() => handleDelete(user)}
                  disabled={user.id === currentUserId}
                >
                  <Trash2 size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  statsBar: {
    paddingVertical: 8,
    marginBottom: 12,
  },
  statsText: {
    fontSize: 14,
  },
  usersList: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
  },
  userCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  userDetails: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  adminBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  youBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  youBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  userDate: {
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
