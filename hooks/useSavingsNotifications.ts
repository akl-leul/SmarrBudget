import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { SavingsGoal } from '@/types/database';

export const useSavingsNotifications = () => {
  const { user } = useAuth();

  const createNotification = async (
    title: string,
    message: string,
    type: string = 'savings_update',
    metadata?: any
  ) => {
    if (!user) return;

    try {
      await supabase.from('notifications').insert({
        user_id: user.id,
        title,
        message,
        type,
        metadata,
        is_active: true,
        priority: 0,
      });
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  };

  const checkGoalMilestones = async (goal: SavingsGoal, previousAmount: number) => {
    const progress = (Number(goal.current_amount) / Number(goal.target_amount)) * 100;
    const previousProgress = (previousAmount / Number(goal.target_amount)) * 100;

    // Check for milestone achievements
    const milestones = [25, 50, 75, 100];
    
    for (const milestone of milestones) {
      if (progress >= milestone && previousProgress < milestone) {
        let title = '';
        let message = '';
        
        if (milestone === 100) {
          title = '🎉 Goal Achieved!';
          message = `Congratulations! You've reached your "${goal.name}" savings goal of $${Number(goal.target_amount).toFixed(2)}!`;
        } else {
          title = `🎯 ${milestone}% Milestone Reached!`;
          message = `Great progress on "${goal.name}"! You've saved $${Number(goal.current_amount).toFixed(2)} of $${Number(goal.target_amount).toFixed(2)}.`;
        }
        
        await createNotification(title, message, 'savings_milestone', {
          goal_id: goal.id,
          goal_name: goal.name,
          milestone,
          current_amount: goal.current_amount,
          target_amount: goal.target_amount,
        });
      }
    }
  };

  const notifyGoalCreated = async (goal: SavingsGoal) => {
    await createNotification(
      '🎯 New Savings Goal Created',
      `You've set a goal to save $${Number(goal.target_amount).toFixed(2)} for "${goal.name}". Let's start saving!`,
      'savings_created',
      { goal_id: goal.id, goal_name: goal.name }
    );
  };

  const notifyGoalUpdated = async (goal: SavingsGoal) => {
    const progress = (Number(goal.current_amount) / Number(goal.target_amount)) * 100;
    await createNotification(
      '💰 Savings Updated',
      `"${goal.name}" is ${progress.toFixed(0)}% complete. Keep it up!`,
      'savings_updated',
      { goal_id: goal.id, goal_name: goal.name, progress }
    );
  };

  const notifyDeadlineApproaching = async (goal: SavingsGoal, daysRemaining: number) => {
    if (daysRemaining <= 7 && daysRemaining > 0) {
      const progress = (Number(goal.current_amount) / Number(goal.target_amount)) * 100;
      const remaining = Number(goal.target_amount) - Number(goal.current_amount);
      
      await createNotification(
        '⏰ Deadline Approaching',
        `Only ${daysRemaining} days left for "${goal.name}". You need $${remaining.toFixed(2)} more to reach your goal!`,
        'savings_deadline',
        { goal_id: goal.id, goal_name: goal.name, days_remaining: daysRemaining }
      );
    }
  };

  const checkDeadlines = async () => {
    if (!user) return;

    try {
      const { data: goals } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .not('deadline', 'is', null);

      if (!goals) return;

      const now = new Date();
      for (const goal of goals) {
        if (goal.deadline) {
          const deadline = new Date(goal.deadline);
          const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 7 && daysRemaining > 0) {
            await notifyDeadlineApproaching(goal, daysRemaining);
          }
        }
      }
    } catch (error) {
      console.error('Error checking deadlines:', error);
    }
  };

  // Check deadlines on mount and every hour
  useEffect(() => {
    checkDeadlines();
    const interval = setInterval(checkDeadlines, 60 * 60 * 1000); // Every hour
    return () => clearInterval(interval);
  }, [user]);

  return {
    createNotification,
    checkGoalMilestones,
    notifyGoalCreated,
    notifyGoalUpdated,
    notifyDeadlineApproaching,
  };
};
