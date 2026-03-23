import { Transaction } from '@/types/database';
import {
    InsightNarrative,
    SpendingAlert,
    SpendingInsightsSnapshot,
    SpendingSuggestion,
    WeeklySpendingSnapshot,
} from '@/types/insights';

const AI_VERSION = 'Sienna-AI/1.0';
const MS_IN_DAY = 24 * 60 * 60 * 1000;
const WEEKS_TO_ANALYZE = 4;

type RollingWindow = {
  current: Record<string, number>;
  previous: Record<string, number>;
};

function normalizeDate(date: string | Date) {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function getWeekRange(date: Date) {
  const day = date.getUTCDay();
  const start = new Date(date);
  start.setUTCDate(date.getUTCDate() - day);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
    label: `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })}`,
  };
}

function buildWeeklySnapshots(transactions: Transaction[]): WeeklySpendingSnapshot[] {
  const snapshots: WeeklySpendingSnapshot[] = [];
  const now = new Date();

  for (let i = 0; i < WEEKS_TO_ANALYZE; i++) {
    const weekStart = new Date(now);
    weekStart.setUTCDate(now.getUTCDate() - i * 7);
    const { start, end, label } = getWeekRange(weekStart);

    const weekTransactions = transactions.filter((t) => {
      const normalized = normalizeDate(t.date);
      return normalized >= new Date(start) && normalized <= new Date(end);
    });

    const income = weekTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expense = weekTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    snapshots.unshift({
      weekLabel: label,
      weekStart: start,
      weekEnd: end,
      income,
      expense,
      net: income - expense,
    });
  }

  return snapshots;
}

function buildRollingWindow(transactions: Transaction[], days: number): RollingWindow {
  const now = new Date();
  const currentStart = new Date(now.getTime() - days * MS_IN_DAY);
  const previousStart = new Date(currentStart.getTime() - days * MS_IN_DAY);

  const window: RollingWindow = {
    current: {},
    previous: {},
  };

  transactions.forEach((t) => {
    if (t.type !== 'expense') return;
    const category = t.category || 'Other';
    const date = normalizeDate(t.date);
    const amount = Number(t.amount);

    if (date >= currentStart && date <= now) {
      window.current[category] = (window.current[category] || 0) + amount;
    } else if (date >= previousStart && date < currentStart) {
      window.previous[category] = (window.previous[category] || 0) + amount;
    }
  });

  return window;
}

function calculateAlerts(window: RollingWindow, transactions: Transaction[]): SpendingAlert[] {
  const alerts: SpendingAlert[] = [];

  // Calculate average spending per category to determine if current spending is unusual
  const categoryAverages: Record<string, { total: number; count: number }> = {};
  const now = new Date();
  const sixMonthsAgo = new Date(now.getTime() - 180 * MS_IN_DAY);
  
  transactions.forEach((t) => {
    if (t.type !== 'expense') return;
    const date = normalizeDate(t.date);
    if (date < sixMonthsAgo) return;
    
    const category = t.category || 'Other';
    if (!categoryAverages[category]) {
      categoryAverages[category] = { total: 0, count: 0 };
    }
    categoryAverages[category].total += Number(t.amount);
    categoryAverages[category].count += 1;
  });

  Object.keys(window.current).forEach((category) => {
    const currentValue = window.current[category];
    const previousValue = window.previous[category] || 0.01;
    const change = ((currentValue - previousValue) / previousValue) * 100;

    // More intelligent threshold based on category importance
    const avgData = categoryAverages[category];
    const monthlyAverage = avgData ? (avgData.total / Math.max(avgData.count / 30, 1)) * 30 : 0;
    const threshold = Math.max(50, monthlyAverage * 0.1); // At least $50 or 10% of average

    if (currentValue < threshold) return; // ignore low volume or normal spending

    // Calculate if spending is significantly above average
    const aboveAverage = avgData && currentValue > monthlyAverage * 1.2;
    const significantChange = change > 15 || (change > 10 && aboveAverage);

    if (significantChange) {
      const severity: 'low' | 'medium' | 'high' = 
        change > 40 || (change > 25 && aboveAverage) ? 'high' :
        change > 20 || (change > 15 && aboveAverage) ? 'medium' : 'low';

      const insight = 
        change > 40
          ? `Your ${category} spending has surged ${change.toFixed(0)}%. Review recent transactions to identify unnecessary expenses.`
          : change > 25
          ? `Consider setting a monthly budget limit for ${category} to prevent overspending.`
          : `Monitor ${category} expenses closely. Small daily reductions can add up significantly.`;

      alerts.push({
        id: `${category}-${Date.now()}-${Math.random()}`,
        category,
        description: `Spending increased ${change.toFixed(1)}% compared to last month${aboveAverage ? ' and is above your average' : ''}.`,
        changePercentage: change,
        severity,
        insight,
      });
    }
  });

  return alerts.sort((a, b) => {
    // Sort by severity first, then by change percentage
    const severityOrder = { high: 3, medium: 2, low: 1 };
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[b.severity] - severityOrder[a.severity];
    }
    return b.changePercentage - a.changePercentage;
  }).slice(0, 5); // Show top 5 alerts
}

