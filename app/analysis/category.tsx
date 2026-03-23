import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    Activity,
    ArrowLeft,
    DollarSign,
    Filter,
    PieChart as PieChartIcon,
    TrendingDown,
    TrendingUp
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

interface CategoryAnalysis {
  category: string;
  total_amount: number;
  transaction_count: number;
  average_transaction: number;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
  trend_percentage: number;
  monthly_data: Array<{
    month: string;
    amount: number;
  }>;
}

interface FilterOptions {
  period: 'current_month' | 'last_3_months' | 'last_6_months' | 'year' | 'all';
  type: 'all' | 'income' | 'expense';
}

export default function CategoryAnalysisScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<CategoryAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterOptions>({
    period: 'current_month',
    type: 'all',
  });
  const [selectedCategory, setSelectedCategory] = useState<CategoryAnalysis | null>(null);

  useEffect(() => {
    loadAnalysis();
  }, [filters]);

  const loadAnalysis = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) throw error;

      // Filter transactions based on selected period
      const filteredTransactions = filterTransactionsByPeriod(transactions || [], filters.period);
      
      // Filter by type if specified
      const typeFilteredTransactions = filters.type === 'all' 
        ? filteredTransactions
        : filteredTransactions.filter(t => t.type === filters.type);

      // Analyze categories
      const analysisData = analyzeCategories(typeFilteredTransactions);
      setAnalysis(analysisData);
    } catch (error) {
      console.error('Error loading analysis:', error);
      Alert.alert('Error', 'Failed to load category analysis');
    } finally {
      setLoading(false);
    }
  };

  const filterTransactionsByPeriod = (transactions: any[], period: string) => {
    const now = new Date();
    const startDate = new Date();

    switch (period) {
      case 'current_month':
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'last_3_months':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'last_6_months':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear(), 0, 1);
        break;
      case 'all':
        return transactions;
    }

    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= startDate && transactionDate <= now;
    });
  };

  const analyzeCategories = (transactions: any[]): CategoryAnalysis[] => {
    // Group transactions by category
    const categoryData: {[key: string]: any[]} = {};
    
    transactions.forEach(transaction => {
      if (!categoryData[transaction.category]) {
        categoryData[transaction.category] = [];
      }
      categoryData[transaction.category].push(transaction);
    });

    // Calculate totals and percentages
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    const analysis: CategoryAnalysis[] = Object.entries(categoryData).map(([category, categoryTransactions]) => {
      const totalAmount = categoryTransactions.reduce((sum, t) => sum + t.amount, 0);
      const transactionCount = categoryTransactions.length;
      const averageTransaction = totalAmount / transactionCount;
      const percentage = totalAmount > 0 ? (totalAmount / transactions.reduce((sum, t) => sum + t.amount, 0)) * 100 : 0;

      // Calculate trend (compare with previous period)
      const { trend, trendPercentage } = calculateTrend(categoryTransactions);
      
      // Generate monthly data for trend visualization
      const monthlyData = generateMonthlyData(categoryTransactions);

      return {
        category,
        total_amount: totalAmount,
        transaction_count: transactionCount,
        average_transaction: averageTransaction,
        percentage,
        trend,
        trend_percentage: trendPercentage,
        monthly_data: monthlyData,
      };
    });

    return analysis.sort((a, b) => b.total_amount - a.total_amount);
  };

  const calculateTrend = (transactions: any[]): { trend: 'up' | 'down' | 'stable', trendPercentage: number } => {
    if (transactions.length < 2) return { trend: 'stable', trendPercentage: 0 };

    const sortedTransactions = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const midPoint = Math.floor(sortedTransactions.length / 2);
    
    const firstHalf = sortedTransactions.slice(0, midPoint);
    const secondHalf = sortedTransactions.slice(midPoint);

    const firstHalfTotal = firstHalf.reduce((sum, t) => sum + t.amount, 0);
    const secondHalfTotal = secondHalf.reduce((sum, t) => sum + t.amount, 0);

    if (firstHalfTotal === 0) return { trend: 'stable', trendPercentage: 0 };

    const percentageChange = ((secondHalfTotal - firstHalfTotal) / firstHalfTotal) * 100;

    if (Math.abs(percentageChange) < 5) return { trend: 'stable', trendPercentage: percentageChange };
    return { trend: percentageChange > 0 ? 'up' : 'down', trendPercentage: percentageChange };
  };

  const generateMonthlyData = (transactions: any[]) => {
    const monthlyData: {[key: string]: number} = {};
    
    transactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + transaction.amount;
    });

    return Object.entries(monthlyData)
      .map(([month, amount]) => {
        const [year, monthNum] = month.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return {
          month: monthNames[parseInt(monthNum) - 1] + ' ' + year.slice(-2),
          amount,
        };
      })
      .slice(-6); // Last 6 months
  };

  const handleFilterChange = (filterType: keyof FilterOptions, value: string) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
  };

  const renderTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUp size={16} color={colors.success} />;
      case 'down':
        return <TrendingDown size={16} color={colors.error} />;
      default:
        return <Activity size={16} color={colors.textSecondary} />;
    }
  };

  const getTrendColor = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return colors.success;
      case 'down': return colors.error;
      default: return colors.textSecondary;
    }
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
            Category Analysis
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Deep dive into spending patterns
          </Text>
        </View>
        <View style={[styles.filterButton, { backgroundColor: colors.primary }]}>
          <Filter size={20} color="#FFFFFF" />
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterGroup}>
            <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>
              Period
            </Text>
            <View style={styles.filterOptions}>
              {[
                { key: 'current_month', label: 'This Month' },
                { key: 'last_3_months', label: '3 Months' },
                { key: 'last_6_months', label: '6 Months' },
                { key: 'year', label: 'Year' },
                { key: 'all', label: 'All Time' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterOption,
                    {
                      backgroundColor: filters.period === option.key ? colors.primary : colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleFilterChange('period', option.key)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    {
                      color: filters.period === option.key ? '#FFFFFF' : colors.text,
                    },
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>
              Type
            </Text>
            <View style={styles.filterOptions}>
              {[
                { key: 'all', label: 'All' },
                { key: 'income', label: 'Income' },
                { key: 'expense', label: 'Expense' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterOption,
                    {
                      backgroundColor: filters.type === option.key ? colors.primary : colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleFilterChange('type', option.key)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    {
                      color: filters.type === option.key ? '#FFFFFF' : colors.text,
                    },
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Analyzing categories...
            </Text>
          </View>
        ) : analysis.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <PieChartIcon size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Data Available
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              No transactions found for the selected period
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryCards}>
              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <PieChartIcon size={24} color={colors.primary} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Total Categories
                </Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>
                  {analysis.length}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <DollarSign size={24} color={colors.success} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Total Amount
                </Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  {formatCurrency(analysis.reduce((sum, cat) => sum + cat.total_amount, 0))}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <Activity size={24} color={colors.warning} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Avg per Category
                </Text>
                <Text style={[styles.summaryValue, { color: colors.warning }]}>
                  {formatCurrency(analysis.length > 0 ? 
                    analysis.reduce((sum, cat) => sum + cat.total_amount, 0) / analysis.length : 0)}
                </Text>
              </View>
            </View>

            {/* Category List */}
            <View style={styles.categoriesList}>
              {analysis.map((category, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.categoryCard,
                    { backgroundColor: colors.card },
                    selectedCategory?.category === category.category && {
                      borderColor: colors.primary,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelectedCategory(
                    selectedCategory?.category === category.category ? null : category
                  )}
                >
                  <View style={styles.categoryHeader}>
                    <View style={styles.categoryInfo}>
                      <Text style={[styles.categoryName, { color: colors.text }]}>
                        {category.category}
                      </Text>
                      <Text style={[styles.categoryPercentage, { color: colors.textSecondary }]}>
                        {category.percentage.toFixed(1)}% of total
                      </Text>
                    </View>
                    <View style={styles.categoryTrend}>
                      {renderTrendIcon(category.trend)}
                      <Text style={[
                        styles.trendText,
                        { color: getTrendColor(category.trend) },
                      ]}>
                        {category.trend === 'stable' ? '0%' : 
                         `${Math.abs(category.trend_percentage).toFixed(1)}%`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryDetails}>
                    <View style={styles.detailRow}>
                      <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                          Total
                        </Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>
                          {formatCurrency(category.total_amount)}
                        </Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                          Transactions
                        </Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>
                          {category.transaction_count}
                        </Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                          Average
                        </Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>
                          {formatCurrency(category.average_transaction)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Monthly Trend Chart (simplified) */}
                  {selectedCategory?.category === category.category && category.monthly_data.length > 0 && (
                    <View style={styles.monthlyChart}>
                      <Text style={[styles.chartTitle, { color: colors.text }]}>
                        Monthly Trend
                      </Text>
                      <View style={styles.chartBars}>
                        {category.monthly_data.map((data, idx) => {
                          const maxValue = Math.max(...category.monthly_data.map(d => d.amount));
                          const height = maxValue > 0 ? (data.amount / maxValue) * 60 : 0;
                          
                          return (
                            <View key={idx} style={styles.chartBar}>
                              <View
                                style={[
                                  styles.barFill,
                                  {
                                    height,
                                    backgroundColor: colors.primary,
                                  },
                                ]}
                              />
                              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>
                                {data.month.split(' ')[0]}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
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
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  filtersContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  filterGroup: {
    marginRight: 20,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  filterOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterOptionText: {
    fontSize: 13,
    fontWeight: '600',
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
  summaryCards: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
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
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoriesList: {
    gap: 16,
    paddingBottom: 20,
  },
  categoryCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryPercentage: {
    fontSize: 14,
    opacity: 0.7,
  },
  categoryTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trendText: {
    fontSize: 13,
    fontWeight: '600',
  },
  categoryDetails: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  monthlyChart: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 80,
  },
  chartBar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
  },
  barFill: {
    width: 20,
    borderRadius: 4,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 10,
  },
});
