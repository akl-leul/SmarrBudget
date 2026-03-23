import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
  Activity,
  ArrowLeft,
  Award,
  Car,
  CheckCircle,
  Gift,
  GraduationCap,
  Home,
  MoreHorizontal,
  PiggyBank,
  Plane,
  Target,
  TrendingUp,
  Wallet,
  type LucideIcon as LucideIconType
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  category: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

interface SavingsProgress {
  total_goals: number;
  total_target: number;
  total_saved: number;
  overall_progress: number;
  goals_completed: number;
  goals_on_track: number;
  goals_behind: number;
  monthly_savings_rate: number;
  projected_completion: string;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    icon: LucideIconType;
    unlocked_at: string;
  }>;
  category_breakdown: Array<{
    category: string;
    target: number;
    saved: number;
    progress: number;
    icon: LucideIconType;
  }>;
  recent_activity: Array<{
    id: string;
    goal_name: string;
    amount: number;
    date: string;
    type: 'deposit' | 'goal_created' | 'goal_completed';
  }>;
}

const categoryIcons: {[key: string]: LucideIconType} = {
  'Emergency': PiggyBank,
  'Retirement': Wallet,
  'Vacation': Plane,
  'Home': Home,
  'Car': Car,
  'Education': GraduationCap,
  'Gift': Gift,
  'Other': MoreHorizontal,
};

const achievementIcons: {[key: string]: LucideIconType} = {
  'first_goal': Target,
  'goal_completed': Award,
  'saver': TrendingUp,
  'consistent': Activity,
};

