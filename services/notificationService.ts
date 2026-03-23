import { supabase } from '@/lib/supabase';
import { ActivityType } from '@/types/features';

export class NotificationService {
  /**
   * Create an in-app notification for a user
   */
  static async createNotification(
    userId: string,
    title: string,
    message: string,
    type: 'expense' | 'income' | 'budget' | 'news' | 'app_update',
    actionUrl?: string,
    metadata?: Record<string, any>
  ) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title,
          message,
          type,
          action_url: actionUrl,
          metadata,
          is_read: false,
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, notification: data };
    } catch (error: any) {
      console.error('Error creating notification:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Log user activity
   */
  static async logActivity(
    userId: string,
    activityType: ActivityType,
    description: string,
    entityType?: string,
    entityId?: string,
    metadata?: Record<string, any>
  ) {
    try {
      const { error } = await supabase
        .from('user_activity_logs')
        .insert({
          user_id: userId,
          activity_type: activityType,
          activity_description: description,
          entity_type: entityType,
          entity_id: entityId,
          metadata,
        });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('Error logging activity:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if user has notification enabled for a specific type
   */
  static async shouldNotify(
    userId: string,
    notificationType: 'expense_income_updates' | 'financial_news' | 'budget_progress' | 'app_updates'
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('notification_settings')
        .select(notificationType)
        .eq('user_id', userId)
        .single();

      if (error || !data) return true; // Default to enabled if no settings found

      return (data as any)[notificationType] === true;
    } catch (error) {
      console.error('Error checking notification settings:', error);
      return true; // Default to enabled on error
    }
  }

  /**
   * Send budget alert notification
   */
  static async sendBudgetAlert(
    userId: string,
    budgetName: string,
    percentage: number,
    spent: number,
    limit: number
  ) {
    const shouldSend = await this.shouldNotify(userId, 'budget_progress');
    if (!shouldSend) return { success: false, reason: 'Notifications disabled' };

    const title = `Budget Alert: ${budgetName}`;
    const message = `You've spent ${percentage}% of your budget ($${spent.toFixed(2)} of $${limit.toFixed(2)})`;

    return await this.createNotification(
      userId,
      title,
      message,
      'budget',
      '/budgets',
      { budgetName, percentage, spent, limit }
    );
  }

  /**
   * Send transaction notification
   */
  static async sendTransactionNotification(
    userId: string,
    type: 'expense' | 'income',
    amount: number,
    category: string
  ) {
    const shouldSend = await this.shouldNotify(userId, 'expense_income_updates');
    if (!shouldSend) return { success: false, reason: 'Notifications disabled' };

    const title = type === 'expense' ? 'Expense Added' : 'Income Added';
    const message = `${type === 'expense' ? 'Spent' : 'Earned'} $${amount.toFixed(2)} in ${category}`;

    return await this.createNotification(
      userId,
      title,
      message,
      type,
      '/transactions',
      { type, amount, category }
    );
  }

  /**
   * Send financial news notification
   */
  static async sendNewsNotification(
    userId: string,
    newsTitle: string,
    newsId: string
  ) {
    const shouldSend = await this.shouldNotify(userId, 'financial_news');
    if (!shouldSend) return { success: false, reason: 'Notifications disabled' };

    return await this.createNotification(
      userId,
      'New Financial News',
      newsTitle,
      'news',
      `/news/${newsId}`,
      { newsId }
    );
  }

  /**
   * Check if user should receive email for a specific type
   */
  static async shouldSendEmail(
    userId: string,
    emailType: 'weekly_summaries' | 'budget_updates' | 'financial_news' | 'app_announcements' | 'marketing_emails'
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('email_preferences')
        .select(emailType)
        .eq('user_id', userId)
        .single();

      if (error || !data) return true; // Default to enabled if no settings found

      return (data as any)[emailType] === true;
    } catch (error) {
      console.error('Error checking email preferences:', error);
      return true; // Default to enabled on error
    }
  }

  /**
   * Batch create notifications for multiple users
   */
  static async batchCreateNotifications(
    notifications: Array<{
      userId: string;
      title: string;
      message: string;
      type: 'expense' | 'income' | 'budget' | 'news' | 'app_update';
      actionUrl?: string;
      metadata?: Record<string, any>;
    }>
  ) {
    try {
      const notificationData = notifications.map(n => ({
        user_id: n.userId,
        title: n.title,
        message: n.message,
        type: n.type,
        action_url: n.actionUrl,
        metadata: n.metadata,
        is_read: false,
      }));

      const { data, error } = await supabase
        .from('notifications')
        .insert(notificationData)
        .select();

      if (error) throw error;
      return { success: true, notifications: data };
    } catch (error: any) {
      console.error('Error batch creating notifications:', error);
      return { success: false, error: error.message };
    }
  }
}
