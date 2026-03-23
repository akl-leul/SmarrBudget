import { customNotificationService } from '@/services/customNotificationService';

type CustomNotificationType = 'analytics' | 'alerts' | 'both';

// Simple UUID generator function
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const notificationService = customNotificationService;

// Simple currency formatter
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export interface NotificationData {
  title: string;
  body: string;
  type?: 'info' | 'success' | 'warning' | 'error';
}

export class NotificationManager {
  private static instance: NotificationManager;

  static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }
    return NotificationManager.instance;
  }

  /**
   * Show transaction notification
   */
  async showTransactionNotification(
    type: 'income' | 'expense',
    amount: number,
    category: string
  ): Promise<void> {
    const notification = {
      title: `New ${type === 'income' ? 'Income' : 'Expense'} Added`,
      body: `${type === 'income' ? 'Received' : 'Spent'} ${formatCurrency(amount)} for ${category}`,
      type: type === 'income' ? 'income' : 'expense' as 'income' | 'expense',
    };

    await notificationService.showNotification({
      id: generateUUID(),
      title: notification.title,
      body: notification.body,
      type: 'analytics' as CustomNotificationType,
      enabled: true,
      data: { type, amount, category }
    });
  }

  async showBudgetNotification(category: string, amount: number, period: 'weekly' | 'monthly') {
    const notification: NotificationData = {
      title: 'Budget Created',
      body: `Set ${period} budget of ${formatCurrency(amount)} for ${category}`,
      type: 'success'
    };

    await notificationService.showNotification({
      id: generateUUID(),
      title: notification.title,
      body: notification.body,
      type: 'analytics' as CustomNotificationType,
      enabled: true,
      data: { category, amount, period }
    });
  }

  async showSavingsGoalNotification(goalName: string, targetAmount: number) {
    const notification: NotificationData = {
      title: 'Savings Goal Created',
      body: `Set goal "${goalName}" with target of ${formatCurrency(targetAmount)}`,
      type: 'success'
    };

    await notificationService.showNotification({
      id: generateUUID(),
      title: notification.title,
      body: notification.body,
      type: 'analytics' as CustomNotificationType,
      enabled: true,
      data: { goalName, targetAmount }
    });
  }

  async showBudgetUpdatedNotification(category: string, amount: number, period: 'weekly' | 'monthly') {
    const notification: NotificationData = {
      title: 'Budget Updated',
      body: `Updated ${period} budget to ${formatCurrency(amount)} for ${category}`,
      type: 'info'
    };

    await notificationService.showNotification({
      id: generateUUID(),
      title: notification.title,
      body: notification.body,
      type: 'analytics' as CustomNotificationType,
      enabled: true,
      data: { category, amount, period }
    });
  }

  async showSavingsGoalUpdatedNotification(goalName: string, targetAmount: number) {
    const notification: NotificationData = {
      title: 'Savings Goal Updated',
      body: `Updated goal "${goalName}" with target of ${formatCurrency(targetAmount)}`,
      type: 'info'
    };

    await notificationService.showNotification({
      id: generateUUID(),
      title: notification.title,
      body: notification.body,
      type: 'analytics' as CustomNotificationType,
      enabled: true,
      data: { goalName, targetAmount }
    });
  }
}

export const notificationManager = NotificationManager.getInstance();
