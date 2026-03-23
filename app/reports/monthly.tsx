import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    Activity,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    DollarSign,
    Download,
    FileText,
    TrendingDown,
    TrendingUp
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface MonthlyReport {
  month: string;
  year: number;
  total_income: number;
  total_expense: number;
  net_income: number;
  transaction_count: number;
  top_expense_categories: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  top_income_categories: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  daily_average: number;
  budget_performance: Array<{
    category: string;
    budget_amount: number;
    spent_amount: number;
    percentage: number;
    status: 'under' | 'on_track' | 'over';
  }>;
}

export default function MonthlyReportScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReport();
  }, [currentDate]);

  const loadReport = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1; // JavaScript months are 0-indexed
      const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
      const endDate = new Date(year, month, 0).toISOString().split('T')[0]; // Last day of month

      // Get all transactions for the month
      const { data: transactions, error: transactionsError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate)
        .lte('date', endDate);

      if (transactionsError) throw transactionsError;

      // Get budgets for the month
      const { data: budgets, error: budgetsError } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .eq('period', 'monthly')
        .or(`start_date.lte.${endDate},end_date.gte.${startDate}`);

      if (budgetsError) throw budgetsError;

      // Calculate report data
      const reportData = generateMonthlyReport(
        transactions || [],
        budgets || [],
        month,
        year
      );

      setReport(reportData);
    } catch (error) {
      console.error('Error loading report:', error);
      Alert.alert('Error', 'Failed to load monthly report');
    } finally {
      setLoading(false);
    }
  };

  const generateMonthlyReport = (
    transactions: any[],
    budgets: any[],
    month: number,
    year: number
  ): MonthlyReport => {
    const income = transactions.filter(t => t.type === 'income');
    const expense = transactions.filter(t => t.type === 'expense');
    
    const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = expense.reduce((sum, t) => sum + t.amount, 0);
    const netIncome = totalIncome - totalExpense;

    // Calculate expense categories
    const expenseByCategory: {[key: string]: number} = {};
    expense.forEach(t => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
    });

    const topExpenseCategories = Object.entries(expenseByCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    // Calculate income categories
    const incomeByCategory: {[key: string]: number} = {};
    income.forEach(t => {
      incomeByCategory[t.category] = (incomeByCategory[t.category] || 0) + t.amount;
    });

    const topIncomeCategories = Object.entries(incomeByCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalIncome > 0 ? (amount / totalIncome) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    // Calculate budget performance
    const budgetPerformance = budgets.map(budget => {
      const spent = expense
        .filter(t => t.category === budget.category)
        .reduce((sum, t) => sum + t.amount, 0);

      const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
      let status: 'under' | 'on_track' | 'over' = 'under';
      
      if (percentage >= 100) status = 'over';
      else if (percentage >= 80) status = 'on_track';

      return {
        category: budget.category,
        budget_amount: budget.amount,
        spent_amount: spent,
        percentage,
        status,
      };
    });

    const daysInMonth = new Date(year, month, 0).getDate();
    const dailyAverage = totalExpense / daysInMonth;

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return {
      month: monthNames[month - 1],
      year,
      total_income: totalIncome,
      total_expense: totalExpense,
      net_income: netIncome,
      transaction_count: transactions.length,
      top_expense_categories: topExpenseCategories,
      top_income_categories: topIncomeCategories,
      daily_average: dailyAverage,
      budget_performance: budgetPerformance,
    };
  };

  const handleExportReport = () => {
    if (!report) return;

    const reportText = `
Monthly Financial Report - ${report.month} ${report.year}
===============================================

SUMMARY
-------
Total Income: ${formatCurrency(report.total_income)}
Total Expenses: ${formatCurrency(report.total_expense)}
Net Income: ${formatCurrency(report.net_income)}
Transaction Count: ${report.transaction_count}
Daily Average: ${formatCurrency(report.daily_average)}

TOP EXPENSE CATEGORIES
----------------------
${report.top_expense_categories.map(cat => 
  `${cat.category}: ${formatCurrency(cat.amount)} (${cat.percentage.toFixed(1)}%)`
).join('\n')}

TOP INCOME CATEGORIES
---------------------
${report.top_income_categories.map(cat => 
  `${cat.category}: ${formatCurrency(cat.amount)} (${cat.percentage.toFixed(1)}%)`
).join('\n')}

BUDGET PERFORMANCE
------------------
${report.budget_performance.map(budget => 
  `${budget.category}: ${formatCurrency(budget.spent_amount)} / ${formatCurrency(budget.budget_amount)} (${budget.percentage.toFixed(1)}%) - ${budget.status.toUpperCase()}`
).join('\n')}

Generated on: ${new Date().toLocaleDateString()}
    `.trim();

    Alert.alert(
      'Export Report',
      'Report data has been prepared. In a production app, this would be saved to a file or shared.',
      [{ text: 'OK' }]
    );

    console.log('Monthly Report:', reportText);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const isCurrentMonth = () => {
    const now = new Date();
    return currentDate.getMonth() === now.getMonth() && 
           currentDate.getFullYear() === now.getFullYear();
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
            Monthly Report
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Financial overview and insights
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.exportButton, { backgroundColor: colors.primary }]}
          onPress={handleExportReport}
          disabled={!report}
        >
          <Download size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Month Navigation */}
      <View style={styles.monthNavigation}>
        <TouchableOpacity
          style={[styles.navButton, { backgroundColor: colors.surface }]}
          onPress={() => navigateMonth('prev')}
        >
          <ChevronLeft size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.monthDisplay}>
          <Text style={[styles.monthText, { color: colors.text }]}>
            {report ? `${report.month} ${report.year}` : 'Loading...'}
          </Text>
          {isCurrentMonth() && (
            <Text style={[styles.currentBadge, { color: colors.primary }]}>
              Current
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.navButton, { backgroundColor: colors.surface }]}
          onPress={() => navigateMonth('next')}
        >
          <ChevronRight size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Generating report...
            </Text>
          </View>
        ) : !report ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <FileText size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Data Available
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              No transactions found for this period
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryGrid}>
              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <TrendingUp size={24} color={colors.success} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Total Income
                </Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  {formatCurrency(report.total_income)}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <TrendingDown size={24} color={colors.error} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Total Expenses
                </Text>
                <Text style={[styles.summaryValue, { color: colors.error }]}>
                  {formatCurrency(report.total_expense)}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <DollarSign size={24} color={report.net_income >= 0 ? colors.success : colors.error} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Net Income
                </Text>
                <Text style={[
                  styles.summaryValue,
                  { color: report.net_income >= 0 ? colors.success : colors.error }
                ]}>
                  {formatCurrency(report.net_income)}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <Activity size={24} color={colors.primary} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Daily Average
                </Text>
                <Text style={[styles.summaryValue, { color: colors.primary }]}>
                  {formatCurrency(report.daily_average)}
                </Text>
              </View>
            </View>

            {/* Top Categories */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Top Expense Categories
              </Text>
              <View style={[styles.categoriesCard, { backgroundColor: colors.card }]}>
                {report.top_expense_categories.length === 0 ? (
                  <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
                    No expenses this month
                  </Text>
                ) : (
                  report.top_expense_categories.map((category, index) => (
                    <View key={index} style={styles.categoryRow}>
                      <Text style={[styles.categoryName, { color: colors.text }]}>
                        {category.category}
                      </Text>
                      <View style={styles.categoryAmount}>
                        <Text style={[styles.categoryValue, { color: colors.text }]}>
                          {formatCurrency(category.amount)}
                        </Text>
                        <Text style={[styles.categoryPercentage, { color: colors.textSecondary }]}>
                          {category.percentage.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>

            {/* Budget Performance */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Budget Performance
              </Text>
              <View style={styles.budgetList}>
                {report.budget_performance.length === 0 ? (
                  <View style={[styles.categoriesCard, { backgroundColor: colors.card }]}>
                    <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
                      No budgets set for this month
                    </Text>
                  </View>
                ) : (
                  report.budget_performance.map((budget, index) => (
                    <View
                      key={index}
                      style={[
                        styles.budgetCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: budget.status === 'over' ? colors.error :
                                       budget.status === 'on_track' ? colors.warning :
                                       colors.success + '33',
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <Text style={[styles.budgetName, { color: colors.text }]}>
                        {budget.category}
                      </Text>
                      <View style={styles.budgetProgress}>
                        <View style={styles.budgetInfo}>
                          <Text style={[styles.budgetSpent, { color: colors.text }]}>
                            {formatCurrency(budget.spent_amount)}
                          </Text>
                          <Text style={[styles.budgetLimit, { color: colors.textSecondary }]}>
                            / {formatCurrency(budget.budget_amount)}
                          </Text>
                        </View>
                        <Text style={[
                          styles.budgetPercentage,
                          {
                            color: budget.status === 'over' ? colors.error :
                                   budget.status === 'on_track' ? colors.warning :
                                   colors.success
                          }
                        ]}>
                          {budget.percentage.toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(budget.percentage, 100)}%`,
                              backgroundColor: budget.status === 'over' ? colors.error :
                                               budget.status === 'on_track' ? colors.warning :
                                               colors.success,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>

            {/* Statistics */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Statistics
              </Text>
              <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
                <View style={styles.statRow}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                    Total Transactions
                  </Text>
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {report.transaction_count}
                  </Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                    Average Transaction
                  </Text>
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {formatCurrency(report.transaction_count > 0 ? 
                      (report.total_expense + report.total_income) / report.transaction_count : 0)}
                  </Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                    Savings Rate
                  </Text>
                  <Text style={[
                    styles.statValue,
                    { color: report.total_income > 0 ? colors.success : colors.text }
                  ]}>
                    {report.total_income > 0 ? 
                      ((report.net_income / report.total_income) * 100).toFixed(1) : '0'}%
                  </Text>
                </View>
              </View>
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
  exportButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  monthDisplay: {
    flex: 1,
    alignItems: 'center',
  },
  monthText: {
    fontSize: 20,
    fontWeight: '700',
  },
  currentBadge: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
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
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    borderRadius: 16,
    elevation: 2,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    width: '47%',
    padding: 16,
    borderRadius: 16,
    elevation: 2,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  categoriesCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  noDataText: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  categoryAmount: {
    alignItems: 'flex-end',
  },
  categoryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoryPercentage: {
    fontSize: 13,
    opacity: 0.7,
  },
  budgetList: {
    gap: 12,
  },
  budgetCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  budgetName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  budgetProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetInfo: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  budgetSpent: {
    fontSize: 16,
    fontWeight: '700',
  },
  budgetLimit: {
    fontSize: 14,
    opacity: 0.7,
    marginLeft: 4,
  },
  budgetPercentage: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  statsCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  statLabel: {
    fontSize: 16,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
  },
});