function calculateSuggestions(transactions: Transaction[]): SpendingSuggestion[] {
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * MS_IN_DAY);
  const last60Days = new Date(now.getTime() - 60 * MS_IN_DAY);
  
  const expensesByCategory: Record<string, { current: number; previous: number; count: number }> = {};

  transactions.forEach((t) => {
    if (t.type !== 'expense') return;
    const date = normalizeDate(t.date);
    const category = t.category || 'Other';
    const amount = Number(t.amount);
    
    if (!expensesByCategory[category]) {
      expensesByCategory[category] = { current: 0, previous: 0, count: 0 };
    }
    
    if (date >= last30Days) {
      expensesByCategory[category].current += amount;
      expensesByCategory[category].count += 1;
    } else if (date >= last60Days) {
      expensesByCategory[category].previous += amount;
    }
  });

  const totalExpense = Object.values(expensesByCategory).reduce((sum, val) => sum + val.current, 0) || 1;
  const suggestions: SpendingSuggestion[] = [];

  // Generate suggestions for top spending categories
  Object.entries(expensesByCategory)
    .sort((a, b) => b[1].current - a[1].current)
    .slice(0, 6)
    .forEach(([category, data], index) => {
      const percentage = ((data.current / totalExpense) * 100);
      const avgPerTransaction = data.count > 0 ? data.current / data.count : 0;
      const trend = data.previous > 0 ? ((data.current - data.previous) / data.previous) * 100 : 0;
      
      // Only suggest for categories that are significant (>5% of spending) or trending up
      if (percentage < 5 && trend < 10) return;

      let title = '';
      let action = '';
      let savings = 0;
      
      if (trend > 20) {
        // Spending is increasing rapidly
        title = `Control ${category} growth`;
        action = `Reduce ${category} spending by 20% to save ${(data.current * 0.2).toFixed(2)} this month.`;
        savings = data.current * 0.2;
      } else if (percentage > 20) {
        // Large portion of spending
        title = `Optimize ${category} expenses`;
        action = `Cut ${category} costs by 15% through better planning and comparison shopping.`;
        savings = data.current * 0.15;
      } else if (avgPerTransaction > 50) {
        // High per-transaction average
        title = `Review ${category} purchases`;
        action = `Look for lower-cost alternatives or bundle purchases to reduce ${category} expenses by 10%.`;
        savings = data.current * 0.1;
      } else {
        // General optimization
        title = `Fine-tune ${category} spending`;
        action = `Set a monthly limit of ${(data.current * 0.9).toFixed(2)} for ${category} to save ${(data.current * 0.1).toFixed(2)}.`;
        savings = data.current * 0.1;
      }

      suggestions.push({
        id: `${category}-${index}-${Date.now()}`,
        title,
        description: `${category} represents ${percentage.toFixed(1)}% of your spending${trend > 0 ? ` (up ${trend.toFixed(0)}% from last month)` : trend < 0 ? ` (down ${Math.abs(trend).toFixed(0)}% from last month)` : ''}.`,
        action,
        potentialSavings: savings,
      });
    });

  return suggestions.slice(0, 4);
}

