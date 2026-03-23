import { useCallback } from 'react';
import { useOffline } from '@/contexts/OfflineContext';
import { supabase } from '@/lib/supabase';
import { PendingAction } from '@/contexts/OfflineContext';

export function useOfflineSync() {
  const { isOnline, addPendingAction, syncPendingActions } = useOffline();

  const syncAction = useCallback(async (action: PendingAction) => {
    try {
      if (action.type === 'create') {
        const { error } = await supabase.from(action.table).insert(action.data);
        if (error) throw error;
      } else if (action.type === 'update') {
        const { error } = await supabase
          .from(action.table)
          .update(action.data)
          .eq('id', action.data.id);
        if (error) throw error;
      } else if (action.type === 'delete') {
        const { error } = await supabase
          .from(action.table)
          .delete()
          .eq('id', action.data.id);
        if (error) throw error;
      }
      return true;
    } catch (error) {
      console.error('Sync failed for action:', action, error);
      return false;
    }
  }, []);

  const executeOrQueue = useCallback(async (
    type: 'create' | 'update' | 'delete',
    table: string,
    data: any
  ) => {
    if (isOnline) {
      try {
        if (type === 'create') {
          const { error } = await supabase.from(table).insert(data);
          if (error) {
            console.error(`❌ Create ${table} failed:`, error.message || error);
            throw error;
          }
        } else if (type === 'update') {
          const { error } = await supabase
            .from(table)
            .update(data)
            .eq('id', data.id);
          if (error) {
            console.error(`❌ Update ${table} failed:`, error.message || error);
            throw error;
          }
        } else if (type === 'delete') {
          const { error } = await supabase
            .from(table)
            .delete()
            .eq('id', data.id);
          if (error) {
            console.error(`❌ Delete ${table} failed:`, error.message || error);
            throw error;
          }
        }
        console.log(`✅ ${type} ${table} succeeded`);
        return { success: true, queued: false };
      } catch (error: any) {
        // Only queue if it's a network error, not a validation error
        const isValidationError = error?.code === '22P02' || error?.message?.includes('invalid input syntax');
        
        if (isValidationError) {
          console.error('⚠️ Validation error - not queuing:', error.message);
          throw error; // Don't queue validation errors
        }
        
        console.log('📝 Network error - queuing action for later sync');
      }
    }

    // Queue the action for later execution
    const action: PendingAction = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      table,
      data,
      timestamp: Date.now(),
    };

    await addPendingAction(action);
    return { success: true, queued: true };
  }, [isOnline, addPendingAction]);

  return {
    isOnline,
    executeOrQueue,
    syncPendingActions,
    syncAction,
  };
}
