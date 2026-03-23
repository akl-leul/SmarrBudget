import { BarChart } from '@/components/BarChart';
import { FullPageLoader } from '@/components/LoadingAnimation';
import { PieChart } from '@/components/PieChart';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Transaction } from '@/types/database';
import React, { useEffect, useState } from 'react';
import {
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AnalyticsScreen() {
  const { colors } = useTheme();
  const { formatCurrency } = useCurrency();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    loadTransactions();
  }, [user, period]);

  const loadTransactions = async () => {
    if (!user) return;

    setLoading(true);

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate.toISOString().split('T')[0]);

    if (error) {
      console.error('Error loading transactions:', error);
      setTransactions([]);
      setLoading(false);
      return;
    }

    setTransactions(data || []);
    setLoading(false);
  };


  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expensesByCategory = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => {
      const category = t.category;
      acc[category] = (acc[category] || 0) + Number(t.amount);
      return acc;
    }, {} as Record<string, number>);

  const incomeByCategory = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => {
      const category = t.category;
      acc[category] = (acc[category] || 0) + Number(t.amount);
      return acc;
    }, {} as Record<string, number>);

  const categoryColors = [
    colors.primary,
    colors.secondary,
    colors.accent,
    colors.error,
    '#0EA5E9',
'#22C55E',
'#D946EF',
'#F43F5E',
'#EAB308',
'#FB923C',
'#4ADE80',
'#3B82F6',
'#A855F7',
'#FACC15',
'#0F766E',
'#1D4ED8',
'#7C3AED',
'#BE185D',
'#164E63',
  ];

  const pieChartData = Object.entries(expensesByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, amount], index) => ({
      label: category,
      value: amount,
      color: categoryColors[index % categoryColors.length],
    }));

  const incomePieChartData = Object.entries(incomeByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, amount], index) => ({
      label: category,
      value: amount,
      color: categoryColors[(index + 5) % categoryColors.length], // Use different colors
    }));

  const monthlyData: Record<string, { income: number; expense: number }> = {};
  transactions.forEach((t) => {
    const month = new Date(t.date).toLocaleDateString('en-US', {
      month: 'short',
    });
    if (!monthlyData[month]) {
      monthlyData[month] = { income: 0, expense: 0 };
    }
    if (t.type === 'income') {
      monthlyData[month].income += Number(t.amount);
    } else {
      monthlyData[month].expense += Number(t.amount);
    }
  });

  const barChartData = Object.entries(monthlyData).map(
    ([month, { income, expense }]) => [
      { label: month, value: income, color: colors.income },
      { label: '', value: expense, color: colors.expense },
    ]
  ).flat();

  return (
    loading ? (
      <FullPageLoader type="wave" />
    ) : (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>
        </View>

        <View style={styles.periodContainer}>
          {(['week', 'month', 'year'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.periodButton,
                period === p
                  ? { backgroundColor: colors.primary }
                  : { backgroundColor: colors.surface },
              ]}
              onPress={() => setPeriod(p)}
            >
              <Text
                style={[
                styles.periodButtonText,
                { color: period === p ? '#FFFFFF' : colors.text },
              ]}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadTransactions}
            tintColor={colors.primary}
          />
        }
      >
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Summary
          </Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                Total Income
              </Text>
              <Text style={[styles.summaryAmount, { color: colors.income }]}>
                {formatCurrency(totalIncome)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                Total Expense
              </Text>
              <Text style={[styles.summaryAmount, { color: colors.expense }]}>
                {formatCurrency(totalExpense)}
              </Text>
            </View>
          </View>
          <View style={styles.netIncome}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Net Income
            </Text>
            <Text
              style={[
                styles.summaryAmount,
                {
                  color:
                    totalIncome - totalExpense >= 0
                      ? colors.income
                      : colors.expense,
                },
              ]}
            >
              {formatCurrency(totalIncome - totalExpense)}
            </Text>
          </View>
        </View>

        {pieChartData.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Spending by Category
            </Text>
            <View style={styles.chartContainer}>
              <PieChart data={pieChartData} size={200} />
            </View>
            <View style={styles.legend}>
              {pieChartData.map((item, index) => (
                <View key={index} style={styles.legendItem}>
                  <View
                    style={[styles.legendColor, { backgroundColor: item.color }]}
                  />
                  <Text style={[styles.legendLabel, { color: colors.text }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.legendValue, { color: colors.textSecondary }]}>
                    {formatCurrency(item.value)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {incomePieChartData.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Income by Category
            </Text>
            <View style={styles.chartContainer}>
              <PieChart data={incomePieChartData} size={200} />
            </View>
            <View style={styles.legend}>
              {incomePieChartData.map((item, index) => (
                <View key={index} style={styles.legendItem}>
                  <View
                    style={[styles.legendColor, { backgroundColor: item.color }]}
                  />
                  <Text style={[styles.legendLabel, { color: colors.text }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.legendValue, { color: colors.textSecondary }]}>
                    {formatCurrency(item.value)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {barChartData.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Income vs Expense
            </Text>
            <BarChart data={barChartData} height={200} />
            <View style={styles.barLegend}>
              <View style={styles.barLegendItem}>
                <View
                  style={[styles.legendColor, { backgroundColor: colors.income }]}
                />
                <Text style={[styles.legendLabel, { color: colors.text }]}>
                  Income
                </Text>
              </View>
              <View style={styles.barLegendItem}>
                <View
                  style={[styles.legendColor, { backgroundColor: colors.expense }]}
                />
                <Text style={[styles.legendLabel, { color: colors.text }]}>
                  Expense
                </Text>
              </View>
            </View>
          </View>
        )}

        {transactions.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No data available for this period
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
  },
  periodContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
  },
  netIncome: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  chartCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  legend: {
    marginTop: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  legendLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  legendValue: {
    fontSize: 14,
  },
  barLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 16,
  },
  barLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyState: {
    padding: 48,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
});
