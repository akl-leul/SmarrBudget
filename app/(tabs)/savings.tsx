import { DatePicker } from '@/components/DatePicker';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useSavingsGoals } from '@/hooks/useSavingsGoals';
import { SavingsGoal } from '@/types/database';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Calendar, CheckSquare, ChevronDown, Download, Edit2, HandCoins, Plus, Search, Target, Trash2, TrendingUp, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FullPageLoader } from '../../components/LoadingAnimation';

export default function SavingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { 
    goals, 
    loading, 
    createGoal, 
    updateGoal, 
    deleteGoal, 
    addToGoal 
  } = useSavingsGoals();
  const { formatCurrency } = useCurrency();
  const { colors } = useTheme();
  const { t } = useLanguage();

  // State declarations
  const [showAddGoalModal, setShowAddGoalModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showAddFundsModal, setShowAddFundsModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'deadline' | 'progress' | 'created_at' | 'target_amount'>('deadline');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // all, active, completed, paused
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(true); // Always show stats
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // Goal templates
  const goalTemplates = [
    {
      name: 'Emergency Fund',
      targetAmount: 10000,
      category: 'Emergency',
      timeframe: '12 months',
      description: 'Build a safety net for unexpected expenses',
      notes: 'Recommended: 3-6 months of expenses'
    },
    {
      name: 'Vacation Fund',
      targetAmount: 3000,
      category: 'Travel',
      timeframe: '6 months',
      description: 'Save for your dream vacation',
      notes: 'Include flights, hotels, and activities'
    },
    {
      name: 'New Car',
      targetAmount: 20000,
      category: 'Transportation',
      timeframe: '24 months',
      description: 'Save for a new vehicle',
      notes: 'Consider down payment and taxes'
    },
    {
      name: 'Home Down Payment',
      targetAmount: 50000,
      category: 'Housing',
      timeframe: '36 months',
      description: 'Save for your first home',
      notes: 'Aim for 20% down payment'
    }
  ];

  // Categories for goals
  const categories = [
    'Emergency Fund',
    'Vacation', 
    'Home Purchase',
    'Car Purchase',
    'Education',
    'Retirement',
    'Investment',
    'Healthcare',
    'Travel',
    'Other'
  ];
  
  // Helper functions
  const resetForm = () => {
    setGoalName('');
    setTargetAmount('');
    setCurrentAmount('');
    setTargetDate('');
    setCategory('');
    setNotes('');
    setEditingGoal(null);
  };
  
  // Enhanced filtering and sorting logic
  const getFilteredGoals = () => {
    let filtered = goals;
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(goal => 
        goal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        goal.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        goal.notes?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filter !== 'all') {
      filtered = filtered.filter(goal => goal.status === filter);
    }
    
    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(goal => goal.category === selectedCategory);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'target_amount':
          return b.target_amount - a.target_amount;
        case 'progress':
          const progressA = calculateProgress(a.current_amount, a.target_amount);
          const progressB = calculateProgress(b.current_amount, b.target_amount);
          return progressB - progressA;
        case 'created_at':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
    
    return filtered;
  };
  
  // Statistics calculations
  const getSavingsStats = () => {
    const activeGoals = goals.filter(g => g.status === 'active');
    const completedGoals = goals.filter(g => g.status === 'completed');
    const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0);
    const totalSaved = goals.reduce((sum, goal) => sum + goal.current_amount, 0);
    const averageProgress = goals.length > 0 
      ? goals.reduce((sum, goal) => sum + calculateProgress(goal.current_amount, goal.target_amount), 0) / goals.length 
      : 0;
    
    // Category breakdown
    const categoryStats = categories.map(cat => {
      const catGoals = goals.filter(g => g.category === cat);
      const catTotal = catGoals.reduce((sum, goal) => sum + goal.current_amount, 0);
      return { category: cat, amount: catTotal, count: catGoals.length };
    }).filter(stat => stat.count > 0);
    
    return {
      totalGoals: goals.length,
      activeGoals: activeGoals.length,
      completedGoals: completedGoals.length,
      totalTarget,
      totalSaved,
      averageProgress,
      categoryStats,
      completionRate: goals.length > 0 ? (completedGoals.length / goals.length) * 100 : 0
    };
  };
  
  // Bulk operations
  const toggleGoalSelection = (goalId: string) => {
    setSelectedGoals(prev => 
      prev.includes(goalId) 
        ? prev.filter(id => id !== goalId)
        : [...prev, goalId]
    );
  };
  
  const handleBulkDelete = () => {
    Alert.alert(
      'Delete Selected Goals',
      `Are you sure you want to delete ${selectedGoals.length} goal(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const promises = selectedGoals.map(id => deleteGoal(id));
            await Promise.all(promises);
            setSelectedGoals([]);
            setShowBulkActions(false);
          }
        }
      ]
    );
  };
  
  const handleBulkStatusChange = (newStatus: string) => {
    const promises = selectedGoals.map(id => {
      const goal = goals.find(g => g.id === id);
      if (goal) {
        return updateGoal(id, { status: newStatus as any });
      }
      return Promise.resolve();
    });
    Promise.all(promises).then(() => {
      setSelectedGoals([]);
      setShowBulkActions(false);
    });
  };
  
  // Export functionality
  const exportGoals = () => {
    const csvContent = [
      ['Name', 'Category', 'Target Amount', 'Current Amount', 'Progress', 'Status', 'Created Date', 'Deadline'],
      ...goals.map(goal => [
        goal.name,
        goal.category || 'N/A',
        goal.target_amount.toString(),
        goal.current_amount.toString(),
        `${Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 999)}%`,
        goal.status,
        new Date(goal.created_at).toLocaleDateString(),
        goal.deadline || 'N/A'
      ])
    ].map(row => row.join(',')).join('\n');
    
    // In a real app, you'd use a library to save this to device storage
    console.log('CSV Export:', csvContent);
    Alert.alert(
      'Export Complete',
      `Exported ${goals.length} goals to CSV`,
      [{ text: 'OK' }]
    );
  };
  
  // Goal templates
  const createGoalFromTemplate = (template: any) => {
    setGoalName(template.name);
    setTargetAmount(template.targetAmount.toString());
    setCategory(template.category);
    setNotes(template.notes || '');
    
    // Set deadline based on template timeframe
    const today = new Date();
    const deadline = new Date(today);
    if (template.timeframe === '6 months') {
      deadline.setMonth(deadline.getMonth() + 6);
    } else if (template.timeframe === '12 months') {
      deadline.setMonth(deadline.getMonth() + 12);
    } else if (template.timeframe === '18 months') {
      deadline.setMonth(deadline.getMonth() + 18);
    } else if (template.timeframe === '2 years') {
      deadline.setFullYear(deadline.getFullYear() + 2);
    } else if (template.timeframe === '3 years') {
      deadline.setFullYear(deadline.getFullYear() + 3);
    }
    setTargetDate(deadline.toISOString().split('T')[0]);
    
    // Close templates modal and open create goal modal
    setShowTemplatesModal(false);
    setShowAddGoalModal(true);
  };

  const handleCreateGoal = async () => {
    if (!goalName || !targetAmount || !targetDate) {
      Alert.alert(
        'Error',
        'Please fill in all required fields',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    try {
      const result = await createGoal({
        name: goalName,
        target_amount: parseFloat(targetAmount),
        current_amount: parseFloat(currentAmount) || 0,
        deadline: targetDate,
        category: category || null,
        notes: notes || null,
        status: 'active',
      });
      
      if (result.error) {
        Alert.alert(
          'Error',
          `Failed to create savings goal: ${result.error.message}`,
          [{ text: 'OK' }]
        );
        return;
      }
      
      resetForm();
      setShowAddGoalModal(false);
      Alert.alert(
        'Success',
        'Savings goal created successfully',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Unexpected error creating goal:', error);
      Alert.alert(
        'Error',
        'An unexpected error occurred while creating the savings goal',
        [{ text: 'OK' }]
      );
    }
    setSaving(false);
  };

  const handleUpdateGoal = async () => {
    if (!goalName || !targetAmount || !targetDate) {
      Alert.alert(
        'Error',
        'Please fill in all required fields',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    try {
      const result = await updateGoal(editingGoal!.id, {
        name: goalName,
        target_amount: parseFloat(targetAmount),
        current_amount: parseFloat(currentAmount) || 0,
        deadline: targetDate,
        category: category || null,
        notes: notes || null,
        status: editingGoal!.status,
      });
      
      if (result.error) {
        Alert.alert(
          'Error',
          `Failed to update savings goal: ${result.error.message}`,
          [{ text: 'OK' }]
        );
        return;
      }
      
      resetForm();
      setShowAddGoalModal(false);
      Alert.alert(
        'Success',
        'Savings goal updated successfully',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Unexpected error updating goal:', error);
      Alert.alert(
        'Error',
        'An unexpected error occurred while updating the savings goal',
        [{ text: 'OK' }]
      );
    }
    setSaving(false);
  };

  const handleDeleteGoal = (goal: SavingsGoal) => {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete "${goal.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteGoal(goal.id);
            if (result.error) {
              Alert.alert(
                'Error',
                `Failed to delete savings goal: ${result.error.message}`,
                [{ text: 'OK' }]
              );
            } else {
              Alert.alert(
                'Success',
                'Savings goal deleted successfully',
                [{ text: 'OK' }]
              );
            }
          },
        },
      ]
    );
  };

  const handleAddFunds = async () => {
    if (!selectedGoal || !addFundsAmount) {
      Alert.alert(
        'Error',
        'Please enter an amount to add',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    try {
      const result = await addToGoal(selectedGoal.id, parseFloat(addFundsAmount));
      if (result.error) {
        Alert.alert(
          'Error',
          `Failed to add funds: ${result.error.message}`,
          [{ text: 'OK' }]
        );
        return;
      }
      
      setAddFundsAmount('');
      setShowAddFundsModal(false);
      setSelectedGoal(null);
      Alert.alert(
        'Success',
        `Added $${addFundsAmount} to ${selectedGoal.name}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Unexpected error adding funds:', error);
      Alert.alert(
        'Error',
        'An unexpected error occurred while adding funds',
        [{ text: 'OK' }]
      );
    }
    setSaving(false);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setTargetAmount(goal.target_amount.toString());
    setCurrentAmount(goal.current_amount.toString());
    setTargetDate(goal.deadline || '');
    setCategory(goal.category || '');
    setNotes(goal.notes || '');
    setShowAddGoalModal(true);
  };

  const openAddFundsModal = (goal: SavingsGoal) => {
    setSelectedGoal(goal);
    setAddFundsAmount('');
    setShowAddFundsModal(true);
  };

  // Utility functions
  const calculateProgress = (currentAmount: number, targetAmount: number) => {
    if (!targetAmount || targetAmount === 0) return 0;
    const progress = (currentAmount / targetAmount) * 100;
    return Math.min(progress, 999.9); // Cap at 999.9% to display well
  };

  const formatProgress = (progress: number) => {
    if (isNaN(progress) || !isFinite(progress)) return '0%';
    return `${Math.round(progress)}%`;
  };

  const getDaysRemaining = (deadline: string) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Main render
  if (loading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.authPrompt}>
          <HandCoins size={64} color={colors.primary} />
          <Text style={[styles.authPromptTitle, { color: colors.text }]}>Sign In Required</Text>
          <Text style={[styles.authPromptText, { color: colors.textSecondary }]}>
            Please sign in to manage your savings goals
          </Text>
          <TouchableOpacity
            style={[styles.signInButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    loading ? (
      <FullPageLoader type="pulse" />
    ) : (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Enhanced Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Savings Goals</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                resetForm();
                setShowTemplatesModal(true);
              }}
            >
              <Plus size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Statistics Panel - Always Visible */}
        <View style={[styles.statsPanel, { backgroundColor: colors.card }]}>
            <Text style={[styles.statsTitle, { color: colors.text }]}>Savings Overview</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {getSavingsStats().totalGoals}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Goals</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {formatCurrency(getSavingsStats().totalSaved)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Saved</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {Math.round(getSavingsStats().completionRate)}%
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completion</Text>
              </View>
            </View>
        </View>

        {/* Search and Filter Bar - Always Visible */}
        <View style={[styles.filtersPanel, { backgroundColor: colors.card }]}>
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Search size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Search goals..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Dropdown Filters */}
          <View style={styles.dropdownRow}>
            {/* Sort Dropdown */}
            <TouchableOpacity
              style={[styles.dropdownButton, { backgroundColor: colors.background }]}
              onPress={() => setShowSortDropdown(!showSortDropdown)}
            >
              <Text style={[styles.dropdownText, { color: colors.text }]}>
                {sortBy === 'name' ? 'Name' : 
                 sortBy === 'target_amount' ? 'Target Amount' : 
                 sortBy === 'progress' ? 'Progress' : 
                 sortBy === 'created_at' ? 'Date Created' : 'Deadline'}
              </Text>
              <ChevronDown size={16} color={colors.textSecondary} />
            </TouchableOpacity>
            
            {/* Status Filter Dropdown */}
            <TouchableOpacity
              style={[styles.dropdownButton, { backgroundColor: colors.background }]}
              onPress={() => setShowFilterDropdown(!showFilterDropdown)}
            >
              <Text style={[styles.dropdownText, { color: colors.text }]}>
                {filter === 'all' ? 'All Status' : 
                 filter === 'active' ? 'Active' : 
                 filter === 'completed' ? 'Completed' : 'Paused'}
              </Text>
              <ChevronDown size={16} color={colors.textSecondary} />
            </TouchableOpacity>
            
            {/* Category Filter Dropdown */}
            <TouchableOpacity
              style={[styles.dropdownButton, { backgroundColor: colors.background }]}
              onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
            >
              <Text style={[styles.dropdownText, { color: colors.text }]}>
                {selectedCategory === 'all' ? 'All Categories' : selectedCategory}
              </Text>
              <ChevronDown size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          
          {/* Dropdown Menus */}
          {showSortDropdown && (
            <View style={[styles.dropdownMenu, { backgroundColor: colors.card }]}>
              {[
                { key: 'created_at', label: 'Date Created' },
                { key: 'name', label: 'Name' },
                { key: 'target_amount', label: 'Target Amount' },
                { key: 'progress', label: 'Progress' }
              ].map(sort => (
                <TouchableOpacity
                  key={sort.key}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSortBy(sort.key as any);
                    setShowSortDropdown(false);
                  }}
                >
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>{sort.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {showFilterDropdown && (
            <View style={[styles.dropdownMenu, { backgroundColor: colors.card }]}>
              {[
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'completed', label: 'Completed' },
                { key: 'paused', label: 'Paused' }
              ].map(status => (
                <TouchableOpacity
                  key={status.key}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setFilter(status.key);
                    setShowFilterDropdown(false);
                  }}
                >
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>{status.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {showCategoryDropdown && (
            <View style={[styles.dropdownMenu, { backgroundColor: colors.card }]}>
              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={() => {
                  setSelectedCategory('all');
                  setShowCategoryDropdown(false);
                }}
              >
                <Text style={[styles.dropdownItemText, { color: colors.text }]}>All Categories</Text>
              </TouchableOpacity>
              {categories.map(category => (
                <TouchableOpacity
                  key={category}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSelectedCategory(category);
                    setShowCategoryDropdown(false);
                  }}
                >
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>{category}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        {showBulkActions && selectedGoals.length > 0 && (
          <View style={[styles.bulkActionsBar, { backgroundColor: colors.primary }]}>
            <Text style={styles.bulkActionsText}>
              {selectedGoals.length} goal(s) selected
            </Text>
            <View style={styles.bulkActionsButtons}>
              <TouchableOpacity 
                style={styles.bulkActionButton}
                onPress={() => handleBulkStatusChange('active')}
              >
                <Text style={styles.bulkActionText}>Activate</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.bulkActionButton}
                onPress={() => handleBulkStatusChange('paused')}
              >
                <Text style={styles.bulkActionText}>Pause</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.bulkActionButton, styles.bulkDeleteButton]}
                onPress={handleBulkDelete}
              >
                <Text style={styles.bulkActionText}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.bulkActionButton}
                onPress={() => {
                  setSelectedGoals([]);
                  setShowBulkActions(false);
                }}
              >
                <Text style={styles.bulkActionText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {goals.length === 0 ? (
            <View style={styles.emptyState}>
              <Target size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
                No Savings Goals Yet
              </Text>
              <Text style={[styles.emptyStateDescription, { color: colors.textSecondary }]}>
                Start saving for your goals by creating your first savings goal
              </Text>
              <TouchableOpacity
                style={[styles.createFirstButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  resetForm();
                  setShowTemplatesModal(true);
                }}
              >
                <Text style={styles.createFirstButtonText}>Create Your First Goal</Text>
              </TouchableOpacity>
            </View>
          ) : getFilteredGoals().length === 0 ? (
            <View style={styles.emptyState}>
              <Search size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
                No Goals Found
              </Text>
              <Text style={[styles.emptyStateDescription, { color: colors.textSecondary }]}>
                {searchQuery 
                  ? `No goals match "${searchQuery}"`
                  : filter !== 'all' || selectedCategory !== 'all'
                    ? 'No goals match the selected filters'
                    : 'No goals found'
                }
              </Text>
              <TouchableOpacity
                style={[styles.createFirstButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setSearchQuery('');
                  setFilter('all');
                  setSelectedCategory('all');
                }}
              >
                <Text style={styles.createFirstButtonText}>Clear Filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.goalsContainer}>
              {getFilteredGoals().map((goal: SavingsGoal) => {
                const progress = calculateProgress(goal.current_amount, goal.target_amount);
                const daysRemaining = getDaysRemaining(goal.deadline || '');
                const isSelected = selectedGoals.includes(goal.id);
                
                return (
                  <View
                    key={goal.id}
                    style={[styles.goalCard, { backgroundColor: colors.card }]}
                  >
                    {/* Bulk Selection Checkbox */}
                    {showBulkActions && (
                      <TouchableOpacity
                        style={styles.checkboxContainer}
                        onPress={() => toggleGoalSelection(goal.id)}
                      >
                        <View style={[styles.checkbox, isSelected && styles.checkboxSelected, { borderColor: colors.primary, backgroundColor: isSelected ? colors.primary : 'transparent' }]}>
                          {isSelected && <Text style={styles.checkmark}>✓</Text>}
                        </View>
                      </TouchableOpacity>
                    )}
                    
                    <LinearGradient
                      colors={[colors.primary + '20', colors.primary + '05']}
                      style={styles.goalHeader}
                    >
                      <View style={styles.goalInfo}>
                        <Text style={[styles.goalName, { color: colors.text }]}>
                          {goal.name}
                        </Text>
                        {goal.category && (
                          <Text style={[styles.goalCategory, { color: colors.textSecondary }]}>
                            {goal.category}
                          </Text>
                        )}
                        <Text style={[styles.goalTarget, { color: colors.textSecondary }]}>
                          Target: {formatCurrency(goal.target_amount)}
                        </Text>
                      </View>
                      <View style={styles.goalActions}>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.surface }]}
                          onPress={() => openAddFundsModal(goal)}
                        >
                          <HandCoins size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.surface }]}
                          onPress={() => openEditModal(goal)}
                        >
                          <Edit2 size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.surface }]}
                          onPress={() => handleDeleteGoal(goal)}
                        >
                          <Trash2 size={16} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </LinearGradient>

                    <View style={styles.goalProgress}>
                      <View style={styles.progressInfo}>
                        <Text style={[styles.progressText, { color: colors.text }]}>
                          {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
                        </Text>
                        <Text style={[styles.progressPercentage, { color: colors.primary }]}>
                          {formatProgress(progress)}
                        </Text>
                      </View>
                      <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                        <View
                          style={[
                            styles.progressFill,
                            { 
                              backgroundColor: colors.primary,
                              width: `${Math.min(progress, 100)}%`
                            }
                          ]}
                        />
                      </View>
                      <View style={styles.goalMeta}>
                        <View style={styles.metaItem}>
                          <Calendar size={14} color={colors.textSecondary} />
                          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                            {daysRemaining} days left
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <TrendingUp size={14} color={colors.textSecondary} />
                          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                            {formatCurrency(goal.target_amount - goal.current_amount)} to go
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Add/Edit Goal Modal */}
        <Modal
          visible={showAddGoalModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <KeyboardAvoidingView
            style={[styles.modalContainer, { backgroundColor: colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingGoal ? 'Edit Goal' : 'Create Goal'}
              </Text>
              <TouchableOpacity onPress={() => setShowAddGoalModal(false)}>
                <Text style={[styles.modalCloseButton, { color: colors.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Goal Name</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text
                  }]}
                  placeholder="e.g., Emergency Fund"
                  placeholderTextColor={colors.textSecondary}
                  value={goalName}
                  onChangeText={setGoalName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Target Amount</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text
                  }]}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  value={targetAmount}
                  onChangeText={setTargetAmount}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Current Amount</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text
                  }]}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  value={currentAmount}
                  onChangeText={setCurrentAmount}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Target Date</Text>
                <DatePicker
                  value={targetDate}
                  onChangeDate={setTargetDate}
                  placeholder="Select target date"
                />
              </View>
              
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.categoryOptions}>
                    {categories.map(cat => (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.categoryOption, category === cat && styles.categoryOptionSelected, { backgroundColor: category === cat ? colors.primary : colors.surface, borderColor: colors.border }]}
                        onPress={() => setCategory(cat)}
                      >
                        <Text style={[styles.categoryOptionText, { color: category === cat ? '#FFFFFF' : colors.text }]}>{cat}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
              
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.formInput, styles.formTextArea, { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text
                  }]}
                  placeholder="Add any notes about this goal..."
                  placeholderTextColor={colors.textSecondary}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: colors.primary }]}
                onPress={editingGoal ? handleUpdateGoal : handleCreateGoal}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {editingGoal ? 'Update Goal' : 'Create Goal'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Goal Templates Modal */}
        <Modal
          visible={showTemplatesModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Goal Templates</Text>
              <TouchableOpacity onPress={() => setShowTemplatesModal(false)}>
                <Text style={[styles.modalCloseButton, { color: colors.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalContent}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }]}>Choose a template to get started:</Text>
              
              {goalTemplates.map(template => (
                <TouchableOpacity
                  key={template.name}
                  style={[styles.templateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => createGoalFromTemplate(template)}
                >
                  <View style={styles.templateHeader}>
                    <Text style={[styles.templateName, { color: colors.text }]}>{template.name}</Text>
                    <Text style={[styles.templateAmount, { color: colors.primary }]}>{formatCurrency(template.targetAmount)}</Text>
                  </View>
                  <Text style={[styles.templateDescription, { color: colors.textSecondary }]}>{template.description}</Text>
                  <View style={styles.templateMeta}>
                    <Text style={[styles.templateCategory, { color: colors.primary }]}>{template.category}</Text>
                    <Text style={[styles.templateTimeframe, { color: colors.textSecondary }]}>Suggested: {template.timeframe}</Text>
                  </View>
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                style={[styles.templateCard, styles.customTemplateCard, { backgroundColor: colors.card, borderColor: colors.primary, borderWidth: 2 }]}
                onPress={() => {
                  resetForm();
                  setShowTemplatesModal(false);
                  setShowAddGoalModal(true);
                }}
              >
                <Text style={[styles.templateName, { color: colors.primary }]}>Create Custom Goal</Text>
                <Text style={[styles.templateDescription, { color: colors.textSecondary }]}>Start from scratch with your own parameters</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Modal>
        
        {/* Add Funds Modal */}
        <Modal
          visible={showAddFundsModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <KeyboardAvoidingView
            style={[styles.modalContainer, { backgroundColor: colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Add Funds
              </Text>
              <TouchableOpacity onPress={() => setShowAddFundsModal(false)}>
                <Text style={[styles.modalCloseButton, { color: colors.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {selectedGoal && (
                <View style={styles.addFundsInfo}>
                  <Text style={[styles.addFundsGoalName, { color: colors.text }]}>
                    {selectedGoal.name}
                  </Text>
                  <Text style={[styles.addFundsCurrentAmount, { color: colors.textSecondary }]}>
                    Current: {formatCurrency(selectedGoal.current_amount)}
                  </Text>
                  <Text style={[styles.addFundsTargetAmount, { color: colors.textSecondary }]}>
                    Target: {formatCurrency(selectedGoal.target_amount)}
                  </Text>
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Amount to Add</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text
                  }]}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  value={addFundsAmount}
                  onChangeText={setAddFundsAmount}
                  keyboardType="numeric"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: colors.primary }]}
                onPress={handleAddFunds}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Add Funds</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </Modal>
        
        {/* Floating Action Buttons */}
        <View style={styles.floatingActions}>
          <TouchableOpacity
            style={[styles.fab, { backgroundColor: colors.primary }]}
            onPress={() => setShowBulkActions(!showBulkActions)}
          >
            <CheckSquare size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fab, styles.fabSecondary, { backgroundColor: colors.card }]}
            onPress={exportGoals}
          >
            <Download size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  createFirstButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  createFirstButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  goalsContainer: {
    gap: 16,
    paddingBottom: 20,
  },
  goalCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  goalInfo: {
    flex: 1,
  },
  goalName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  goalTarget: {
    fontSize: 14,
  },
  goalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalProgress: {
    padding: 16,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '500',
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: '700',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalCloseButton: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  formInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  modalActions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  submitButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  addFundsInfo: {
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  addFundsGoalName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  addFundsCurrentAmount: {
    fontSize: 16,
    marginBottom: 4,
  },
  addFundsTargetAmount: {
    fontSize: 16,
  },
  authPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  authPromptTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  authPromptText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  signInButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200,
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Enhanced header styles
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Statistics panel styles
  statsPanel: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  // Filters panel styles
  filtersPanel: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  dropdownButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  dropdownText: {
    fontSize: 14,
  },
  dropdownMenu: {
    marginTop: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    zIndex: 1000,
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemText: {
    fontSize: 14,
  },
  filterScroll: {
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  activeFilterChip: {
    // Style handled by dynamic backgroundColor
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryScroll: {
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  activeCategoryChip: {
    // Style handled by dynamic backgroundColor
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sortContainer: {
    marginBottom: 8,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  activeSortChip: {
    // Style handled by dynamic backgroundColor
  },
  sortText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Bulk actions styles
  bulkActionsBar: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bulkActionsText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  bulkActionsButtons: {
    flexDirection: 'row',
  },
  bulkActionButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
  },
  bulkDeleteButton: {
    backgroundColor: 'rgba(220, 38, 38, 0.8)',
  },
  bulkActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  // Checkbox styles for bulk selection
  checkboxContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 1,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    // Style handled by dynamic backgroundColor
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // Goal category style
  goalCategory: {
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
  },
  // Category option styles for form
  categoryOptions: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  categoryOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
  },
  categoryOptionSelected: {
    // Style handled by dynamic backgroundColor
  },
  categoryOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Text area style
  formTextArea: {
    height: 80,
  },
  // Floating action buttons
  floatingActions: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    alignItems: 'flex-end',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  fabSecondary: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  // Template modal styles
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  templateCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  customTemplateCard: {
    // Additional styling for custom template option
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  templateAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  templateDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  templateMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  templateCategory: {
    fontSize: 12,
    fontWeight: '500',
  },
  templateTimeframe: {
    fontSize: 12,
  },
});
