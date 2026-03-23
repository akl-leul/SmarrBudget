import { Transaction } from './database';

export type InsightSeverity = 'low' | 'medium' | 'high';

export interface WeeklySpendingSnapshot {
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  income: number;
  expense: number;
  net: number;
}

export interface SpendingAlert {
  id: string;
  category: string;
  description: string;
  changePercentage: number;
  severity: InsightSeverity;
  insight: string;
}

export interface SpendingSuggestion {
  id: string;
  title: string;
  description: string;
  action: string;
  potentialSavings: number;
}

export interface InsightNarrative {
  headline: string;
  summary: string;
  supportingPoints: string[];
}

export interface SpendingInsightsSnapshot {
  generatedAt: string;
  sampleSize: number;
  aiVersion: string;
  weeklySnapshots: WeeklySpendingSnapshot[];
  alerts: SpendingAlert[];
  suggestions: SpendingSuggestion[];
  narrative: InsightNarrative;
  topCategories: Array<{
    category: string;
    total: number;
    trend: number;
  }>;
}

export type InsightSourceData = {
  transactions: Transaction[];
};

