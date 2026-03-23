// New Features Types for SmartBudget App

export interface EmailPreferences {
  id: string;
  user_id: string;
  weekly_summaries: boolean;
  budget_updates: boolean;
  financial_news: boolean;
  app_announcements: boolean;
  marketing_emails: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  category: 'general' | 'technical' | 'billing' | 'feature_request' | 'bug_report';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface NotificationSettings {
  id: string;
  user_id: string;
  expense_income_updates: boolean;
  financial_news: boolean;
  budget_progress: boolean;
  app_updates: boolean;
  notification_type: 'in-app' | 'push' | 'both';
  created_at: string;
  updated_at: string;
}

export interface UserActivityLog {
  id: string;
  user_id: string;
  activity_type: ActivityType;
  activity_description: string;
  entity_type?: 'transaction' | 'budget' | 'news' | 'profile' | 'settings';
  entity_id?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export type ActivityType =
  | 'expense_added'
  | 'expense_edited'
  | 'expense_deleted'
  | 'income_added'
  | 'income_edited'
  | 'income_deleted'
  | 'budget_created'
  | 'budget_updated'
  | 'budget_deleted'
  | 'news_viewed'
  | 'news_saved'
  | 'profile_updated'
  | 'password_changed'
  | 'settings_updated';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'expense' | 'income' | 'budget' | 'news' | 'app_update';
  is_read: boolean;
  action_url?: string;
  metadata?: Record<string, any>;
  created_at: string;
  read_at?: string;
}

export interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  order_index: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FAQCategory {
  name: string;
  faqs: FAQ[];
}
