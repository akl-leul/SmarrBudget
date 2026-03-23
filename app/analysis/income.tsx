import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    Activity,
    ArrowLeft,
    Award,
    Briefcase,
    Calendar,
    DollarSign,
    Filter,
    Gift,
    MoreHorizontal,
    PiggyBank,
    TrendingDown,
    TrendingUp,
    type LucideIcon as LucideIconType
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

interface IncomeAnalysis {
  total_income: number;
  average_daily: number;
  average_transaction: number;
  transaction_count: number;
  categories: Array<{
    name: string;
    amount: number;
    percentage: number;
    count: number;
    icon: LucideIconType;
    trend: 'up' | 'down' | 'stable';
    trend_percentage: number;
  }>;
  monthly_trend: Array<{
    month: string;
    amount: number;
    count: number;
  }>;
  consistency_score: number;
  income_sources: Array<{
    source: string;
    amount: number;
    percentage: number;
    frequency: string;
  }>;
  top_transactions: Array<{
    id: string;
    category: string;
    amount: number;
    note: string;
    date: string;
  }>;
}

interface FilterOptions {
  period: 'current_month' | 'last_3_months' | 'last_6_months' | 'year' | 'all';
  category: string;
}

const categoryIcons: {[key: string]: LucideIconType} = {
  'Salary': Briefcase,
  'Business': PiggyBank,
  'Investment': TrendingUp,
  'Gift': Gift,
  'Bonus': Award,
  'Other': MoreHorizontal,
};