function getTopCategories(transactions: Transaction[]) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totals: Record<string, number> = {};

  expenses.forEach((t) => {
    totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
  });

  return Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, total]) => {
      const recent = transactions.filter(
        (t) =>
          t.type === 'expense' &&
          t.category === category &&
          normalizeDate(t.date) >= new Date(Date.now() - 30 * MS_IN_DAY)
      );
      const earlier = transactions.filter(
        (t) =>
          t.type === 'expense' &&
          t.category === category &&
          normalizeDate(t.date) < new Date(Date.now() - 30 * MS_IN_DAY) &&
          normalizeDate(t.date) >= new Date(Date.now() - 60 * MS_IN_DAY)
      );

      const recentTotal = recent.reduce((sum, t) => sum + Number(t.amount), 0);
      const earlierTotal = earlier.reduce((sum, t) => sum + Number(t.amount), 0) || 0.01;

      return {
        category,
        total,
        trend: ((recentTotal - earlierTotal) / earlierTotal) * 100,
      };
    });
}

function buildNarrative(
  weeklySnapshots: WeeklySpendingSnapshot[], 
  alerts: SpendingAlert[],
  transactions: Transaction[]
): InsightNarrative {
  const latest = weeklySnapshots[weeklySnapshots.length - 1];
  const previous = weeklySnapshots[weeklySnapshots.length - 2];
  const twoWeeksAgo = weeklySnapshots[weeklySnapshots.length - 3];
  
  const weekTrend =
    latest && previous
      ? ((latest.expense - previous.expense) / Math.max(previous.expense, 1)) * 100
      : 0;
  
  const twoWeekTrend =
    latest && twoWeeksAgo
      ? ((latest.expense - twoWeeksAgo.expense) / Math.max(twoWeeksAgo.expense, 1)) * 100
      : 0;

  // Calculate average weekly spending
  const avgWeeklyExpense = weeklySnapshots.length > 0
    ? weeklySnapshots.reduce((sum, s) => sum + s.expense, 0) / weeklySnapshots.length
    : 0;

  // Calculate income vs expense ratio
  const avgWeeklyIncome = weeklySnapshots.length > 0
    ? weeklySnapshots.reduce((sum, s) => sum + s.income, 0) / weeklySnapshots.length
    : 0;
  
  const savingsRate = avgWeeklyIncome > 0
    ? ((avgWeeklyIncome - avgWeeklyExpense) / avgWeeklyIncome) * 100
    : 0;

  // Determine headline based on multiple factors
  let headline = '';
  let summary = '';
  
  if (alerts.length > 0 && alerts[0].severity === 'high') {
    headline = `⚠️ ${alerts[0].category} needs immediate attention`;
    summary = `Your spending in ${alerts[0].category} has increased significantly. Review recent transactions and consider setting stricter limits.`;
  } else if (weekTrend > 15) {
    headline = 'Spending is accelerating — time to apply the brakes';
    summary = 'Your expenses grew faster than usual this week. Focus on the highlighted categories to get back on track.';
  } else if (weekTrend < -15) {
    headline = 'Excellent progress! Spending is trending down';
    summary = `You've reduced expenses by ${Math.abs(weekTrend).toFixed(0)}% this week. Keep this momentum going!`;
  } else if (savingsRate > 20) {
    headline = 'Strong savings rate — you\'re building wealth';
    summary = `You're saving ${savingsRate.toFixed(0)}% of your income. Consider investing the surplus for long-term growth.`;
  } else if (savingsRate < 0) {
    headline = 'Spending exceeds income — action needed';
    summary = 'You\'re spending more than you earn. Review the alerts and suggestions to identify areas for immediate reduction.';
  } else if (weekTrend > 5) {
    headline = 'Spending is up slightly — stay vigilant';
    summary = 'Small increases can add up quickly. Monitor your top spending categories to maintain control.';
  } else if (alerts.length > 0) {
    headline = `Keep an eye on ${alerts[0].category}`;
    summary = `While overall spending is stable, ${alerts[0].category} is trending upward. Early intervention prevents bigger problems.`;
  } else {
    headline = 'Spending is steady — optimize for savings';
    summary = 'Your expenses are consistent. Use the suggestions below to find opportunities to save more.';
  }

  const supportingPoints: string[] = [];
  
  // Add net balance info
  if (latest) {
    const netStatus = latest.net >= 0 ? 'positive' : 'negative';
    supportingPoints.push(
      `This week's net balance: ${latest.net >= 0 ? '+' : ''}${latest.net.toFixed(2)} (${netStatus})`
    );
  }

  // Add trend information
  if (Math.abs(weekTrend) > 1) {
    supportingPoints.push(
      `Week-over-week change: ${weekTrend >= 0 ? '+' : ''}${weekTrend.toFixed(1)}%`
    );
  }

  // Add savings rate if meaningful
  if (avgWeeklyIncome > 0) {
    supportingPoints.push(
      `Average savings rate: ${savingsRate >= 0 ? savingsRate.toFixed(0) : 'negative'}%`
    );
  }

  // Add alert information
  if (alerts.length > 0) {
    const topAlert = alerts[0];
    supportingPoints.push(
      `Alert: ${topAlert.category} spending is ${topAlert.changePercentage.toFixed(0)}% higher than last month`
    );
  } else {
    supportingPoints.push('No urgent spending alerts — you\'re on track');
  }

  // Add actionable insight
  if (avgWeeklyExpense > avgWeeklyIncome * 0.8) {
    supportingPoints.push('Tip: Aim to keep weekly expenses below 80% of income for better financial health');
  } else if (savingsRate > 10) {
    supportingPoints.push('Great job! Consider setting up automatic transfers to savings');
  }

  return {
    headline,
    summary,
    supportingPoints,
  };
}

