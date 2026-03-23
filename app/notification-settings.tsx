import { Card } from '@/components/Card';
import { Typography } from '@/components/Typography';
import { useTheme } from '@/contexts/ThemeContext';
import { NotificationSchedule, useCustomNotificationScheduler } from '@/hooks/useCustomNotificationScheduler';
import { useNotificationSettings } from '@/hooks/useNotificationSettings';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, Info, Newspaper, Smartphone, TrendingUp } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    TouchableOpacity,
    View,
} from 'react-native';

const TIME_OPTIONS = [
  { label: 'Morning', hour: 8, minute: 0 },
  { label: 'Lunch', hour: 12, minute: 0 },
  { label: 'Evening', hour: 18, minute: 0 },
  { label: 'Night', hour: 21, minute: 0 },
];

const WEEKDAY_OPTIONS = [
  { label: 'Sun', value: 1 },
  { label: 'Mon', value: 2 },
  { label: 'Tue', value: 3 },
  { label: 'Wed', value: 4 },
  { label: 'Thu', value: 5 },
  { label: 'Fri', value: 6 },
  { label: 'Sat', value: 7 },
];

const REMINDER_CONTENT = [
  { value: 'analytics' as const, label: 'Analytics' },
  { value: 'alerts' as const, label: 'Alerts' },
  { value: 'both' as const, label: 'Both' },
];

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { settings, loading, updateSettings } = useNotificationSettings();
  const [saving, setSaving] = useState(false);
  const {
    schedule,
    loading: schedulerLoading,
    saveSchedule,
    DEFAULT_SCHEDULE,
  } = useCustomNotificationScheduler();
  const [localSchedule, setLocalSchedule] = useState<NotificationSchedule>(DEFAULT_SCHEDULE);
  const [scheduleSaving, setScheduleSaving] = useState(false);

  useEffect(() => {
    if (schedule) {
      setLocalSchedule(schedule);
    }
  }, [schedule]);

  const scheduleBusy = schedulerLoading || scheduleSaving;

  const handleScheduleChange = (patch: Partial<NotificationSchedule>) => {
    setLocalSchedule((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const handleSaveSchedule = async () => {
    setScheduleSaving(true);
    const result = await saveSchedule(localSchedule);
    setScheduleSaving(false);

    if (result.success) {
      Alert.alert(
        'Reminder updated',
        localSchedule.enabled
          ? 'We will send analytics or alert summaries at your selected time.'
          : 'Scheduled reminders have been disabled.'
      );
    } else {
      Alert.alert('Error', result.error || 'Failed to update reminder schedule');
    }
  };

  const handleToggle = async (key: string, value: boolean) => {
    if (!settings) return;

    setSaving(true);
    const result = await updateSettings({ [key]: value });
    setSaving(false);

    if (!result.success) {
      Alert.alert('Error', result.error || 'Failed to update settings');
    }
  };

  const handleNotificationTypeChange = async (type: 'in-app' | 'push' | 'both') => {
    if (!settings) return;

    setSaving(true);
    const result = await updateSettings({ notification_type: type });
    setSaving(false);

    if (!result.success) {
      Alert.alert('Error', result.error || 'Failed to update notification type');
    }
  };

  if (loading && !settings) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Typography variant="body" color={colors.textSecondary} style={styles.loadingText}>
            Loading settings...
          </Typography>
        </View>
      </View>
    );
  }

  const notificationItems = [
    {
      key: 'expense_income_updates',
      icon: TrendingUp,
      title: 'Expense & Income Updates',
      description: 'Get notified when you add or edit transactions',
      value: settings?.expense_income_updates || false,
    },
    {
      key: 'financial_news',
      icon: Newspaper,
      title: 'Financial News',
      description: 'Receive notifications about new financial news',
      value: settings?.financial_news || false,
    },
    {
      key: 'budget_progress',
      icon: Bell,
      title: 'Budget Progress',
      description: 'Alerts when you reach budget thresholds',
      value: settings?.budget_progress || false,
    },
    {
      key: 'app_updates',
      icon: Smartphone,
      title: 'App Updates',
      description: 'Notifications about new features and improvements',
      value: settings?.app_updates || false,
    },
  ];

  const notificationTypes = [
    { value: 'in-app' as const, label: 'In-App Only' },
    { value: 'push' as const, label: 'Push Only' },
    { value: 'both' as const, label: 'Both' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Typography variant="h2">Notification Settings</Typography>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.infoCard}>
          <Bell size={32} color={colors.primary} style={styles.infoIcon} />
          <Typography variant="body" color={colors.textSecondary} style={styles.infoText}>
            Manage your notification preferences and choose how you want to be notified.
          </Typography>
        </Card>

        {/* Notification Type Selection */}
        <View style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Notification Type
          </Typography>
          <Card>
            {notificationTypes.map((type, index) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.typeItem,
                  index < notificationTypes.length - 1 && styles.typeItemBorder,
                  { borderBottomColor: colors.border },
                ]}
                onPress={() => handleNotificationTypeChange(type.value)}
                disabled={saving}
                activeOpacity={0.7}
              >
                <Typography variant="body">{type.label}</Typography>
                <View
                  style={[
                    styles.radio,
                    {
                      borderColor: settings?.notification_type === type.value ? colors.primary : colors.border,
                      backgroundColor: settings?.notification_type === type.value ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  {settings?.notification_type === type.value && (
                    <View style={styles.radioInner} />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </Card>
        </View>

        {/* Notification Categories */}
        <View style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Notification Categories
          </Typography>
          <Card>
            {notificationItems.map((item, index) => (
              <View
                key={item.key}
                style={[
                  styles.notificationItem,
                  index < notificationItems.length - 1 && styles.notificationItemBorder,
                  { borderBottomColor: colors.border },
                ]}
              >
                <View style={styles.notificationLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
                    <item.icon size={20} color={colors.primary} />
                  </View>
                  <View style={styles.notificationText}>
                    <Typography variant="body" style={styles.notificationTitle}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color={colors.textSecondary}>
                      {item.description}
                    </Typography>
                  </View>
                </View>
                <Switch
                  value={item.value}
                  onValueChange={(value) => handleToggle(item.key, value)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                  disabled={saving}
                />
              </View>
            ))}
          </Card>
        </View>

        {/* Insight & Alert Reminders */}
        <View style={styles.section}>
          <Typography variant="h3" style={styles.sectionTitle}>
            Insight & Alert Reminders
          </Typography>
          <Card>
            <View style={styles.scheduleRow}>
              <View>
                <Typography variant="body">Enable reminders</Typography>
                <Typography variant="caption" color={colors.textSecondary}>
                  Choose when AI summaries should notify you.
                </Typography>
              </View>
              <Switch
                value={localSchedule.enabled}
                onValueChange={(value) => handleScheduleChange({ enabled: value })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                disabled={scheduleBusy}
              />
            </View>

            <Typography variant="label" style={styles.chipLabel} color={colors.textSecondary}>
              Frequency
            </Typography>
            <View style={styles.chipRow}>
              {(['daily', 'weekly'] as const).map((frequency) => {
                const selected = localSchedule.frequency === frequency;
                return (
                  <TouchableOpacity
                    key={frequency}
                    style={[
                      styles.chip,
                      selected && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    onPress={() => handleScheduleChange({ frequency })}
                    activeOpacity={0.7}
                    disabled={scheduleBusy}
                  >
                    <Typography variant="caption" color={selected ? '#FFFFFF' : colors.text}>
                      {frequency === 'daily' ? 'Daily' : 'Weekly'}
                    </Typography>
                  </TouchableOpacity>
                );
              })}
            </View>

            {localSchedule.frequency === 'weekly' ? (
              <View style={styles.weekdayRow}>
                {WEEKDAY_OPTIONS.map((day) => {
                  const selected = localSchedule.weekday === day.value;
                  return (
                    <TouchableOpacity
                      key={day.value}
                      style={[
                        styles.weekdayChip,
                        selected && { backgroundColor: colors.primary },
                      ]}
                      onPress={() => handleScheduleChange({ weekday: day.value })}
                      disabled={scheduleBusy}
                    >
                      <Typography variant="caption" color={selected ? '#FFFFFF' : colors.text}>
                        {day.label}
                      </Typography>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.chipRow}>
                {TIME_OPTIONS.map((option) => {
                  const selected =
                    localSchedule.hour === option.hour && localSchedule.minute === option.minute;
                  return (
                    <TouchableOpacity
                      key={option.label}
                      style={[
                        styles.chip,
                        selected && {
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() =>
                        handleScheduleChange({ hour: option.hour, minute: option.minute })
                      }
                      disabled={scheduleBusy}
                    >
                      <Typography variant="caption" color={selected ? '#FFFFFF' : colors.text}>
                        {option.label} · {option.hour.toString().padStart(2, '0')}:
                        {option.minute.toString().padStart(2, '0')}
                      </Typography>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Typography variant="label" style={styles.chipLabel} color={colors.textSecondary}>
              Content
            </Typography>
            <View style={styles.chipRow}>
              {REMINDER_CONTENT.map((option) => {
                const selected = localSchedule.notificationType === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.chip,
                      selected && {
                        backgroundColor: colors.accent,
                        borderColor: colors.accent,
                      },
                    ]}
                    onPress={() => handleScheduleChange({ notificationType: option.value })}
                    disabled={scheduleBusy}
                  >
                    <Typography variant="caption" color={selected ? '#FFFFFF' : colors.text}>
                      {option.label}
                    </Typography>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.saveScheduleButton, { backgroundColor: colors.primary }]}
              onPress={handleSaveSchedule}
              activeOpacity={0.8}
              disabled={scheduleBusy}
            >
              {scheduleBusy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Typography variant="body" style={styles.saveScheduleText}>
                  {localSchedule.enabled ? 'Save Reminder' : 'Save & Disable'}
                </Typography>
              )}
            </TouchableOpacity>
          </Card>
        </View>

        <Card style={styles.noteCard}>
          <View style={styles.noteHeader}>
            <Info size={20} color={colors.primary} />
            <Typography variant="body" color={colors.primary} style={styles.noteTitle}>
              Note
            </Typography>
          </View>
          <Typography variant="caption" color={colors.textSecondary} style={styles.noteText}>
            Push notifications require permission from your device settings. Make sure notifications are enabled for SmartBudget in your device settings.
          </Typography>
        </Card>

        {saving && (
          <View style={styles.savingIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Typography variant="caption" color={colors.textSecondary} style={styles.savingText}>
              Saving...
            </Typography>
          </View>
        )}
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
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  infoCard: {
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  infoIcon: {
    marginBottom: 12,
  },
  infoText: {
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  typeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  typeItemBorder: {
    borderBottomWidth: 1,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  notificationItemBorder: {
    borderBottomWidth: 1,
  },
  notificationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationText: {
    flex: 1,
  },
  notificationTitle: {
    marginBottom: 4,
  },
  noteCard: {
    padding: 16,
    marginTop: 20,
    marginBottom: 40,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  noteTitle: {
    fontWeight: '600',
  },
  noteText: {
    lineHeight: 20,
  },
  savingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  savingText: {
    marginLeft: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginBottom: 12,
  },
  chipLabel: {
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  weekdayChip: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveScheduleButton: {
    marginTop: 4,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveScheduleText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
