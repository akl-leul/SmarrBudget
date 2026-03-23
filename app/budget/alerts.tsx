import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    AlertTriangle,
    ArrowLeft,
    Bell,
    Check,
    TrendingDown,
    X
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface BudgetAlert {
  id: string;
  user_id: string;
  budget_id: string;
  budget_name: string;
  category: string;
  threshold_percentage: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface Budget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: string;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export default function BudgetAlertsScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [budgetSpending, setBudgetSpending] = useState<{[key: string]: number}>({});

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    if (!user) return;
    
    try {
      // Load budgets
      const { data: budgetsData, error: budgetsError } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id);

      if (budgetsError) throw budgetsError;
      setBudgets(budgetsData || []);

      // Create default alerts for budgets (in-memory)
      const defaultAlerts: BudgetAlert[] = (budgetsData || []).map(budget => ({
        id: `alert-${budget.id}`,
        user_id: user.id,
        budget_id: budget.id,
        budget_name: `${budget.category} (${budget.period})`,
        category: budget.category,
        threshold_percentage: 80, // Default 80% threshold
        is_enabled: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      setAlerts(defaultAlerts);

      // Calculate spending for each budget
      await calculateBudgetSpending(budgetsData || []);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load budget alerts');
    } finally {
      setLoading(false);
    }
  };

  const calculateBudgetSpending = async (budgets: Budget[]) => {
    if (!user) return;

    const spendingData: {[key: string]: number} = {};

    for (const budget of budgets) {
      try {
        // Get transactions for this budget's category and period
        const { data: transactions } = await supabase
          .from('transactions')
          .select('amount')
          .eq('user_id', user.id)
          .eq('category', budget.category)
          .eq('type', 'expense')
          .gte('date', budget.start_date)
          .lte('date', budget.end_date);

        const totalSpent = transactions?.reduce((sum, t) => sum + t.amount, 0) || 0;
        spendingData[budget.id] = totalSpent;
      } catch (error) {
        console.error(`Error calculating spending for budget ${budget.id}:`, error);
        spendingData[budget.id] = 0;
      }
    }

    setBudgetSpending(spendingData);
  };

  const handleToggleAlert = async (alert: BudgetAlert) => {
    try {
      setAlerts(alerts.map(a => 
        a.id === alert.id ? { ...a, is_enabled: !a.is_enabled } : a
      ));
    } catch (error) {
      console.error('Error toggling alert:', error);
      Alert.alert('Error', 'Failed to update alert');
    }
  };

  const handleCreateAlert = async (budget: Budget) => {
    try {
      // Check if alert already exists
      const existingAlert = alerts.find(a => a.budget_id === budget.id);
      
      if (existingAlert) {
        Alert.alert(
          'Alert Exists',
          'An alert already exists for this budget. Please edit the existing alert.',
          [{ text: 'OK' }]
        );
        return;
      }

      const newAlert: BudgetAlert = {
        id: `alert-${budget.id}`,
        user_id: user!.id,
        budget_id: budget.id,
        budget_name: `${budget.category} (${budget.period})`,
        category: budget.category,
        threshold_percentage: 80, // Default 80% threshold
        is_enabled: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setAlerts([...alerts, newAlert]);
      Alert.alert('Success', 'Budget alert created successfully');
    } catch (error) {
      console.error('Error creating alert:', error);
      Alert.alert('Error', 'Failed to create budget alert');
    }
  };

  const handleDeleteAlert = async (alert: BudgetAlert) => {
    Alert.alert(
      'Delete Alert',
      `Are you sure you want to delete the alert for "${alert.budget_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setAlerts(alerts.filter(a => a.id !== alert.id));
              Alert.alert('Success', 'Budget alert deleted successfully');
            } catch (error) {
              console.error('Error deleting alert:', error);
              Alert.alert('Error', 'Failed to delete budget alert');
            }
          },
        },
      ]
    );
  };

  const getSpendingPercentage = (budget: Budget) => {
    const spent = budgetSpending[budget.id] || 0;
    return (spent / budget.amount) * 100;
  };

  const getAlertStatus = (alert: BudgetAlert, budget: Budget) => {
    if (!alert.is_enabled) return 'disabled';
    
    const spendingPercentage = getSpendingPercentage(budget);
    
    if (spendingPercentage >= 100) return 'exceeded';
    if (spendingPercentage >= alert.threshold_percentage) return 'warning';
    return 'ok';
  };

  const getBudgetsWithoutAlerts = () => {
    return budgets.filter(budget => !alerts.some(alert => alert.budget_id === budget.id));
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
            Budget Alerts
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Monitor your budget spending
          </Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading alerts...
            </Text>
          </View>
        ) : (
          <>
            {/* Active Alerts */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Active Alerts
              </Text>
              {alerts.length === 0 ? (
                <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
                  <Bell size={32} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.text }]}>
                    No Budget Alerts
                  </Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Create alerts to monitor your budget spending
                  </Text>
                </View>
              ) : (
                <View style={styles.alertsList}>
                  {alerts.map((alert) => {
                    const budget = budgets.find(b => b.id === alert.budget_id);
                    if (!budget) return null;
                    
                    const status = getAlertStatus(alert, budget);
                    const spendingPercentage = getSpendingPercentage(budget);
                    const spent = budgetSpending[budget.id] || 0;
                    
                    return (
                      <View
                        key={alert.id}
                        style={[
                          styles.alertCard,
                          {
                            backgroundColor: colors.card,
                            borderColor: status === 'exceeded' ? colors.error :
                                         status === 'warning' ? colors.warning :
                                         status === 'disabled' ? colors.textSecondary + '33' :
                                         colors.success + '33',
                            borderWidth: 2,
                          },
                        ]}
                      >
                        <View style={styles.alertHeader}>
                          <View style={styles.alertInfo}>
                            <Text style={[styles.alertName, { color: colors.text }]}>
                              {alert.budget_name}
                            </Text>
                            <Text style={[styles.alertCategory, { color: colors.textSecondary }]}>
                              {alert.category}
                            </Text>
                          </View>
                          <View style={styles.alertActions}>
                            <TouchableOpacity
                              style={[styles.deleteButton, { backgroundColor: colors.error + '20' }]}
                              onPress={() => handleDeleteAlert(alert)}
                            >
                              <X size={16} color={colors.error} />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={styles.alertProgress}>
                          <View style={styles.progressInfo}>
                            <Text style={[styles.progressSpent, { color: colors.text }]}>
                              {formatCurrency(spent)}
                            </Text>
                            <Text style={[styles.progressBudget, { color: colors.textSecondary }]}>
                              of {formatCurrency(budget.amount)}
                            </Text>
                          </View>
                          <Text style={[
                            styles.progressPercentage,
                            {
                              color: status === 'exceeded' ? colors.error :
                                     status === 'warning' ? colors.warning :
                                     status === 'disabled' ? colors.textSecondary :
                                     colors.success
                            }
                          ]}>
                            {spendingPercentage.toFixed(1)}%
                          </Text>
                        </View>

                        <View style={styles.progressBar}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${Math.min(spendingPercentage, 100)}%`,
                                backgroundColor: status === 'exceeded' ? colors.error :
                                                 status === 'warning' ? colors.warning :
                                                 status === 'disabled' ? colors.textSecondary :
                                                 colors.success,
                              },
                            ]}
                          />
                        </View>

                        <View style={styles.alertFooter}>
                          <View style={styles.alertThreshold}>
                            <AlertTriangle size={14} color={colors.textSecondary} />
                            <Text style={[styles.thresholdText, { color: colors.textSecondary }]}>
                              Alert at {alert.threshold_percentage}%
                            </Text>
                          </View>
                          <View style={styles.alertToggle}>
                            <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>
                              Enabled
                            </Text>
                            <Switch
                              value={alert.is_enabled}
                              onValueChange={() => handleToggleAlert(alert)}
                              trackColor={{ false: colors.textSecondary + '33', true: colors.primary + '33' }}
                              thumbColor={alert.is_enabled ? colors.primary : colors.textSecondary}
                            />
                          </View>
                        </View>

                        {status === 'exceeded' && (
                          <View style={[styles.statusBadge, { backgroundColor: colors.error + '20' }]}>
                            <TrendingDown size={14} color={colors.error} />
                            <Text style={[styles.statusText, { color: colors.error }]}>
                              Budget Exceeded
                            </Text>
                          </View>
                        )}

                        {status === 'warning' && alert.is_enabled && (
                          <View style={[styles.statusBadge, { backgroundColor: colors.warning + '20' }]}>
                            <AlertTriangle size={14} color={colors.warning} />
                            <Text style={[styles.statusText, { color: colors.warning }]}>
                              Warning Threshold Reached
                            </Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Budgets Without Alerts */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Available Budgets
              </Text>
              {getBudgetsWithoutAlerts().length === 0 ? (
                <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
                  <Check size={32} color={colors.success} />
                  <Text style={[styles.emptyText, { color: colors.text }]}>
                    All Set Up
                  </Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    All budgets have alerts configured
                  </Text>
                </View>
              ) : (
                <View style={styles.budgetsList}>
                  {getBudgetsWithoutAlerts().map((budget) => {
                    const spendingPercentage = getSpendingPercentage(budget);
                    const spent = budgetSpending[budget.id] || 0;
                    
                    return (
                      <View
                        key={budget.id}
                        style={[styles.budgetCard, { backgroundColor: colors.card }]}
                      >
                        <View style={styles.budgetHeader}>
                          <View style={styles.budgetInfo}>
                            <Text style={[styles.budgetName, { color: colors.text }]}>
                              {budget.category}
                            </Text>
                            <Text style={[styles.budgetPeriod, { color: colors.textSecondary }]}>
                              {budget.period}
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={[styles.createButton, { backgroundColor: colors.primary }]}
                            onPress={() => handleCreateAlert(budget)}
                          >
                            <Bell size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>

                        <View style={styles.budgetProgress}>
                          <View style={styles.progressInfo}>
                            <Text style={[styles.progressSpent, { color: colors.text }]}>
                              {formatCurrency(spent)}
                            </Text>
                            <Text style={[styles.progressBudget, { color: colors.textSecondary }]}>
                              of {formatCurrency(budget.amount)}
                            </Text>
                          </View>
                          <Text style={[styles.progressPercentage, { color: colors.primary }]}>
                            {spendingPercentage.toFixed(1)}%
                          </Text>
                        </View>

                        <View style={styles.progressBar}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${Math.min(spendingPercentage, 100)}%`,
                                backgroundColor: colors.primary,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </>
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    borderRadius: 16,
    elevation: 2,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  alertsList: {
    gap: 16,
  },
  alertCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  alertInfo: {
    flex: 1,
  },
  alertName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  alertCategory: {
    fontSize: 14,
  },
  alertActions: {
    flexDirection: 'row',
    gap: 8,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressInfo: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  progressSpent: {
    fontSize: 18,
    fontWeight: '700',
  },
  progressBudget: {
    fontSize: 14,
    marginLeft: 4,
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertThreshold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  thresholdText: {
    fontSize: 13,
  },
  alertToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleLabel: {
    fontSize: 13,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 12,
    gap: 6,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  budgetsList: {
    gap: 16,
  },
  budgetCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  budgetInfo: {
    flex: 1,
  },
  budgetName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  budgetPeriod: {
    fontSize: 14,
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
});
