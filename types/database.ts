export type Transaction = {
  id: string;
  user_id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: 'weekly' | 'monthly';
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  has_seen_welcome: boolean;
  created_at: string;
  updated_at: string;
};

export type ProfilePicture = {
  id: string;
  user_id: string;
  image_url: string;
  is_primary: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type WelcomeMessage = {
  id: string;
  image_url: string;
  title: string;
  message: string;
  button_text: string;
  button_link: string;
  is_active: boolean;
  target_type: 'all' | 'specific';
  target_emails: string[] | null;
  scheduled_date: string | null; // When to start showing the message
  expiration_date: string | null; // When to stop showing the message
  max_repetitions: number | null; // Maximum times to show per user (null = unlimited)
  priority: number; // Higher priority messages show first
  created_at: string;
  updated_at: string;
  created_by: string;
};

export type WelcomeMessageView = {
  id: string;
  user_id: string;
  message_id: string;
  view_count: number;
  last_viewed_at: string;
  created_at: string;
};

export type NewsArticle = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  link: string | null;
  published_at: string;
  created_at: string;
};

export type PrivacyPolicy = {
  id: string;
  content: string;
  updated_at: string;
};

export type DeveloperInfo = {
  id: string;
  name: string;
  bio: string;
  email: string | null;
  website: string | null;
  avatar_url: string | null;
  updated_at: string;
};

export type AnalyticsLog = {
  id: string;
  user_id: string;
  action_type: string;
  action_details: Record<string, any>;
  created_at: string;
};

export type AppSettings = {
  id: string;
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
  updated_by: string | null;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  category: string | null;
  notes: string | null;
  status: 'active' | 'completed' | 'paused' | 'cancelled';
  created_at: string;
  updated_at: string;
};

export const TRANSACTION_CATEGORIES = {
  income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Other Income'],
  expense: [
    'Food & Dining',
    'Transportation',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Travel',
    'Other Expense',
  ],
};