export class SpendingInsightsAI {
  static analyze(transactions: Transaction[]): SpendingInsightsSnapshot {
    // Filter and validate transactions
    const sanitized = [...transactions]
      .filter((t) => {
        if (!t.date) return false;
        if (!t.amount || isNaN(Number(t.amount))) return false;
        if (Number(t.amount) <= 0) return false;
        return true;
      })
      .map((t) => ({
        ...t,
        amount: Number(t.amount), // Ensure amount is a number
        category: t.category || 'Other', // Default category
      }));

    // Need at least some transactions to generate meaningful insights
    if (sanitized.length === 0) {
      return {
        generatedAt: new Date().toISOString(),
        sampleSize: 0,
        aiVersion: AI_VERSION,
        weeklySnapshots: [],
        alerts: [],
        suggestions: [],
        narrative: {
          headline: 'Start tracking to unlock insights',
          summary: 'Add your first transaction to get personalized spending insights and savings suggestions.',
          supportingPoints: [
            'Track income and expenses to see your financial patterns',
            'Get alerts when spending increases in specific categories',
            'Receive AI-powered suggestions to save money',
          ],
        },
        topCategories: [],
      };
    }

    // Build insights from actual user data
    const weeklySnapshots = buildWeeklySnapshots(sanitized);
    const window = buildRollingWindow(sanitized, 30);
    const alerts = calculateAlerts(window, sanitized);
    const suggestions = calculateSuggestions(sanitized);
    const topCategories = getTopCategories(sanitized);
    const narrative = buildNarrative(weeklySnapshots, alerts, sanitized);

    return {
      generatedAt: new Date().toISOString(),
      sampleSize: sanitized.length,
      aiVersion: AI_VERSION,
      weeklySnapshots,
      alerts,
      suggestions,
      narrative,
      topCategories,
    };
  }
}