export default function SavingProgressScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [progress, setProgress] = useState<SavingsProgress | null>(null);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'current' | 'all' | 'completed'>('current');

  useEffect(() => {
    loadSavingsProgress();
  }, [selectedPeriod]);

  const loadSavingsProgress = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Fetch all goals for the user
      const { data: goalsData, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const allGoals = (goalsData || []).map((goal: any) => ({
        ...goal,
        // Normalize database deadline field to target_date for this screen
        target_date: goal.target_date ?? goal.deadline ?? null,
      }));

      // Apply period filtering on the client side
      let filteredGoals = allGoals;
      if (selectedPeriod === 'completed') {
        filteredGoals = allGoals.filter((goal) => goal.current_amount >= goal.target_amount);
      } else if (selectedPeriod === 'current') {
        filteredGoals = allGoals.filter((goal) => goal.current_amount < goal.target_amount);
      }

      setGoals(filteredGoals);
      
      // Calculate progress based on filtered goals
      const progressData = calculateProgress(filteredGoals);
      setProgress(progressData);
    } catch (error) {
      console.error('Error loading savings progress:', error);
      Alert.alert('Error', 'Failed to load savings progress');
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = (goalsData: SavingsGoal[]): SavingsProgress => {
    if (goalsData.length === 0) {
      return {
        total_goals: 0,
        total_target: 0,
        total_saved: 0,
        overall_progress: 0,
        goals_completed: 0,
        goals_on_track: 0,
        goals_behind: 0,
        monthly_savings_rate: 0,
        projected_completion: 'N/A',
        achievements: [],
        category_breakdown: [],
        recent_activity: [],
      };
    }

    const totalTarget = goalsData.reduce((sum, goal) => sum + goal.target_amount, 0);
    const totalSaved = goalsData.reduce((sum, goal) => sum + goal.current_amount, 0);
    const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    // Calculate goal status
    const now = new Date();
    const goalsCompleted = goalsData.filter(goal => goal.current_amount >= goal.target_amount).length;
    const goalsOnTrack = goalsData.filter(goal => {
      if (goal.current_amount >= goal.target_amount) return false;
      const targetDate = new Date(goal.target_date);
      const daysRemaining = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const remainingAmount = goal.target_amount - goal.current_amount;
      const dailyRateNeeded = daysRemaining > 0 ? remainingAmount / daysRemaining : 0;
      
      // Calculate current daily rate (simplified)
      const daysSinceCreation = Math.ceil((now.getTime() - new Date(goal.created_at).getTime()) / (1000 * 60 * 60 * 24));
      const currentDailyRate = daysSinceCreation > 0 ? goal.current_amount / daysSinceCreation : 0;
      
      return currentDailyRate >= dailyRateNeeded * 0.8; // 80% of required rate
    }).length;
    const goalsBehind = goalsData.length - goalsCompleted - goalsOnTrack;

    // Calculate monthly savings rate
    const monthlySavingsRate = goalsData.reduce((sum, goal) => {
      const daysSinceCreation = Math.ceil((now.getTime() - new Date(goal.created_at).getTime()) / (1000 * 60 * 60 * 24));
      return sum + (daysSinceCreation > 0 ? (goal.current_amount / daysSinceCreation) * 30 : 0);
    }, 0);

    // Calculate projected completion
    const projectedCompletion = calculateProjectedCompletion(goalsData);

    // Generate achievements
    const achievements = generateAchievements(goalsData);

    // Category breakdown
    const categoryData: {[key: string]: {target: number, saved: number}} = {};
    goalsData.forEach(goal => {
      if (!categoryData[goal.category]) {
        categoryData[goal.category] = { target: 0, saved: 0 };
      }
      categoryData[goal.category].target += goal.target_amount;
      categoryData[goal.category].saved += goal.current_amount;
    });

    const categoryBreakdown = Object.entries(categoryData).map(([category, data]) => ({
      category,
      target: data.target,
      saved: data.saved,
      progress: data.target > 0 ? (data.saved / data.target) * 100 : 0,
      icon: categoryIcons[category] || MoreHorizontal,
    }));

    // Recent activity (mock data for now)
    const recentActivity = generateRecentActivity(goalsData);

    return {
      total_goals: goalsData.length,
      total_target: totalTarget,
      total_saved: totalSaved,
      overall_progress: overallProgress,
      goals_completed: goalsCompleted,
      goals_on_track: goalsOnTrack,
      goals_behind: goalsBehind,
      monthly_savings_rate: monthlySavingsRate,
      projected_completion: projectedCompletion,
      achievements,
      category_breakdown: categoryBreakdown,
      recent_activity: recentActivity,
    };
  };

  const calculateProjectedCompletion = (goalsData: SavingsGoal[]): string => {
    const incompleteGoals = goalsData.filter(goal => goal.current_amount < goal.target_amount);
    if (incompleteGoals.length === 0) return 'All goals completed!';

    // Simple calculation based on current savings rate
    const totalRemaining = incompleteGoals.reduce((sum, goal) => sum + (goal.target_amount - goal.current_amount), 0);
    const currentMonthlyRate = incompleteGoals.reduce((sum, goal) => {
      const daysSinceCreation = Math.ceil((new Date().getTime() - new Date(goal.created_at).getTime()) / (1000 * 60 * 60 * 24));
      return sum + (daysSinceCreation > 0 ? (goal.current_amount / daysSinceCreation) * 30 : 0);
    }, 0);

    if (currentMonthlyRate <= 0) return 'N/A';
    
    const monthsToComplete = Math.ceil(totalRemaining / currentMonthlyRate);
    const completionDate = new Date();
    completionDate.setMonth(completionDate.getMonth() + monthsToComplete);
    
    return completionDate.toLocaleDateString();
  };

  const formatDateSafe = (value: string | null | undefined): string => {
    if (!value) return 'N/A';
    const date = new Date(value);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString();
  };

  const generateAchievements = (goalsData: SavingsGoal[]) => {
    const achievements = [];
    
    if (goalsData.length >= 1) {
      achievements.push({
        id: 'first_goal',
        title: 'First Goal',
        description: 'Created your first savings goal',
        icon: Target,
        unlocked_at: goalsData[0].created_at,
      });
    }

    const completedGoals = goalsData.filter(goal => goal.current_amount >= goal.target_amount);
    if (completedGoals.length >= 1) {
      achievements.push({
        id: 'goal_completed',
        title: 'Goal Achiever',
        description: 'Completed your first savings goal',
        icon: Award,
        unlocked_at: completedGoals[0].updated_at,
      });
    }

    const totalSaved = goalsData.reduce((sum, goal) => sum + goal.current_amount, 0);
    if (totalSaved >= 1000) {
      achievements.push({
        id: 'saver',
        title: 'Super Saver',
        description: 'Saved over $1,000',
        icon: TrendingUp,
        unlocked_at: new Date().toISOString(),
      });
    }

    return achievements;
  };

  const generateRecentActivity = (goalsData: SavingsGoal[]) => {
    // This would typically come from a transaction log
    return [
      {
        id: '1',
        goal_name: goalsData[0]?.name || 'Emergency Fund',
        amount: 500,
        date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        type: 'deposit' as const,
      },
      {
        id: '2',
        goal_name: 'Vacation Fund',
        amount: 200,
        date: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        type: 'deposit' as const,
      },
    ];
  };

  const getStatusColor = (progress: number, targetDate: string) => {
    if (progress >= 100) return colors.success;
    
    const now = new Date();
    const target = new Date(targetDate);
    const daysRemaining = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const remainingProgress = 100 - progress;
    const dailyNeeded = daysRemaining > 0 ? remainingProgress / daysRemaining : Infinity;
    
    if (dailyNeeded > 2) return colors.error; // Behind schedule
    if (dailyNeeded > 1) return colors.warning; // At risk
    return colors.success; // On track
  };

  const getStatusText = (progress: number, targetDate: string) => {
    if (progress >= 100) return 'Completed';
    
    const now = new Date();
    const target = new Date(targetDate);
    const daysRemaining = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining < 0) return 'Overdue';
    if (daysRemaining <= 30) return `${daysRemaining} days left`;
    return 'On track';
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Saving Progress
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Track your financial goals
          </Text>
        </View>
        <View style={[styles.progressBadge, { backgroundColor: colors.primary }]}>
          <TrendingUp size={20} color="#FFFFFF" />
        </View>
      </View>

      {/* Period Filter */}
      <View style={styles.periodFilter}>
        {[
          { key: 'current', label: 'Current' },
          { key: 'completed', label: 'Completed' },
          { key: 'all', label: 'All Goals' },
        ].map((period) => (
          <TouchableOpacity
            key={period.key}
            style={[
              styles.periodOption,
              {
                backgroundColor: selectedPeriod === period.key ? colors.primary : colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setSelectedPeriod(period.key as any)}
          >
            <Text style={[
              styles.periodOptionText,
              {
                color: selectedPeriod === period.key ? '#FFFFFF' : colors.text,
              },
            ]}>
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading progress...
            </Text>
          </View>
        ) : !progress ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <PiggyBank size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Savings Goals
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Start by creating your first savings goal
            </Text>
            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/savings/goals')}
            >
              <Text style={styles.createButtonText}>Create Goal</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Overall Progress */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Overall Progress
              </Text>
              <View style={[styles.progressCard, { backgroundColor: colors.card }]}>
                <View style={styles.progressHeader}>
                  <View style={styles.progressInfo}>
                    <Text style={[styles.progressTitle, { color: colors.text }]}>
                      Total Savings
                    </Text>
                    <Text style={[styles.progressAmount, { color: colors.text }]}>
                      {formatCurrency(progress.total_saved)}
                    </Text>
                    <Text style={[styles.progressTarget, { color: colors.textSecondary }]}>
                      of {formatCurrency(progress.total_target)}
                    </Text>
                  </View>
                  <View style={styles.progressPercentage}>
                    <Text style={[styles.percentageText, { color: colors.primary }]}>
                      {progress.overall_progress.toFixed(1)}%
                    </Text>
                  </View>
                </View>
                
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(progress.overall_progress, 100)}%`,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />
                </View>

                <View style={styles.progressStats}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.success }]}>
                      {progress.goals_completed}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Completed
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.warning }]}>
                      {progress.goals_on_track}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      On Track
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.error }]}>
                      {progress.goals_behind}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      Behind
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Goals List */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Goals
              </Text>
              <View style={styles.goalsList}>
                {goals.map((goal) => {
                  const progressPercent = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0;
                  const statusColor = getStatusColor(progressPercent, goal.target_date);
                  const Icon = categoryIcons[goal.category] || MoreHorizontal;
                  
                  return (
                    <View
                      key={goal.id}
                      style={[styles.goalCard, { backgroundColor: colors.card }]}
                    >
                      <View style={styles.goalHeader}>
                        <View style={styles.goalInfo}>
                          <View style={styles.goalIcon}>
                            <Icon size={20} color={colors.primary} />
                          </View>
                          <View>
                            <Text style={[styles.goalName, { color: colors.text }]}>
                              {goal.name}
                            </Text>
                            <Text style={[styles.goalCategory, { color: colors.textSecondary }]}>
                              {goal.category}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.goalStatus}>
                          <Text style={[styles.goalProgress, { color: statusColor }]}>
                            {progressPercent.toFixed(1)}%
                          </Text>
                          <Text style={[styles.goalStatusText, { color: colors.textSecondary }]}>
                            {getStatusText(progressPercent, goal.target_date)}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.goalAmount}>
                        <Text style={[styles.goalCurrent, { color: colors.text }]}>
                          {formatCurrency(goal.current_amount)}
                        </Text>
                        <Text style={[styles.goalTarget, { color: colors.textSecondary }]}>
                          Target: {formatCurrency(goal.target_amount)}
                        </Text>
                      </View>

                      <View style={styles.goalProgressBar}>
                        <View
                          style={[
                            styles.goalProgressFill,
                            {
                              width: `${Math.min(progressPercent, 100)}%`,
                              backgroundColor: statusColor,
                            },
                          ]}
                        />
                      </View>

                      <View style={styles.goalFooter}>
                        <Text style={[styles.goalDate, { color: colors.textSecondary }]}>
                          Target: {goal.target_date || 'No target date'}
                        </Text>
                        <Text style={[styles.goalRemaining, { color: colors.textSecondary }]}>
                          {formatCurrency(goal.target_amount - goal.current_amount)} remaining
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Category Breakdown */}
            {progress.category_breakdown.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  By Category
                </Text>
                <View style={styles.categoriesList}>
                  {progress.category_breakdown.map((category, index) => (
                    <View
                      key={index}
                      style={[styles.categoryCard, { backgroundColor: colors.card }]}
                    >
                      <View style={styles.categoryHeader}>
                        <View style={styles.categoryInfo}>
                          <category.icon size={20} color={colors.primary} />
                          <Text style={[styles.categoryName, { color: colors.text }]}>
                            {category.category}
                          </Text>
                        </View>
                        <Text style={[styles.categoryProgress, { color: colors.primary }]}>
                          {category.progress.toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.categoryAmount}>
                        <Text style={[styles.categorySaved, { color: colors.text }]}>
                          {formatCurrency(category.saved)}
                        </Text>
                        <Text style={[styles.categoryTarget, { color: colors.textSecondary }]}>
                          of {formatCurrency(category.target)}
                        </Text>
                      </View>
                      <View style={styles.categoryProgressBar}>
                        <View
                          style={[
                            styles.categoryProgressFill,
                            {
                              width: `${Math.min(category.progress, 100)}%`,
                              backgroundColor: colors.primary,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Achievements */}
            {progress.achievements.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Achievements
                </Text>
                <View style={styles.achievementsList}>
                  {progress.achievements.map((achievement) => {
                    const Icon = achievement.icon;
                    return (
                      <View
                        key={achievement.id}
                        style={[styles.achievementCard, { backgroundColor: colors.card }]}
                      >
                        <View style={styles.achievementIcon}>
                          <Icon size={24} color={colors.warning} />
                        </View>
                        <View style={styles.achievementInfo}>
                          <Text style={[styles.achievementTitle, { color: colors.text }]}>
                            {achievement.title}
                          </Text>
                          <Text style={[styles.achievementDescription, { color: colors.textSecondary }]}>
                            {achievement.description}
                          </Text>
                        </View>
                        <CheckCircle size={20} color={colors.success} />
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Recent Activity */}
            {progress.recent_activity.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Recent Activity
                </Text>
                <View style={styles.activityList}>
                  {progress.recent_activity.map((activity) => (
                    <View
                      key={activity.id}
                      style={[styles.activityCard, { backgroundColor: colors.card }]}
                    >
                      <View style={styles.activityIcon}>
                        {activity.type === 'deposit' ? (
                          <TrendingUp size={20} color={colors.success} />
                        ) : activity.type === 'goal_created' ? (
                          <Target size={20} color={colors.primary} />
                        ) : (
                          <Award size={20} color={colors.warning} />
                        )}
                      </View>
                      <View style={styles.activityInfo}>
                        <Text style={[styles.activityTitle, { color: colors.text }]}>
                          {activity.goal_name}
                        </Text>
                        <Text style={[styles.activityDescription, { color: colors.textSecondary }]}>
                          {activity.type === 'deposit' ? 'Deposit' : 
                           activity.type === 'goal_created' ? 'Goal created' : 'Goal completed'}
                        </Text>
                      </View>
                      <View style={styles.activityAmount}>
                        <Text style={[styles.activityValue, { color: colors.success }]}>
                          {activity.type === 'deposit' ? `+${formatCurrency(activity.amount)}` : ''}
                        </Text>
                        <Text style={[styles.activityTime, { color: colors.textSecondary }]}>
                          {formatDateSafe(activity.date)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    opacity: 0.7,
  },
  progressBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  periodFilter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  periodOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  periodOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    borderRadius: 16,
    elevation: 2,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginBottom: 20,
  },
  createButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 2,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  progressCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  progressInfo: {
    flex: 1,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  progressAmount: {
    fontSize: 28,
    fontWeight: '800',
  },
  progressTarget: {
    fontSize: 14,
    opacity: 0.7,
  },
  progressPercentage: {
    alignItems: 'center',
  },
  percentageText: {
    fontSize: 20,
    fontWeight: '800',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  goalsList: {
    gap: 12,
  },
  goalCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  goalName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  goalCategory: {
    fontSize: 13,
    opacity: 0.7,
  },
  goalStatus: {
    alignItems: 'flex-end',
  },
  goalProgress: {
    fontSize: 16,
    fontWeight: '700',
  },
  goalStatusText: {
    fontSize: 12,
    opacity: 0.7,
  },
  goalAmount: {
    marginBottom: 8,
  },
  goalCurrent: {
    fontSize: 18,
    fontWeight: '700',
  },
  goalTarget: {
    fontSize: 13,
    opacity: 0.7,
  },
  goalProgressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginBottom: 8,
  },
  goalProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalDate: {
    fontSize: 12,
    opacity: 0.7,
  },
  goalRemaining: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.7,
  },
  categoriesList: {
    gap: 12,
  },
  categoryCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoryProgress: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryAmount: {
    marginBottom: 8,
  },
  categorySaved: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoryTarget: {
    fontSize: 13,
    opacity: 0.7,
  },
  categoryProgressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
  },
  categoryProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  achievementsList: {
    gap: 12,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  achievementIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  achievementInfo: {
    flex: 1,
    marginLeft: 12,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  achievementDescription: {
    fontSize: 13,
    opacity: 0.7,
  },
  activityList: {
    gap: 8,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  activityDescription: {
    fontSize: 12,
    opacity: 0.7,
  },
  activityAmount: {
    alignItems: 'flex-end',
  },
  activityValue: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  activityTime: {
    fontSize: 12,
    opacity: 0.7,
  },
});
