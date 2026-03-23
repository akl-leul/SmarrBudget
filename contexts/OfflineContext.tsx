import React, { createContext, useContext, useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { isRefreshTokenError, handleRefreshTokenError } from '@/utils/supabaseErrorHandler';

type OfflineContextType = {
  isConnected: boolean | null;
  isOnline: boolean;
  pendingActions: PendingAction[];
  addPendingAction: (action: PendingAction) => Promise<void>;
  syncPendingActions: () => Promise<void>;
  clearPendingActions: () => Promise<void>;
};

export type PendingAction = {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
};

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

const PENDING_ACTIONS_KEY = 'smartbudget_pending_actions';

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected ?? false;
      setIsConnected(connected);
      if (connected) {
        syncPendingActions();
      }
    });

    loadPendingActions();

    return () => unsubscribe();
  }, []);

  const loadPendingActions = async () => {
    try {
      const stored = await AsyncStorage.getItem(PENDING_ACTIONS_KEY);
      if (stored) {
        setPendingActions(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading pending actions:', error);
    }
  };

  const savePendingActions = async (actions: PendingAction[]) => {
    try {
      await AsyncStorage.setItem(PENDING_ACTIONS_KEY, JSON.stringify(actions));
      setPendingActions(actions);
    } catch (error) {
      console.error('Error saving pending actions:', error);
    }
  };

  const addPendingAction = async (action: PendingAction) => {
    const actions = [...pendingActions, action];
    await savePendingActions(actions);
  };

  const clearPendingActions = async () => {
    await savePendingActions([]);
  };

  const syncPendingActions = async () => {
    if (pendingActions.length === 0) return;

    try {
      const sortedActions = [...pendingActions].sort((a, b) => a.timestamp - b.timestamp);
      const remainingActions: PendingAction[] = [];

      for (const action of sortedActions) {
        try {
          let success = false;
          let error = null;
          
          if (action.type === 'create') {
            const result = await supabase.from(action.table).insert(action.data);
            error = result.error;
            if (!error) success = true;
          } else if (action.type === 'update') {
            const result = await supabase
              .from(action.table)
              .update(action.data)
              .eq('id', action.data.id);
            error = result.error;
            if (!error) success = true;
          } else if (action.type === 'delete') {
            const result = await supabase
              .from(action.table)
              .delete()
              .eq('id', action.data.id);
            error = result.error;
            if (!error) success = true;
          }
          
          // Check for refresh token errors
          if (error && isRefreshTokenError(error)) {
            console.log('Refresh token error during sync, stopping...');
            await handleRefreshTokenError();
            // Keep all remaining actions including this one
            remainingActions.push(action, ...sortedActions.slice(sortedActions.indexOf(action) + 1));
            break;
          }
          
          if (!success) {
            remainingActions.push(action);
          }
        } catch (error) {
          console.error('Error syncing action:', action, error);
          // Check if it's a refresh token error
          if (isRefreshTokenError(error)) {
            await handleRefreshTokenError();
            // Stop syncing and keep remaining actions
            remainingActions.push(action, ...sortedActions.slice(sortedActions.indexOf(action) + 1));
            break;
          }
          remainingActions.push(action);
        }
      }

      await savePendingActions(remainingActions);
    } catch (error) {
      console.error('Error during sync:', error);
    }
  };

  const isOnline = isConnected === true;

  return (
    <OfflineContext.Provider
      value={{
        isConnected,
        isOnline,
        pendingActions,
        addPendingAction,
        syncPendingActions,
        clearPendingActions,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error('useOffline must be used within OfflineProvider');
  }
  return context;
}
