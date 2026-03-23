import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { SavingsGoal } from '@/types/database';
import { notificationManager } from '@/utils/notificationManager';
import { useEffect, useState } from 'react';

// Simple UUID generator function
export const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export const useSavingsGoals = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadGoals = async () => {
    if (!user) {
      setGoals([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Database error loading savings goals:', error);
        setGoals([]);
        return;
      }
      
      setGoals(data || []);
    } catch (error) {
      console.error('Error loading savings goals:', error);
      setGoals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, [user]);

  const createGoal = async (goalData: Omit<SavingsGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return { error: new Error('User not authenticated'), data: null };

    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .insert([
          {
            id: generateUUID(),
            ...goalData,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) {
        console.error('Database error creating goal:', error);
        return { error, data: null };
      }

      // Show notification for new savings goal
      try {
        await notificationManager.showSavingsGoalNotification(
          goalData.name,
          goalData.target_amount
        );
      } catch (e) {
        console.log('Notification failed:', e);
      }
      
      await loadGoals();
      return { data, error: null };
    } catch (error: any) {
      console.error('Error creating goal:', error);
      return { error, data: null };
    }
  };

  const updateGoal = async (id: string, updates: Partial<SavingsGoal>) => {
    if (!user) return { error: new Error('User not authenticated') };

    try {
      const { error } = await supabase
        .from('savings_goals')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        console.error('Database error updating goal:', error);
        return { error };
      }
      
      await loadGoals();
      return { error: null };
    } catch (error: any) {
      console.error('Error updating goal:', error);
      return { error };
    }
  };

  const deleteGoal = async (id: string) => {
    if (!user) {
      console.error('No user found');
      return { error: new Error('User not authenticated') };
    }

    try {
      console.log('Deleting goal:', id, 'for user:', user.id);
      
      const { data, error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)
        .select();

      if (error) {
        console.error('Delete error from Supabase:', error);
        return { error };
      }
      
      console.log('Delete successful, deleted:', data);
      await loadGoals();
      return { error: null };
    } catch (error: any) {
      console.error('Error deleting goal:', error);
      return { error };
    }
  };

  const addToGoal = async (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return { error: new Error('Goal not found') };

    const previousAmount = Number(goal.current_amount);
    const newAmount = previousAmount + Number(amount);
    const updates: Partial<SavingsGoal> = {
      current_amount: newAmount,
    };

    // Auto-complete if target reached
    if (newAmount >= Number(goal.target_amount)) {
      updates.status = 'completed';
    }

    const result = await updateGoal(id, updates);
    return result;
  };

  const withdrawFromGoal = async (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return { error: new Error('Goal not found') };

    const newAmount = Math.max(0, Number(goal.current_amount) - Number(amount));
    return updateGoal(id, { current_amount: newAmount });
  };

  return {
    goals,
    loading,
    loadGoals,
    createGoal,
    updateGoal,
    deleteGoal,
    addToGoal,
    withdrawFromGoal,
  };
};
