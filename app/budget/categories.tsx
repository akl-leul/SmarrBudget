import { useAuth } from "@/contexts/AuthContext";
import { useCategories } from '@/contexts/CategoryContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { generateUUID } from '@/hooks/useSavingsGoals';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { ArrowLeft, DollarSign, Edit2, Plus, Target, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface BudgetCategory {
  id: string;
  name: string;
  description?: string;
  default_limit: number;
  period: string;
  is_active: boolean;
  is_custom: boolean;
  created_at: string;
  updated_at: string;
}

export default function BudgetCategoriesScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const { categories: sharedCategories, loading: categoriesLoading } = useCategories();
  const router = useRouter();
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    default_limit: '',
    period: 'monthly',
  });

  const periods = ['weekly', 'monthly', 'quarterly', 'yearly'];

  useEffect(() => {
    loadCategories();
  }, [sharedCategories]);

  const loadCategories = async () => {
    if (!user) return;
    
    try {
      // Convert shared categories to budget categories
      const budgetCategories: BudgetCategory[] = sharedCategories.map((category: any) => ({
        id: category.id,
        name: category.name,
        description: category.description || `Default category for ${category.name.toLowerCase()}`,
        default_limit: 0,
        period: 'monthly',
        is_active: category.is_active || true,
        is_custom: category.is_custom || false,
        created_at: category.created_at || new Date().toISOString(),
        updated_at: category.updated_at || new Date().toISOString(),
      }));

      setCategories(budgetCategories);
    } catch (error) {
      console.error('Error loading categories:', error);
      Alert.alert('Error', 'Failed to load budget categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!user || !formData.name.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    if (!formData.default_limit || parseFloat(formData.default_limit) <= 0) {
      Alert.alert('Error', 'Please enter a valid default limit');
      return;
    }

    try {
      const categoryData: BudgetCategory = {
        id: generateUUID(),
        name: formData.name.trim(),
        description: formData.description.trim(),
        default_limit: parseFloat(formData.default_limit),
        period: formData.period,
        is_active: true,
        is_custom: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (editingCategory) {
        // Update existing category
        setCategories(categories.map(c => 
          c.id === editingCategory.id ? { ...categoryData, id: editingCategory.id } : c
        ));
        Alert.alert('Success', 'Budget category updated successfully');
      } else {
        // Check if category already exists
        if (categories.some(c => c.name.toLowerCase() === formData.name.trim().toLowerCase())) {
          Alert.alert('Error', 'Category already exists');
          return;
        }
        // Add new category
        setCategories([...categories, categoryData]);
        Alert.alert('Success', 'Budget category created successfully');
      }

      setModalVisible(false);
      resetForm();
    } catch (error) {
      console.error('Error saving category:', error);
      Alert.alert('Error', 'Failed to save budget category');
    }
  };

  const handleDeleteCategory = async (category: BudgetCategory) => {
    // Don't allow deletion of system categories
    if (!category.is_custom) {
      Alert.alert(
        'Cannot Delete',
        'System categories cannot be deleted.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check if category is being used in budgets
    try {
      const { data: budgets } = await supabase
        .from('budgets')
        .select('id')
        .eq('category', category.name)
        .eq('user_id', user!.id)
        .limit(1);

      if (budgets && budgets.length > 0) {
        Alert.alert(
          'Cannot Delete',
          'This category is being used in budgets. Please delete those budgets first.',
          [{ text: 'OK' }]
        );
        return;
      }

      Alert.alert(
        'Delete Category',
        `Are you sure you want to delete "${category.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                setCategories(categories.filter(c => c.id !== category.id));
                Alert.alert('Success', 'Budget category deleted successfully');
              } catch (error) {
                console.error('Error deleting category:', error);
                Alert.alert('Error', 'Failed to delete budget category');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error checking category usage:', error);
      Alert.alert('Error', 'Failed to check category usage');
    }
  };

  const handleToggleActive = async (category: BudgetCategory) => {
    try {
      setCategories(categories.map(c => 
        c.id === category.id ? { ...c, is_active: !c.is_active } : c
      ));
    } catch (error) {
      console.error('Error toggling category:', error);
      Alert.alert('Error', 'Failed to update category');
    }
  };

  const openEditModal = (category?: BudgetCategory) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        description: category.description || '',
        default_limit: category.default_limit.toString(),
        period: category.period,
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: '',
        description: '',
        default_limit: '',
        period: 'monthly',
      });
    }
    setModalVisible(true);
  };

  const resetForm = () => {
    setEditingCategory(null);
    setFormData({
      name: '',
      description: '',
      default_limit: '',
      period: 'monthly',
    });
  };

  const getActiveBudgetsCount = async (categoryName: string) => {
    try {
      const { data: budgets } = await supabase
        .from('budgets')
        .select('id')
        .eq('category', categoryName)
        .eq('user_id', user!.id);

      return budgets?.length || 0;
    } catch (error) {
      console.error('Error getting budgets count:', error);
      return 0;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
            Budget Categories
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Manage budget categories and default limits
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
              Loading categories...
            </Text>
          </View>
        ) : categories.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Target size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No Budget Categories Yet
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Create budget categories to organize your budget planning
            </Text>
            <TouchableOpacity
              style={[styles.emptyButton, { backgroundColor: colors.primary }]}
              onPress={() => openEditModal()}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.emptyButtonText}>Create Category</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.categoriesList}>
            {categories.map((category) => (
              <View
                key={category.id}
                style={[
                  styles.categoryCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: category.is_active ? colors.primary + '33' : colors.textSecondary + '33',
                    borderWidth: 2,
                    opacity: category.is_active ? 1 : 0.6,
                  },
                ]}
              >
                <View style={styles.categoryHeader}>
                  <View style={styles.categoryInfo}>
                    <Text style={[styles.categoryName, { color: colors.text }]}>
                      {category.name}
                      {!category.is_active && (
                        <Text style={[styles.inactiveBadge, { color: colors.textSecondary }]}>
                          (Inactive)
                        </Text>
                      )}
                    </Text>
                    {category.description && (
                      <Text style={[styles.categoryDescription, { color: colors.textSecondary }]}>
                        {category.description}
                      </Text>
                    )}
                  </View>
                  <View style={styles.categoryActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.surface }]}
                      onPress={() => openEditModal(category)}
                    >
                      <Edit2 size={16} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.error + '20' }]}
                      onPress={() => handleDeleteCategory(category)}
                    >
                      <Trash2 size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.categoryDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.detailItem}>
                      <DollarSign size={16} color={colors.textSecondary} />
                      <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                        Default Limit:
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.text }]}>
                        {formatCurrency(category.default_limit)}
                      </Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Target size={16} color={colors.textSecondary} />
                      <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                        Period:
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.text }]}>
                        {category.period.charAt(0).toUpperCase() + category.period.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.categoryFooter}>
                  <TouchableOpacity
                    style={[
                      styles.toggleButton,
                      {
                        backgroundColor: category.is_active ? colors.success + '20' : colors.textSecondary + '20',
                      },
                    ]}
                    onPress={() => handleToggleActive(category)}
                  >
                    <View
                      style={[
                        styles.toggleDot,
                        {
                          backgroundColor: category.is_active ? colors.success : colors.textSecondary,
                        },
                      ]}
                    />
                    <Text style={[
                      styles.toggleText,
                      {
                        color: category.is_active ? colors.success : colors.textSecondary,
                      },
                    ]}>
                      {category.is_active ? 'Active' : 'Inactive'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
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
              {editingCategory ? 'Edit Category' : 'New Budget Category'}
            </Text>
            <TouchableOpacity onPress={handleSaveCategory}>
              <Text style={[styles.saveButton, { color: colors.primary }]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Category Name</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter category name"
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
              <Text style={[styles.label, { color: colors.text }]}>Default Limit</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter default limit"
                placeholderTextColor={colors.textSecondary}
                value={formData.default_limit}
                onChangeText={(text) => setFormData({ ...formData, default_limit: text })}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Period</Text>
              <View style={styles.periodGrid}>
                {periods.map((period) => (
                  <TouchableOpacity
                    key={period}
                    style={[
                      styles.periodOption,
                      {
                        backgroundColor: formData.period === period ? colors.primary : colors.card,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => setFormData({ ...formData, period })}
                  >
                    <Text style={[
                      styles.periodText,
                      {
                        color: formData.period === period ? '#FFFFFF' : colors.text,
                      },
                    ]}>
                      {period.charAt(0).toUpperCase() + period.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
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
  categoriesList: {
    gap: 16,
    paddingBottom: 20,
  },
  categoryCard: {
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  inactiveBadge: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  categoryDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  categoryActions: {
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
  categoryDetails: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  detailLabel: {
    fontSize: 13,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 8,
  },
  toggleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  toggleText: {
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
  periodGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  periodOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
