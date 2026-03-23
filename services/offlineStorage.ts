import { NewsArticle, Transaction } from '@/types/database';
import { SpendingInsightsSnapshot } from '@/types/insights';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache keys
const CACHE_KEYS = {
  TRANSACTIONS: 'cache_transactions',
  BALANCE: 'cache_balance',
  NEWS: 'cache_news',
  BUDGETS: 'cache_budgets',
  PROFILE: 'cache_profile',
  INSIGHTS: 'cache_insights',
  LAST_SYNC: 'last_sync_timestamp',
};

// Cache expiration time (5 minutes)
const CACHE_EXPIRATION = 5 * 60 * 1000;

interface CachedData<T> {
  data: T;
  timestamp: number;
  userId: string;
}

export class OfflineStorageService {
  // Generic cache setter
  static async setCache<T>(key: string, data: T, userId: string): Promise<void> {
    try {
      const cachedData: CachedData<T> = {
        data,
        timestamp: Date.now(),
        userId,
      };
      await AsyncStorage.setItem(key, JSON.stringify(cachedData));
    } catch (error) {
      console.error(`Error setting cache for ${key}:`, error);
    }
  }

  // Generic cache getter
  static async getCache<T>(key: string, userId: string): Promise<T | null> {
    try {
      const cached = await AsyncStorage.getItem(key);
      if (!cached) return null;

      const cachedData: CachedData<T> = JSON.parse(cached);
      
      // Check if cache belongs to current user
      if (cachedData.userId !== userId) {
        await AsyncStorage.removeItem(key);
        return null;
      }

      // Check if cache is still valid
      const isExpired = Date.now() - cachedData.timestamp > CACHE_EXPIRATION;
      if (isExpired) {
        await AsyncStorage.removeItem(key);
        return null;
      }

      return cachedData.data;
    } catch (error) {
      console.error(`Error getting cache for ${key}:`, error);
      return null;
    }
  }

  // Check if cache is valid (not expired)
  static async isCacheValid(key: string, userId: string): Promise<boolean> {
    try {
      const cached = await AsyncStorage.getItem(key);
      if (!cached) return false;

      const cachedData: CachedData<any> = JSON.parse(cached);
      
      if (cachedData.userId !== userId) return false;
      
      const isExpired = Date.now() - cachedData.timestamp > CACHE_EXPIRATION;
      return !isExpired;
    } catch (_error) {
      return false;
    }
  }

  // Clear specific cache
  static async clearCache(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Error clearing cache for ${key}:`, error);
    }
  }

  // Clear all caches for a user
  static async clearAllCache(userId: string): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      
      for (const key of cacheKeys) {
        const cached = await AsyncStorage.getItem(key);
        if (cached) {
          const cachedData = JSON.parse(cached);
          if (cachedData.userId === userId) {
            await AsyncStorage.removeItem(key);
          }
        }
      }
    } catch (error) {
      console.error('Error clearing all cache:', error);
    }
  }

  // Transaction-specific methods
  static async cacheTransactions(transactions: Transaction[], userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.TRANSACTIONS, transactions, userId);
  }

  static async getCachedTransactions(userId: string): Promise<Transaction[] | null> {
    return await this.getCache<Transaction[]>(CACHE_KEYS.TRANSACTIONS, userId);
  }

  // Balance-specific methods
  static async cacheBalance(balance: { income: number; expense: number; total: number }, userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.BALANCE, balance, userId);
  }

  static async getCachedBalance(userId: string): Promise<{ income: number; expense: number; total: number } | null> {
    return await this.getCache(CACHE_KEYS.BALANCE, userId);
  }

  // News-specific methods
  static async cacheNews(news: NewsArticle[], userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.NEWS, news, userId);
  }

  static async getCachedNews(userId: string): Promise<NewsArticle[] | null> {
    return await this.getCache<NewsArticle[]>(CACHE_KEYS.NEWS, userId);
  }

  // Budget-specific methods
  static async cacheBudgets(budgets: any[], userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.BUDGETS, budgets, userId);
  }

  static async getCachedBudgets(userId: string): Promise<any[] | null> {
    return await this.getCache<any[]>(CACHE_KEYS.BUDGETS, userId);
  }

  // Profile-specific methods
  static async cacheProfile(profile: any, userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.PROFILE, profile, userId);
  }

  static async getCachedProfile(userId: string): Promise<any | null> {
    return await this.getCache(CACHE_KEYS.PROFILE, userId);
  }

  // Insights-specific methods
  static async cacheInsights(snapshot: SpendingInsightsSnapshot, userId: string): Promise<void> {
    await this.setCache(CACHE_KEYS.INSIGHTS, snapshot, userId);
  }

  static async getCachedInsights(userId: string): Promise<SpendingInsightsSnapshot | null> {
    return await this.getCache<SpendingInsightsSnapshot>(CACHE_KEYS.INSIGHTS, userId);
  }

  // Update last sync timestamp
  static async updateLastSync(): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_KEYS.LAST_SYNC, Date.now().toString());
    } catch (error) {
      console.error('Error updating last sync:', error);
    }
  }

  static async getLastSync(): Promise<number | null> {
    try {
      const timestamp = await AsyncStorage.getItem(CACHE_KEYS.LAST_SYNC);
      return timestamp ? parseInt(timestamp) : null;
    } catch (_error) {
      return null;
    }
  }

  // Add or update a single transaction in cache
  static async updateCachedTransaction(transaction: Transaction, userId: string): Promise<void> {
    try {
      const cached = await this.getCachedTransactions(userId);
      if (cached) {
        const index = cached.findIndex(t => t.id === transaction.id);
        if (index >= 0) {
          cached[index] = transaction;
        } else {
          cached.unshift(transaction);
        }
        await this.cacheTransactions(cached, userId);
      }
    } catch (error) {
      console.error('Error updating cached transaction:', error);
    }
  }

  // Remove a transaction from cache
  static async removeCachedTransaction(transactionId: string, userId: string): Promise<void> {
    try {
      const cached = await this.getCachedTransactions(userId);
      if (cached) {
        const filtered = cached.filter(t => t.id !== transactionId);
        await this.cacheTransactions(filtered, userId);
      }
    } catch (error) {
      console.error('Error removing cached transaction:', error);
    }
  }
}
