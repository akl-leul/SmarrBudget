import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from './AuthContext';

// Simple UUID generator
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

interface Category {
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  is_custom?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  default_limit?: number;
  period?: string;
}

interface CategoryContextType {
  categories: Category[];
  addCategory: (category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  loading: boolean;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

const defaultColors = [
  '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444',
  '#059669', '#6366F1', '#6B7280', '#DC2626', '#2563EB'
];

// Default system categories
const SYSTEM_CATEGORIES = [
  // Income categories
  'Salary', 'Freelance', 'Investment', 'Gift', 'Other Income',
  // Expense categories  
  'Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 
  'Bills & Utilities', 'Healthcare', 'Education', 'Travel', 'Other Expense'
];

export function CategoryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, [user]);

  const loadCategories = async () => {
    if (!user) return;
    
    try {
      // Load system categories
      const systemCategories: Category[] = SYSTEM_CATEGORIES.map((name, index) => ({
        id: `system-${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        description: `Default category for ${name.toLowerCase()}`,
        color: defaultColors[index % defaultColors.length],
        is_custom: false,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      // For now, just use system categories
      // In the future, we could load custom categories from a database table
      setCategories(systemCategories);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const addCategory = (categoryData: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => {
    if (!user) return;

    // Check if category already exists
    if (categories.some(c => c.name.toLowerCase() === categoryData.name.toLowerCase())) {
      Alert.alert('Error', 'Category already exists');
      return;
    }

    const newCategory: Category = {
      ...categoryData,
      id: generateUUID(),
      is_custom: true,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      color: categoryData.color || defaultColors[0],
    };

    setCategories([...categories, newCategory]);
  };

  const updateCategory = (id: string, updates: Partial<Category>) => {
    if (!user) return;

    // Don't allow updating system categories
    const category = categories.find(c => c.id === id);
    if (category && !category.is_custom) {
      Alert.alert('Error', 'System categories cannot be modified');
      return;
    }

    setCategories(categories.map(c => 
      c.id === id 
        ? { ...c, ...updates, updated_at: new Date().toISOString() }
        : c
    ));
  };

  const deleteCategory = (id: string) => {
    if (!user) return;

    // Don't allow deletion of system categories
    const category = categories.find(c => c.id === id);
    if (category && !category.is_custom) {
      Alert.alert('Error', 'System categories cannot be deleted');
      return;
    }

    setCategories(categories.filter(c => c.id !== id));
  };

  return (
    <CategoryContext.Provider
      value={{
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        loading,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
}