export default function IncomeAnalysisScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<IncomeAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterOptions>({
    period: 'current_month',
    category: 'all',
  });
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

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
        .eq('type', 'income')
        .order('date', { ascending: false });

      if (error) throw error;

      // Filter transactions based on selected period
      const filteredTransactions = filterTransactionsByPeriod(transactions || [], filters.period);
      
      // Filter by category if specified
      const categoryFilteredTransactions = filters.category === 'all' 
        ? filteredTransactions
        : filteredTransactions.filter(t => t.category === filters.category);

      // Extract unique categories
      const categories = [...new Set((transactions || []).map(t => t.category))];
      setAvailableCategories(categories);

      // Analyze income
      const analysisData = analyzeIncome(categoryFilteredTransactions);
      setAnalysis(analysisData);
    } catch (error) {
      console.error('Error loading analysis:', error);
      Alert.alert('Error', 'Failed to load income analysis');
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

  const analyzeIncome = (transactions: any[]): IncomeAnalysis => {
    if (transactions.length === 0) {
      return {
        total_income: 0,
        average_daily: 0,
        average_transaction: 0,
        transaction_count: 0,
        categories: [],
        monthly_trend: [],
        consistency_score: 0,
        income_sources: [],
        top_transactions: [],
      };
    }

    const totalIncome = transactions.reduce((sum, t) => sum + t.amount, 0);
    const transactionCount = transactions.length;
    const averageTransaction = totalIncome / transactionCount;

    // Calculate date range for daily average
    const dates = transactions.map(t => new Date(t.date));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    const daysDiff = Math.max(1, Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)));
    const averageDaily = totalIncome / daysDiff;

    // Analyze categories
    const categoryData: {[key: string]: {amount: number, count: number}} = {};
    transactions.forEach(transaction => {
      if (!categoryData[transaction.category]) {
        categoryData[transaction.category] = { amount: 0, count: 0 };
      }
      categoryData[transaction.category].amount += transaction.amount;
      categoryData[transaction.category].count += 1;
    });

    const categories = Object.entries(categoryData).map(([name, data]) => {
      const percentage = totalIncome > 0 ? (data.amount / totalIncome) * 100 : 0;
      const icon = categoryIcons[name] || MoreHorizontal;
      
      // Calculate trend for this category
      const { trend, trendPercentage } = calculateCategoryTrend(
        transactions.filter(t => t.category === name)
      );

      return {
        name,
        amount: data.amount,
        percentage,
        count: data.count,
        icon,
        trend,
        trend_percentage: trendPercentage,
      };
    }).sort((a, b) => b.amount - a.amount);

    // Generate monthly trend
    const monthlyTrend = generateMonthlyTrend(transactions);

    // Calculate consistency score
    const consistencyScore = calculateConsistencyScore(transactions);

    // Analyze income sources
    const incomeSources = analyzeIncomeSources(transactions);

    // Get top transactions
    const topTransactions = transactions
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map(t => ({
        id: t.id,
        category: t.category,
        amount: t.amount,
        note: t.note || '',
        date: t.date,
      }));

    return {
      total_income: totalIncome,
      average_daily: averageDaily,
      average_transaction: averageTransaction,
      transaction_count: transactionCount,
      categories,
      monthly_trend: monthlyTrend,
      consistency_score: consistencyScore,
      income_sources: incomeSources,
      top_transactions: topTransactions,
    };
  };

  const calculateCategoryTrend = (categoryTransactions: any[]): { trend: 'up' | 'down' | 'stable', trendPercentage: number } => {
    if (categoryTransactions.length < 2) return { trend: 'stable', trendPercentage: 0 };

    const sortedTransactions = [...categoryTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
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

  const generateMonthlyTrend = (transactions: any[]) => {
    const monthlyData: {[key: string]: {amount: number, count: number}} = {};
    
    transactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { amount: 0, count: 0 };
      }
      monthlyData[monthKey].amount += transaction.amount;
      monthlyData[monthKey].count += 1;
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => {
        const [year, monthNum] = month.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return {
          month: monthNames[parseInt(monthNum) - 1] + ' ' + year.slice(-2),
          amount: data.amount,
          count: data.count,
        };
      })
      .slice(-6); // Last 6 months
  };

  const calculateConsistencyScore = (transactions: any[]): number => {
    if (transactions.length < 2) return 0;

    // Group by month
    const monthlyAmounts: {[key: string]: number} = {};
    transactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyAmounts[monthKey] = (monthlyAmounts[monthKey] || 0) + transaction.amount;
    });

    const amounts = Object.values(monthlyAmounts);
    if (amounts.length < 2) return 0;

    // Calculate coefficient of variation (lower is more consistent)
    const mean = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
    const variance = amounts.reduce((sum, amount) => sum + Math.pow(amount - mean, 2), 0) / amounts.length;
    const standardDeviation = Math.sqrt(variance);
    const coefficientOfVariation = mean > 0 ? (standardDeviation / mean) : 0;

    // Convert to score (0-100, where 100 is most consistent)
    const score = Math.max(0, Math.min(100, 100 - (coefficientOfVariation * 100)));
    return Math.round(score);
  };

  const analyzeIncomeSources = (transactions: any[]) => {
    const sourceData: {[key: string]: {amount: number, count: number, dates: string[]}} = {};
    
    transactions.forEach(transaction => {
      const source = transaction.category; // Using category as source
      if (!sourceData[source]) {
        sourceData[source] = { amount: 0, count: 0, dates: [] };
      }
      sourceData[source].amount += transaction.amount;
      sourceData[source].count += 1;
      sourceData[source].dates.push(transaction.date);
    });

    const totalIncome = transactions.reduce((sum, t) => sum + t.amount, 0);

    return Object.entries(sourceData).map(([source, data]) => {
      const percentage = totalIncome > 0 ? (data.amount / totalIncome) * 100 : 0;
      
      // Determine frequency
      const dates = data.dates.map(d => new Date(d)).sort((a, b) => a.getTime() - b.getTime());
      let frequency = 'Irregular';
      
      if (dates.length >= 2) {
        const intervals = [];
        for (let i = 1; i < dates.length; i++) {
          intervals.push(dates[i].getTime() - dates[i-1].getTime());
        }
        const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
        
        if (avgInterval <= 7 * 24 * 60 * 60 * 1000) frequency = 'Weekly';
        else if (avgInterval <= 31 * 24 * 60 * 60 * 1000) frequency = 'Monthly';
        else if (avgInterval <= 92 * 24 * 60 * 60 * 1000) frequency = 'Quarterly';
        else frequency = 'Irregular';
      }

      return {
        source,
        amount: data.amount,
        percentage,
        frequency,
      };
    }).sort((a, b) => b.amount - a.amount);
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
      case 'up': return colors.success; // Up is good for income
      case 'down': return colors.error; // Down is bad for income
      default: return colors.textSecondary;
    }
  };

  const getConsistencyColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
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
            Income Analysis
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Track your earnings and revenue streams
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
              Category
            </Text>
            <View style={styles.filterOptions}>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  {
                    backgroundColor: filters.category === 'all' ? colors.primary : colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => handleFilterChange('category', 'all')}
              >
                <Text style={[
                  styles.filterOptionText,
                  {
                    color: filters.category === 'all' ? '#FFFFFF' : colors.text,
                  },
                ]}>
                  All
                </Text>
              </TouchableOpacity>
              {availableCategories.slice(0, 3).map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.filterOption,
                    {
                      backgroundColor: filters.category === category ? colors.primary : colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleFilterChange('category', category)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    {
                      color: filters.category === category ? '#FFFFFF' : colors.text,
                    },
                  ]}>
                    {category}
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
              Analyzing income...
            </Text>
          </View>
        ) : !analysis ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Briefcase size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Data Available
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              No income transactions found for the selected period
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryCards}>
              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <DollarSign size={24} color={colors.success} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Total Income
                </Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  {formatCurrency(analysis.total_income)}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <Calendar size={24} color={colors.warning} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Daily Average
                </Text>
                <Text style={[styles.summaryValue, { color: colors.warning }]}>
                  {formatCurrency(analysis.average_daily)}
                </Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <View style={styles.summaryIcon}>
                  <Activity size={24} color={colors.primary} />
                </View>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Consistency
                </Text>
                <Text style={[
                  styles.summaryValue,
                  { color: getConsistencyColor(analysis.consistency_score) }
                ]}>
                  {analysis.consistency_score}%
                </Text>
              </View>
            </View>

            {/* Income Sources */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Income Sources
              </Text>
              <View style={styles.sourcesList}>
                {analysis.income_sources.map((source, index) => (
                  <View
                    key={index}
                    style={[styles.sourceCard, { backgroundColor: colors.card }]}
                  >
                    <View style={styles.sourceHeader}>
                      <Text style={[styles.sourceName, { color: colors.text }]}>
                        {source.source}
                      </Text>
                      <View style={styles.sourceFrequency}>
                        <Text style={[styles.frequencyText, { color: colors.textSecondary }]}>
                          {source.frequency}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.sourceAmount}>
                      <Text style={[styles.amountValue, { color: colors.success }]}>
                        {formatCurrency(source.amount)}
                      </Text>
                      <Text style={[styles.amountPercentage, { color: colors.textSecondary }]}>
                        {source.percentage.toFixed(1)}% of total
                      </Text>
                    </View>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${source.percentage}%`,
                            backgroundColor: colors.success,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Categories Breakdown */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Categories Breakdown
              </Text>
              <View style={styles.categoriesList}>
                {analysis.categories.map((category, index) => (
                  <View
                    key={index}
                    style={[styles.categoryCard, { backgroundColor: colors.card }]}
                  >
                    <View style={styles.categoryHeader}>
                      <View style={styles.categoryInfo}>
                        <View style={styles.categoryIcon}>
                          <category.icon size={20} color={colors.primary} />
                        </View>
                        <View>
                          <Text style={[styles.categoryName, { color: colors.text }]}>
                            {category.name}
                          </Text>
                          <Text style={[styles.categoryCount, { color: colors.textSecondary }]}>
                            {category.count} transactions
                          </Text>
                        </View>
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

                    <View style={styles.categoryAmount}>
                      <Text style={[styles.amountValue, { color: colors.text }]}>
                        {formatCurrency(category.amount)}
                      </Text>
                      <Text style={[styles.amountPercentage, { color: colors.textSecondary }]}>
                        {category.percentage.toFixed(1)}% of total
                      </Text>
                    </View>

                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${category.percentage}%`,
                            backgroundColor: colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Monthly Trend */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Monthly Trend
              </Text>
              <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
                <View style={styles.chartBars}>
                  {analysis.monthly_trend.map((data, idx) => {
                    const maxValue = Math.max(...analysis.monthly_trend.map(d => d.amount));
                    const height = maxValue > 0 ? (data.amount / maxValue) * 100 : 0;
                    
                    return (
                      <View key={idx} style={styles.chartBar}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height,
                              backgroundColor: colors.success,
                            },
                          ]}
                        />
                        <Text style={[styles.barLabel, { color: colors.textSecondary }]}>
                          {data.month.split(' ')[0]}
                        </Text>
                        <Text style={[styles.barAmount, { color: colors.text }]}>
                          {formatCurrency(data.amount)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Top Transactions */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Top Income
              </Text>
              <View style={styles.transactionsList}>
                {analysis.top_transactions.map((transaction, index) => (
                  <View
                    key={transaction.id}
                    style={[styles.transactionCard, { backgroundColor: colors.card }]}
                  >
                    <View style={styles.transactionInfo}>
                      <Text style={[styles.transactionCategory, { color: colors.text }]}>
                        {transaction.category}
                      </Text>
                      <Text style={[styles.transactionNote, { color: colors.textSecondary }]}>
                        {transaction.note || 'No note'}
                      </Text>
                      <Text style={[styles.transactionDate, { color: colors.textSecondary }]}>
                        {new Date(transaction.date).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={[styles.transactionAmount, { color: colors.success }]}>
                      {formatCurrency(transaction.amount)}
                    </Text>
                  </View>
                ))}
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  sourcesList: {
    gap: 12,
  },
  sourceCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  sourceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sourceName: {
    fontSize: 16,
    fontWeight: '700',
  },
  sourceFrequency: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  frequencyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sourceAmount: {
    marginBottom: 8,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  amountPercentage: {
    fontSize: 13,
    opacity: 0.7,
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
  categoriesList: {
    gap: 12,
  },
  categoryCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoryCount: {
    fontSize: 13,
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
  categoryAmount: {
    marginBottom: 8,
  },
  chartCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
  },
  chartBar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 4,
  },
  barFill: {
    width: 24,
    borderRadius: 4,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 10,
    marginBottom: 4,
  },
  barAmount: {
    fontSize: 10,
    fontWeight: '600',
  },
  transactionsList: {
    gap: 8,
  },
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionCategory: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionNote: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    opacity: 0.5,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
});
