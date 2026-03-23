import { Avatar } from '@/components/Avatar';
import { Card } from '@/components/Card';
import { FullPageLoader } from '@/components/LoadingAnimation';
import { Typography } from '@/components/Typography';
import { useAppLock } from '@/contexts/AppLockContext';
import { useAuth } from '@/contexts/AuthContext';
import { CURRENCIES, CurrencyType, useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useProfileCRUD } from '@/hooks/useProfileCRUD';
import { supabase } from '@/lib/supabase';
import { Transaction } from '@/types/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  DollarSign,
  Fingerprint,
  Globe,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  LucideIcon,
  Mail,
  MessageCircle,
  Moon,
  Palette,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  User
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';

// Note: Push notifications are handled by our custom notification system
// expo-notifications is not used in Expo Go to avoid compatibility issues

interface SettingsItem {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  badge?: string | null;
}

export default function SettingsScreen() {
  const { colors, theme, themeMode, setThemeMode } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { currency, currencyConfig, setCurrency } = useCurrency();
  const { user, profile, signOut } = useAuth();
  const { deleteAccount } = useProfileCRUD();
  const { lockType, biometricEnabled } = useAppLock();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [themeDropdownVisible, setThemeDropdownVisible] = useState(false);
  const [languageDropdownVisible, setLanguageDropdownVisible] = useState(false);
  const [currencyDropdownVisible, setCurrencyDropdownVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [readActivities, setReadActivities] = useState<Set<string>>(new Set());
  const [previousActivityCount, setPreviousActivityCount] = useState(0);

  // Load real user activities and read state
  useEffect(() => {
    loadReadActivities();
    loadRecentActivities();
    
    // Set up periodic refresh to check for new activities
    const interval = setInterval(() => {
      loadRecentActivities();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [user]);

  // Load persisted read activities
  const loadReadActivities = async () => {
    if (!user) return;
    try {
      const key = `read_activities_${user.id}`;
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const readIds = JSON.parse(stored);
        setReadActivities(new Set(readIds));
      }
    } catch (error) {
      console.error('Error loading read activities:', error);
    }
  };

  // Save read activities to persistent storage
  const saveReadActivities = async (readIds: Set<string>) => {
    if (!user) return;
    try {
      const key = `read_activities_${user.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(Array.from(readIds)));
    } catch (error) {
      console.error('Error saving read activities:', error);
    }
  };

  const loadRecentActivities = async () => {
    if (!user) return;

    try {
      // Fetch recent transactions
      const { data: transactions, error: transError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (transError) throw transError;

      // Fetch recent budgets
      const { data: budgets, error: budgetError } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (budgetError) throw budgetError;

      // Transform data into activities
      const activities: any[] = [];

      // Add transactions
      transactions?.forEach((trans: Transaction) => {
        const timeAgo = getTimeAgo(new Date(trans.created_at));
        activities.push({
          id: `trans-${trans.id}`,
          type: trans.type,
          title: trans.type === 'income' ? 'Payment Received' : 'New Transaction',
          description: `${trans.category} - $${Math.abs(trans.amount).toFixed(2)}`,
          time: timeAgo,
          icon: trans.type === 'income' ? '💵' : '💰',
          date: new Date(trans.created_at),
        });
      });

      // Add budget alerts (if spending > 80%)
      budgets?.forEach((budget: any) => {
        if (budget.spent / budget.limit > 0.8) {
          const percentage = ((budget.spent / budget.limit) * 100).toFixed(0);
          activities.push({
            id: `budget-${budget.id}`,
            type: 'budget',
            title: 'Budget Alert',
            description: `You've used ${percentage}% of your ${budget.category} budget`,
            time: getTimeAgo(new Date(budget.updated_at || budget.created_at)),
            icon: '⚠️',
            date: new Date(budget.updated_at || budget.created_at),
          });
        }
      });

      // Sort by date (most recent first)
      activities.sort((a, b) => b.date.getTime() - a.date.getTime());

      const newActivities = activities.slice(0, 10);
      
      // Track new activities (visual only - no system notifications in Expo Go)
      if (previousActivityCount > 0 && newActivities.length > previousActivityCount) {
        console.log('New activity detected:', newActivities[0].title);
      }

      setRecentActivities(newActivities);
      setPreviousActivityCount(newActivities.length);
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  const markAsRead = async (activityId: string) => {
    const newReadActivities = new Set(readActivities).add(activityId);
    setReadActivities(newReadActivities);
    await saveReadActivities(newReadActivities);
  };

  const markAllAsRead = async () => {
    const allIds = new Set(recentActivities.map(a => a.id));
    setReadActivities(allIds);
    await saveReadActivities(allIds);
  };

  const unreadCount = recentActivities.filter(a => !readActivities.has(a.id)).length;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all associated data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const result = await deleteAccount();
            setLoading(false);
            if (result.success) {
              router.replace('/signup');
            } else {
              Alert.alert('Error', result.error || 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const getThemeIcon = () => {
    switch (themeMode) {
      case 'light':
        return <Sun size={20} color={colors.text} />;
      case 'dark':
        return <Moon size={20} color={colors.text} />;
      case 'system':
        return <Smartphone size={20} color={colors.text} />;
    }
  };

  const getThemeLabel = () => {
    switch (themeMode) {
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      case 'system':
        return 'System';
    }
  };

  const handleThemeChange = () => {
    setThemeDropdownVisible(true);
  };

  const getLanguageLabel = () => {
    const languages: Record<string, string> = {
      en: '🇬🇧 English',
      am: '🇪🇹 አማርኛ',
      om: '🇪🇹 Afaan Oromo',
      ti: '🇪🇹 ትግርኛ',
      so: '🇸🇴 Soomaali',
      fr: '🇫🇷 Français',
      es: '🇪🇸 Español',
    };
    return languages[language] || '🇬🇧 English';
  };

  const handleLanguageChange = () => {
    setLanguageDropdownVisible(true);
  };

  const getCurrencyLabel = () => {
    return `${currencyConfig.flag} ${currencyConfig.code} - ${currencyConfig.name}`;
  };

  const handleCurrencyChange = () => {
    setCurrencyDropdownVisible(true);
  };

  // Regular user account items
  const regularAccountItems: SettingsItem[] = [
    {
      icon: User,
      label: 'Edit Profile',
      onPress: () => router.push('/profile'),
    },
    {
      icon: Palette,
      label: 'Account Settings',
      onPress: () => router.push('/account'),
    },
    {
      icon: Lock,
      label: 'Change Password',
      onPress: () => router.push('/change-password'),
    },
    {
      icon: Fingerprint,
      label: 'App Lock Settings',
      onPress: () => router.push('/app-lock-settings'),
      badge: lockType !== 'none' ? (biometricEnabled ? '🔒👆' : '🔒') : null,
    },
    {
      icon: Mail,
      label: 'Email Preferences',
      onPress: () => router.push('/email-preferences'),
    },
    {
      icon: Bell,
      label: 'Notification Settings',
      onPress: () => router.push('/notification-settings'),
    },
  ];

  // Admin user account items
  const adminAccountItems: SettingsItem[] = [
    {
      icon: User,
      label: 'Edit Profile',
      onPress: () => router.push('/profile'),
    },
    {
      icon: Palette,
      label: 'Account Settings',
      onPress: () => router.push('/account'),
    },
    {
      icon: Lock,
      label: 'Change Password',
      onPress: () => router.push('/change-password'),
    },
    {
      icon: Fingerprint,
      label: 'App Lock Settings',
      onPress: () => router.push('/app-lock-settings'),
      badge: lockType !== 'none' ? (biometricEnabled ? '🔒👆' : '🔒') : null,
    },
    {
      icon: Mail,
      label: 'Email Preferences',
      onPress: () => router.push('/email-preferences'),
    },
    {
      icon: Bell,
      label: 'Notification Settings',
      onPress: () => router.push('/notification-settings'),
    },
  ];

  // Admin-specific items
  const adminItems: SettingsItem[] = [
    {
      icon: Shield,
      label: 'Admin Dashboard',
      onPress: () => router.push('/admin-dashboard'),
      color: colors.primary,
    },
    {
      icon: MessageCircle,
      label: 'Welcome Messages',
      onPress: () => router.push('/welcome-management'),
      color: colors.primary,
    },
  ];

  // Choose account items based on user role
  const accountItems = profile?.is_admin ? adminAccountItems : regularAccountItems;

  const infoItems: SettingsItem[] = [
    {
      icon: Info,
      label: 'About',
      onPress: () => router.push('/about'),
    },
    {
      icon: Shield,
      label: 'Privacy Policy',
      onPress: () => router.push('/privacy'),
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      onPress: () => router.push('/help-support'),
    },
  ];

  return (
    loading ? (
      <FullPageLoader type="spinner" />
    ) : (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        <View style={styles.header}>
          <Typography variant="h1">{t('settings.title')}</Typography>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => setNotificationsVisible(true)}
            activeOpacity={0.7}
          >
            <Bell size={24} color={colors.text} />
            {unreadCount > 0 && (
              <View style={[styles.notificationBadge, { backgroundColor: colors.error }]}>
                <Typography variant="caption" style={styles.badgeText}>
                  {unreadCount}
                </Typography>
              </View>
            )}
          </TouchableOpacity>
        </View>

      <ScrollView style={styles.scrollView}
      showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <TouchableOpacity
            style={styles.profileContainer}
            onPress={() => router.push('/profile')}
            activeOpacity={0.7}
          >
            <View style={styles.profileInfo}>
              <Avatar uri={profile?.avatar_url} size={60} />
              <View style={styles.profileText}>
                <View style={styles.profileNameRow}>
                  <Typography variant="h3" style={styles.profileName}>
                    {profile?.username || t('common.user') || 'User'}
                  </Typography>
                  {profile?.is_admin && (
                    <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
                      <Shield size={12} color="#fff" />
                      <Typography variant="caption" style={styles.adminBadgeText}>
                        Admin
                      </Typography>
                    </View>
                  )}
                </View>
                <Typography variant="caption" color={colors.textSecondary}>
                  {user?.email}
                </Typography>
              </View>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Appearance Section */}
        <View style={styles.section}>
          <Typography variant="caption" color={colors.textSecondary} style={styles.sectionTitle}>
            {t('settings.appearance').toUpperCase()}
          </Typography>
          <Card>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleThemeChange}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeft}>
                {getThemeIcon()}
                <Typography variant="body" style={styles.settingLabel}>
                  {t('settings.theme')}
                </Typography>
              </View>
              <View style={styles.settingRight}>
                <Typography variant="caption" color={colors.textSecondary}>
                  {getThemeLabel()}
                </Typography>
                <ChevronRight size={20} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleLanguageChange}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeft}>
                <Globe size={20} color={colors.text} />
                <Typography variant="body" style={styles.settingLabel}>
                  {t('settings.language')}
                </Typography>
              </View>
              <View style={styles.settingRight}>
                <Typography variant="caption" color={colors.textSecondary}>
                  {getLanguageLabel()}
                </Typography>
                <ChevronRight size={20} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleCurrencyChange}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeft}>
                <DollarSign size={20} color={colors.text} />
                <Typography variant="body" style={styles.settingLabel}>
                  Currency
                </Typography>
              </View>
              <View style={styles.settingRight}>
                <Typography variant="caption" color={colors.textSecondary}>
                  {getCurrencyLabel()}
                </Typography>
                <ChevronRight size={20} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
          </Card>
        </View>

        {/* Admin Section - Only visible to admins */}
        {profile?.is_admin && (
          <View style={styles.section}>
            <Typography variant="caption" color={colors.textSecondary} style={styles.sectionTitle}>
              ADMINISTRATION
            </Typography>
            <Card>
              {adminItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.settingItem}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={styles.settingLeft}>
                    <item.icon size={20} color={item.color || colors.text} />
                    <Typography variant="body" style={styles.settingLabel}>
                      {item.label}
                    </Typography>
                  </View>
                  <View style={styles.settingRight}>
                    {item.badge && (
                      <Typography variant="caption" style={{ ...styles.badge, color: colors.primary }}>
                        {item.badge}
                      </Typography>
                    )}
                    <ChevronRight size={20} color={colors.textSecondary} />
                  </View>
                </TouchableOpacity>
              ))}
            </Card>
          </View>
        )}

        {/* Account Section */}
        <View style={styles.section}>
          <Typography variant="caption" color={colors.textSecondary} style={styles.sectionTitle}>
            ACCOUNT
          </Typography>
          <Card>
            {accountItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.settingItem}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.settingLeft}>
                  <item.icon size={20} color={item.color || colors.text} />
                  <Typography variant="body" style={styles.settingLabel}>
                    {item.label}
                  </Typography>
                </View>
                <ChevronRight size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </Card>
        </View>

        {/* Information Section */}
        <View style={styles.section}>
          <Typography variant="caption" color={colors.textSecondary} style={styles.sectionTitle}>
            INFORMATION
          </Typography>
          <Card>
            {infoItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.settingItem}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.settingLeft}>
                  <item.icon size={20} color={colors.text} />
                  <Typography variant="body" style={styles.settingLabel}>
                    {item.label}
                  </Typography>
                </View>
                <ChevronRight size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </Card>
        </View>

        {/* Actions Section */}
        <View style={styles.section}>
          <Card>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleSignOut}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeft}>
                <LogOut size={20} color={colors.error} />
                <Typography variant="body" color={colors.error}>
                  Sign Out
                </Typography>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleDeleteAccount}
              disabled={loading}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeft}>
                <Trash2 size={20} color={colors.error} />
                <Typography variant="body" color={colors.error}>
                  Delete Account
                </Typography>
              </View>
              {loading && <ActivityIndicator color={colors.error} />}
            </TouchableOpacity>
          </Card>
        </View>
      </ScrollView>

      <Modal
        visible={themeDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setThemeDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setThemeDropdownVisible(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Typography variant="h3" style={styles.modalTitle}>
              {t('settings.theme')}
            </Typography>
            
            {[
              { mode: 'light' as const, icon: Sun, label: 'Light' },
              { mode: 'dark' as const, icon: Moon, label: 'Dark' },
              { mode: 'system' as const, icon: Smartphone, label: 'System' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.mode}
                  style={[
                    styles.modalThemeOption,
                    { borderBottomColor: colors.border },
                  ]}
                  onPress={() => {
                    setThemeMode(item.mode);
                    setThemeDropdownVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.modalThemeLeft}>
                    <Icon size={20} color={colors.text} />
                    <Typography variant="body" style={styles.modalThemeText}>
                      {item.label}
                    </Typography>
                  </View>
                  {themeMode === item.mode && (
                    <View style={[styles.checkmark, { backgroundColor: colors.primary }]}>
                      <Typography variant="caption" style={styles.checkmarkText}>✓</Typography>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={languageDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setLanguageDropdownVisible(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Typography variant="h3" style={styles.modalTitle}>
              {t('settings.language')}
            </Typography>
            
            {[
              { code: 'en' as const, name: 'English', flag: '🇬🇧' },
              { code: 'am' as const, name: 'አማርኛ', flag: '🇪🇹' },
              { code: 'om' as const, name: 'Afaan Oromo', flag: '🇪🇹' },
              { code: 'ti' as const, name: 'ትግርኛ', flag: '🇪🇹' },
              { code: 'so' as const, name: 'Soomaali', flag: '🇸🇴' },
              { code: 'fr' as const, name: 'Français', flag: '🇫🇷' },
              { code: 'es' as const, name: 'Español', flag: '🇪🇸' },
            ].map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.modalLanguageOption,
                  { borderBottomColor: colors.border },
                ]}
                onPress={() => {
                  setLanguage(lang.code);
                  setLanguageDropdownVisible(false);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.modalLanguageLeft}>
                  <Typography variant="body" style={styles.modalLanguageFlag}>
                    {lang.flag}
                  </Typography>
                  <Typography variant="body" style={styles.modalLanguageText}>
                    {lang.name}
                  </Typography>
                </View>
                {language === lang.code && (
                  <View style={[styles.checkmark, { backgroundColor: colors.primary }]}>
                    <Typography variant="caption" style={styles.checkmarkText}>✓</Typography>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={currencyDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCurrencyDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCurrencyDropdownVisible(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Typography variant="h3" style={styles.modalTitle}>
              Currency
            </Typography>
            
            {(Object.keys(CURRENCIES) as CurrencyType[]).map((currencyCode) => {
              const currencyItem = CURRENCIES[currencyCode];
              return (
                <TouchableOpacity
                  key={currencyCode}
                  style={[
                    styles.modalLanguageOption,
                    { borderBottomColor: colors.border },
                  ]}
                  onPress={() => {
                    setCurrency(currencyCode);
                    setCurrencyDropdownVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.modalLanguageLeft}>
                    <Typography variant="body" style={styles.modalLanguageFlag}>
                      {currencyItem.flag}
                    </Typography>
                    <Typography variant="body" style={styles.modalLanguageText}>
                      {currencyItem.code} - {currencyItem.name}
                    </Typography>
                  </View>
                  {currency === currencyCode && (
                    <View style={[styles.checkmark, { backgroundColor: colors.primary }]}>
                      <Typography variant="caption" style={styles.checkmarkText}>✓</Typography>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={notificationsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNotificationsVisible(false)}
      >
        <View style={styles.notificationModalOverlay}>
          <View style={[styles.notificationModalContent, { backgroundColor: colors.card }]}>
            <View style={styles.notificationHeader}>
              <Typography variant="h2">Recent Activities</Typography>
              <View style={styles.headerButtons}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={markAllAsRead} style={styles.markAllButton}>
                    <Typography variant="caption" color={colors.primary}>Mark All Read</Typography>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setNotificationsVisible(false)}>
                  <Typography variant="body" color={colors.primary}>Done</Typography>
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.notificationList}>
              {recentActivities.length === 0 ? (
                <View style={styles.emptyState}>
                  <Typography variant="body" color={colors.textSecondary}>
                    No recent activities
                  </Typography>
                </View>
              ) : (
                recentActivities.map((activity) => {
                  const isRead = readActivities.has(activity.id);
                  return (
                    <View
                      key={activity.id}
                      style={[
                        styles.activityItem,
                        { 
                          borderBottomColor: colors.border,
                          backgroundColor: isRead ? 'transparent' : colors.primary + '10'
                        }
                      ]}
                    >
                      <View style={styles.activityIcon}>
                        <Typography variant="h2">{activity.icon}</Typography>
                      </View>
                      <View style={styles.activityContent}>
                        <Typography variant="body" style={styles.activityTitle}>
                          {activity.title}
                        </Typography>
                        <Typography variant="caption" color={colors.textSecondary}>
                          {activity.description}
                        </Typography>
                        <Typography variant="caption" color={colors.textSecondary} style={styles.activityTime}>
                          {activity.time}
                        </Typography>
                      </View>
                      {!isRead && (
                        <TouchableOpacity
                          onPress={() => markAsRead(activity.id)}
                          style={[styles.markReadButton, { backgroundColor: colors.primary }]}
                        >
                          <Typography variant="caption" style={styles.markReadText}>
                            Mark Read
                          </Typography>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  profileCard: {
    marginBottom: 24,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileText: {
    marginLeft: 16,
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    marginBottom: 4,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  adminBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    paddingHorizontal: 4,
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    fontSize: 12,
  },
  settingLabel: {
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 20,
    elevation: 8,
  },
  modalTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  modalThemeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalThemeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalThemeText: {
    fontSize: 16,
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
  modalLanguageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalLanguageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalLanguageFlag: {
    fontSize: 24,
  },
  modalLanguageText: {
    fontSize: 16,
  },
  notificationModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  notificationModalContent: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    elevation: 8,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  markAllButton: {
    marginRight: 8,
  },
  testButton: {
    marginRight: 8,
  },
  notificationList: {
    flex: 1,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
  },
  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  activityTime: {
    marginTop: 4,
    fontSize: 11,
  },
  markReadButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markReadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
