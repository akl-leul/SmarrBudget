import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { generateUUID } from '@/hooks/useSavingsGoals';
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    ArrowLeft,
    Calendar,
    Check,
    DollarSign,
    Edit2,
    Plus,
    Target,
    Trash2
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  created_at: string;
  updated_at: string;
  is_completed: boolean;
}

export default function SavingsGoalsScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    target_amount: '',
    target_date: '',
  });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGoals(data || []);
    } catch (error) {
      console.error('Error loading goals:', error);
      Alert.alert('Error', 'Failed to load savings goals');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGoal = async () => {
    if (!user) return;

    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a goal name');
      return;
    }

    if (!formData.target_amount || parseFloat(formData.target_amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid target amount');
      return;
    }

    if (!formData.target_date) {
      Alert.alert('Error', 'Please select a target date');
      return;
    }

    try {
      const goalData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        target_amount: parseFloat(formData.target_amount),
        target_date: formData.target_date,
        user_id: user.id,
      };

      if (editingGoal) {
        // Update existing goal
        const { error } = await supabase
          .from('savings_goals')
          .update({
            ...goalData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingGoal.id);

        if (error) throw error;
        Alert.alert('Success', 'Savings goal updated successfully');
      } else {
        // Create new goal
        const { error } = await supabase
          .from('savings_goals')
          .insert([{
            id: generateUUID(),
            ...goalData,
            current_amount: 0,
            is_completed: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }]);

        if (error) throw error;
        Alert.alert('Success', 'Savings goal created successfully');
      }

      setModalVisible(false);
      resetForm();
      loadGoals();
    } catch (error) {
      console.error('Error saving goal:', error);
      Alert.alert('Error', 'Failed to save savings goal');
    }
  };

  const handleDeleteGoal = async (goal: SavingsGoal) => {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete "${goal.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('savings_goals')
                .delete()
                .eq('id', goal.id);

              if (error) throw error;
              Alert.alert('Success', 'Savings goal deleted successfully');
              loadGoals();
            } catch (error) {
              console.error('Error deleting goal:', error);
              Alert.alert('Error', 'Failed to delete savings goal');
            }
          },
        },
      ]
    );
  };

  const handleUpdateProgress = async (goal: SavingsGoal, newAmount: number) => {
    try {
      const isCompleted = newAmount >= goal.target_amount;
      
      const { error } = await supabase
        .from('savings_goals')
        .update({
          current_amount: newAmount,
          is_completed: isCompleted,
          updated_at: new Date().toISOString(),
        })
        .eq('id', goal.id);

      if (error) throw error;

      if (isCompleted && !goal.is_completed) {
        Alert.alert('Congratulations!', `You've achieved your goal: ${goal.name}!`);
      }

      loadGoals();
    } catch (error) {
      console.error('Error updating progress:', error);
      Alert.alert('Error', 'Failed to update progress');
    }
  };

  const openEditModal = (goal?: SavingsGoal) => {
    if (goal) {
      setEditingGoal(goal);
      setFormData({
        name: goal.name,
        description: goal.description || '',
        target_amount: goal.target_amount.toString(),
        target_date: goal.target_date,
      });
    } else {
      setEditingGoal(null);
      setFormData({
        name: '',
        description: '',
        target_amount: '',
        target_date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 90 days from now
      });
    }
    setModalVisible(true);
  };

  const resetForm = () => {
    setEditingGoal(null);
    setFormData({
      name: '',
      description: '',
      target_amount: '',
      target_date: '',
    });
  };

  const getProgressPercentage = (goal: SavingsGoal) => {
    return Math.min((goal.current_amount / goal.target_amount) * 100, 100);
  };

  const getDaysRemaining = (targetDate: string) => {
    const today = new Date();
    const target = new Date(targetDate);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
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
            Savings Goals
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Track and achieve your financial goals
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => openEditModal()}
        >
          <Plus size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Loading goals...
            </Text>
          </View>
        ) : goals.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Target size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Savings Goals Yet
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Create your first savings goal to start tracking your progress
            </Text>
            <TouchableOpacity
              style={[styles.emptyButton, { backgroundColor: colors.primary }]}
              onPress={() => openEditModal()}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.emptyButtonText}>Create Goal</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.goalsList}>
            {goals.map((goal) => {
              const progress = getProgressPercentage(goal);
              const daysRemaining = getDaysRemaining(goal.target_date);
              
              return (
                <View
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: goal.is_completed ? colors.success : colors.primary + '33',
                      borderWidth: 2,
                    },
                  ]}
                >
                  <View style={styles.goalHeader}>
                    <View style={styles.goalInfo}>
                      <Text style={[styles.goalName, { color: colors.text }]}>
                        {goal.name}
                        {goal.is_completed && (
                          <Check size={16} color={colors.success} style={styles.completedIcon} />
                        )}
                      </Text>
                      {goal.description && (
                        <Text style={[styles.goalDescription, { color: colors.textSecondary }]}>
                          {goal.description}
                        </Text>
                      )}
                    </View>
                    <View style={styles.goalActions}>
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.surface }]}
                        onPress={() => openEditModal(goal)}
                      >
                        <Edit2 size={16} color={colors.text} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.error + '20' }]}
                        onPress={() => handleDeleteGoal(goal)}
                      >
                        <Trash2 size={16} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.progressSection}>
                    <View style={styles.progressInfo}>
                      <Text style={[styles.progressAmount, { color: colors.text }]}>
                        {formatCurrency(goal.current_amount)}
                      </Text>
                      <Text style={[styles.progressTarget, { color: colors.textSecondary }]}>
                        of {formatCurrency(goal.target_amount)}
                      </Text>
                    </View>
                    <Text style={[styles.progressPercentage, { color: colors.primary }]}>
                      {progress.toFixed(1)}%
                    </Text>
                  </View>

                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${progress}%`,
                          backgroundColor: goal.is_completed ? colors.success : colors.primary,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.goalFooter}>
                    <View style={styles.goalMeta}>
                      <Calendar size={14} color={colors.textSecondary} />
                      <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                        {daysRemaining} days left
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.updateButton, { backgroundColor: colors.primary + '20' }]}
                      onPress={() => {
                        Alert.prompt(
                          'Update Progress',
                          'Enter new amount saved:',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Update',
                              onPress: (amount?: string) => {
                                if (amount && !isNaN(parseFloat(amount))) {
                                  handleUpdateProgress(goal, parseFloat(amount));
                                }
                              },
                            },
                          ],
                          'plain-text',
                          goal.current_amount.toString()
                        );
                      }}
                    >
                      <DollarSign size={14} color={colors.primary} />
                      <Text style={[styles.updateButtonText, { color: colors.primary }]}>
                        Update
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={[styles.cancelButton, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editingGoal ? 'Edit Goal' : 'New Savings Goal'}
            </Text>
            <TouchableOpacity onPress={handleSaveGoal}>
              <Text style={[styles.saveButton, { color: colors.primary }]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Goal Name</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter goal name"
                placeholderTextColor={colors.textSecondary}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Description (Optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter description"
                placeholderTextColor={colors.textSecondary}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Target Amount</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter target amount"
                placeholderTextColor={colors.textSecondary}
                value={formData.target_amount}
                onChangeText={(text) => setFormData({ ...formData, target_amount: text })}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Target Date</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
                value={formData.target_date}
                onChangeText={(text) => setFormData({ ...formData, target_date: text })}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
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
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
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
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  goalsList: {
    gap: 16,
    paddingBottom: 20,
  },
  goalCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  goalInfo: {
    flex: 1,
  },
  goalName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  completedIcon: {
    marginLeft: 8,
  },
  goalDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  goalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressInfo: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  progressAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  progressTarget: {
    fontSize: 14,
    marginLeft: 4,
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: '600',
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
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  updateButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  cancelButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
});
