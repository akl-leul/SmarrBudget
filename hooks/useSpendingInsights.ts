import { useAuth } from '@/contexts/AuthContext';
import { useOffline } from '@/contexts/OfflineContext';
import { supabase } from '@/lib/supabase';
import { OfflineStorageService } from '@/services/offlineStorage';
import { SpendingInsightsAI } from '@/services/spendingInsightsAI';
import { Transaction } from '@/types/database';
import { SpendingInsightsSnapshot } from '@/types/insights';
import { useCallback, useEffect, useState } from 'react';

export function useSpendingInsights() {
  const { user } = useAuth();
  const { isOnline } = useOffline();
  const [insights, setInsights] = useState<SpendingInsightsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  const buildInsights = useCallback(
    async (transactions: Transaction[]) => {
      if (!transactions || transactions.length === 0) {
        // Return empty insights for users with no data
        const emptySnapshot: SpendingInsightsSnapshot = {
          generatedAt: new Date().toISOString(),
          sampleSize: 0,
          aiVersion: 'Sienna-AI/1.0',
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
        setInsights(emptySnapshot);
        if (user) {
          await OfflineStorageService.cacheInsights(emptySnapshot, user.id);
        }
        return emptySnapshot;
      }

      const snapshot = SpendingInsightsAI.analyze(transactions);
      setInsights(snapshot);
      setFromCache(false);
      if (user) {
        await OfflineStorageService.cacheInsights(snapshot, user.id);
      }
      return snapshot;
    },
    [user]
  );

  const loadTransactions = useCallback(
    async (forceNetwork = false): Promise<Transaction[]> => {
      if (!user) return [];

      // Try to use cached transactions first when offline
      if (!isOnline && !forceNetwork) {
        const cachedTransactions = await OfflineStorageService.getCachedTransactions(user.id);
        if (cachedTransactions && cachedTransactions.length > 0) {
          return cachedTransactions;
        }
      }

      // Fetch ALL user transactions (or last 2 years for performance)
      const startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 2);
      
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .order('date', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      const transactions = (data as Transaction[]) || [];
      
      // Cache all transactions for offline use
      if (transactions.length > 0 && user) {
        await OfflineStorageService.cacheTransactions(transactions, user.id);
      }

      return transactions;
    },
    [user, isOnline]
  );

  const refresh = useCallback(
    async (forceNetwork = false) => {
      if (!user) return;
      setLoading(true);
      setError(null);

      try {
        // Load cached insights first for instant display
        const cached = await OfflineStorageService.getCachedInsights(user.id);
        if (cached && !forceNetwork) {
          setInsights(cached);
          setFromCache(true);
        }

        // If offline and we have cached insights, use them
        if (!isOnline && !forceNetwork && cached) {
          setLoading(false);
          return;
        }

        // Load all user transactions
        const transactions = await loadTransactions(forceNetwork);
        
        // Generate insights from actual user data
        await buildInsights(transactions);
      } catch (err: any) {
        console.error('Spending insights error:', err);
        setError(err?.message || 'Unable to generate insights');
        
        // Try to use cached insights on error
        const cached = await OfflineStorageService.getCachedInsights(user.id);
        if (cached) {
          setInsights(cached);
          setFromCache(true);
        }
      } finally {
        setLoading(false);
      }
    },
    [user, isOnline, buildInsights, loadTransactions]
  );

  // Initial load
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Set up real-time subscription for transaction changes
  useEffect(() => {
    if (!user || !isOnline) return;

    const channel = supabase
      .channel('insights-transactions')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Refresh insights when transactions change
          refresh(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isOnline, refresh]);

  return {
    insights,
    loading,
    error,
    fromCache,
    refresh,
  };
}

