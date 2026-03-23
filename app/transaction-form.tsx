import { FullPageLoader } from '@/components/LoadingAnimation';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { supabase } from '@/lib/supabase';
import { OfflineStorageService } from '@/services/offlineStorage';
import { TRANSACTION_CATEGORIES } from '@/types/database';
import { notificationManager } from '@/utils/notificationManager';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function TransactionFormScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const transactionId = params.id as string | undefined;
  const { isOnline, executeOrQueue } = useOfflineSync();

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (transactionId) {
      loadTransaction();
    }
  }, [transactionId]);

  const loadTransaction = async () => {
    if (!transactionId) return;

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .maybeSingle();

    if (error || !data) {
      setError('Failed to load transaction');
      return;
    }

    setType(data.type);
    setCategory(data.category);
    setAmount(data.amount.toString());
    setNote(data.note || '');
    setDate(data.date);
  };

  const handleSubmit = async () => {
    if (!category || !amount) {
      setError('Please fill in all required fields');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (transactionId) {
        // Update existing transaction
        const result = await executeOrQueue('update', 'transactions', {
          id: transactionId,
          type,
          category,
          amount: amountNum,
          note,
          date,
        });

        if (result.queued) {
          Alert.alert(
            'Offline Mode',
            'Your transaction will be updated when you\'re back online.',
            [{ text: 'OK' }]
          );
        }

        // Log analytics (don't throw on error)
        try {
          await executeOrQueue('create', 'analytics_logs', {
            user_id: user!.id,
            action_type: 'transaction_updated',
            action_details: { transaction_id: transactionId, type, category },
          });
        } catch (e) {
          console.log('Analytics logging failed:', e);
        }
      } else {
        // Create new transaction (let database generate ID and timestamps)
        const result = await executeOrQueue('create', 'transactions', {
          user_id: user!.id,
          type,
          category,
          amount: amountNum,
          note,
          date,
        });

        if (result.queued) {
          Alert.alert(
            'Offline Mode',
            'Your transaction will be saved when you\'re back online.',
            [{ text: 'OK' }]
          );
        }

        // Log analytics (don't throw on error)
        try {
          await executeOrQueue('create', 'analytics_logs', {
            user_id: user!.id,
            action_type: 'transaction_created',
            action_details: { type, category, amount: amountNum },
          });
        } catch (e) {
          console.log('Analytics logging failed:', e);
        }

        // Show notification for new transaction
        try {
          await notificationManager.showTransactionNotification(type, amountNum, category);
        } catch (e) {
          console.log('Notification failed:', e);
        }
      }

      // Clear cached transactions to force refresh
      if (user) {
        await OfflineStorageService.clearCache('cache_transactions');
        await OfflineStorageService.clearCache('cache_balance');
      }

      router.push('/(tabs)');
    } catch (err: any) {
      console.error('Transaction save error:', err);
      const errorMessage = err?.message || 'Failed to save transaction';
      setError(errorMessage);
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            
            const result = await executeOrQueue('delete', 'transactions', {
              id: transactionId,
            });

            if (result.queued) {
              Alert.alert(
                'Offline Mode',
                'Your transaction will be deleted when you\'re back online.',
                [{ text: 'OK' }]
              );
            }

            // Log analytics (don't throw on error)
            try {
              await executeOrQueue('create', 'analytics_logs', {
                user_id: user!.id,
                action_type: 'transaction_deleted',
                action_details: { transaction_id: transactionId },
              });
            } catch (e) {
              console.log('Analytics logging failed:', e);
            }

            // Clear cached transactions to force refresh
            if (user) {
              await OfflineStorageService.clearCache('cache_transactions');
              await OfflineStorageService.clearCache('cache_balance');
            }

            router.push('/(tabs)');
          },
        },
      ]
    );
  };

  const categories = TRANSACTION_CATEGORIES[type];

  return (
    loading ? (
      <FullPageLoader type="spinner" />
    ) : (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>
            {transactionId ? 'Edit Transaction' : 'Add Transaction'}
          </Text>
          {transactionId && (
            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
              <Trash2 size={24} color={colors.error} />
            </TouchableOpacity>
          )}
          {!transactionId && <View style={{ width: 24 }} />}
        </View>

      <ScrollView style={styles.content}>
        {error ? (
          <View style={[styles.errorContainer, { backgroundColor: colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: colors.error }]}>
              {error}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.label, { color: colors.text }]}>Type</Text>
        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'income'
                ? { backgroundColor: colors.income }
                : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
            ]}
            onPress={() => {
              setType('income');
              setCategory('');
            }}
          >
            <Text
              style={[
                styles.typeButtonText,
                { color: type === 'income' ? '#FFFFFF' : colors.text },
              ]}
            >
              Income
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'expense'
                ? { backgroundColor: colors.expense }
                : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
            ]}
            onPress={() => {
              setType('expense');
              setCategory('');
            }}
          >
            <Text
              style={[
                styles.typeButtonText,
                { color: type === 'expense' ? '#FFFFFF' : colors.text },
              ]}
            >
              Expense
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Category</Text>
        <View style={styles.categoryContainer}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                category === cat
                  ? { backgroundColor: colors.primary }
                  : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  { color: category === cat ? '#FFFFFF' : colors.text },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          placeholder="0.00"
          placeholderTextColor={colors.textSecondary}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
        />

        <Text style={[styles.label, { color: colors.text }]}>Note</Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          placeholder="Add a note (optional)"
          placeholderTextColor={colors.textSecondary}
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={3}
        />

        <Text style={[styles.label, { color: colors.text }]}>Date</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
          value={date}
          onChangeText={setDate}
        />

        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: colors.primary }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>
              {transactionId ? 'Update' : 'Add'} Transaction
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  deleteButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
  },
  errorContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 32,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
