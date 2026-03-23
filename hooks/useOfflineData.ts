import { useState, useEffect, useCallback } from 'react';
import { useOffline } from '@/contexts/OfflineContext';
import { supabase } from '@/lib/supabase';
import { OfflineStorageService } from '@/services/offlineStorage';

interface UseOfflineDataOptions<T> {
  fetchFunction: () => Promise<T | null>;
  cacheKey: string;
  userId: string;
  onSuccess?: (data: T) => void;
  onError?: (error: any) => void;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

/**
 * Custom hook for offline-first data fetching
 * - Returns cached data immediately if available
 * - Fetches fresh data when online
 * - Automatically caches successful responses
 * - Falls back to cache when offline
 */
export function useOfflineData<T>(options: UseOfflineDataOptions<T>) {
  const {
    fetchFunction,
    cacheKey,
    userId,
    onSuccess,
    onError,
    autoRefresh = false,
    refreshInterval = 30000,
  } = options;

  const { isOnline } = useOffline();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  // Load data from cache first
  const loadFromCache = useCallback(async () => {
    try {
      const cachedData = await OfflineStorageService.getCache<T>(cacheKey, userId);
      if (cachedData) {
        setData(cachedData);
        setIsFromCache(true);
        return cachedData;
      }
      return null;
    } catch (err) {
      console.error('Error loading from cache:', err);
      return null;
    }
  }, [cacheKey, userId]);

  // Fetch data from server
  const fetchFromServer = useCallback(async () => {
    if (!isOnline) {
      return null;
    }

    try {
      const freshData = await fetchFunction();
      if (freshData) {
        setData(freshData);
        setIsFromCache(false);
        setError(null);
        
        // Cache the fresh data
        await OfflineStorageService.setCache(cacheKey, freshData, userId);
        await OfflineStorageService.updateLastSync();
        
        if (onSuccess) {
          onSuccess(freshData);
        }
        
        return freshData;
      }
      return null;
    } catch (err) {
      console.error('Error fetching from server:', err);
      setError(err);
      
      if (onError) {
        onError(err);
      }
      
      return null;
    }
  }, [isOnline, fetchFunction, cacheKey, userId, onSuccess, onError]);

  // Main load function
  const loadData = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    
    // Try cache first (unless force refresh)
    if (!forceRefresh) {
      const cachedData = await loadFromCache();
      if (cachedData) {
        setLoading(false);
      }
    }

    // Fetch fresh data if online
    if (isOnline) {
      await fetchFromServer();
    } else {
      // If offline and no cache, show we're offline
      if (!data && !isFromCache) {
        setError(new Error('No internet connection and no cached data available'));
      }
    }

    setLoading(false);
  }, [isOnline, data, isFromCache, loadFromCache, fetchFromServer]);

  // Manual refresh function
  const refresh = useCallback(async () => {
    await loadData(true);
  }, [loadData]);

  // Initial load
  useEffect(() => {
    loadData();
  }, [userId, cacheKey]);

  // Auto-refresh when coming back online
  useEffect(() => {
    if (isOnline && isFromCache) {
      loadData(true);
    }
  }, [isOnline]);

  // Auto-refresh at interval (optional)
  useEffect(() => {
    if (!autoRefresh || !isOnline) return;

    const interval = setInterval(() => {
      fetchFromServer();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, isOnline, refreshInterval, fetchFromServer]);

  return {
    data,
    loading,
    error,
    isFromCache,
    refresh,
    loadData,
  };
}
