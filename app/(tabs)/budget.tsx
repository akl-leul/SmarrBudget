import { FullPageLoader } from "@/components/LoadingAnimation";
import {
  BarChart,
  CalendarDays,
  Edit,
  Plus, // Added Trash icon for delete
  Search, // Added Edit icon
  Trash2,
  X
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import { useCurrency } from "../../contexts/CurrencyContext";
import { useOffline } from "../../contexts/OfflineContext";
import { useTheme } from "../../contexts/ThemeContext";
import { supabase } from "../../lib/supabase";
import { OfflineStorageService } from "../../services/offlineStorage";
import { Budget, TRANSACTION_CATEGORIES } from "../../types/database";
import { notificationManager } from "../../utils/notificationManager";

export default function BudgetScreen() {
  const { colors } = useTheme();
  const { formatCurrency } = useCurrency();
  const { user } = useAuth();
  const { isOnline } = useOffline();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [spending, setSpending] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editBudgetId, setEditBudgetId] = useState<string | null>(null); // State to hold budget ID being edited
  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    period: "monthly" as "weekly" | "monthly",
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);
    await Promise.all([loadBudgets(), loadSpending()]);
    setLoading(false);
  };

  const loadBudgets = async () => {
    if (!user) return;

    // Try loading from cache first
    const cachedBudgets = await OfflineStorageService.getCachedBudgets(user.id);
    if (cachedBudgets) {
      setBudgets(cachedBudgets);
      setIsFromCache(true);
    }

    // Fetch fresh data if online
    if (isOnline) {
      const { data, error } = await supabase
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error loading budgets:", error);
        return;
      }

      setBudgets(data || []);
      setIsFromCache(false);
      
      // Cache the fresh budgets
      if (data) {
        await OfflineStorageService.cacheBudgets(data, user.id);
      }
    }
  };

  const loadSpending = async () => {
    if (!user) return;

    // For simplicity, we'll calculate spending for the current month.
    // In a real app, you might want to adjust this based on the budget's period (weekly/monthly)
    // and the specific dates of each budget.
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split("T")[0];

    const { data, error } = await supabase
      .from("transactions")
      .select("category, amount")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .gte("date", startOfMonth)
      .lte("date", endOfMonth);


    if (error) {
      console.error("Error loading spending:", error);
      return;
    }

    const spendingByCategory = (data || []).reduce(
      (acc, transaction) => {
        const category = transaction.category;
        acc[category] = (acc[category] || 0) + Number(transaction.amount);
        return acc;
      },
      {} as Record<string, number>,
    );

    setSpending(spendingByCategory);
  };

  const calculateBudgetDates = (period: 'weekly' | 'monthly') => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (period === "monthly") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of current month
    } else { // weekly
      const currentDayOfWeek = now.getDay(); // 0 for Sunday, 1 for Monday, etc.
      // Adjust to get the Monday of the current week (or previous Monday if it's Sunday)
      const diffToMonday = now.getDate() - currentDayOfWeek + (currentDayOfWeek === 0 ? -6 : 1);
      startDate = new Date(now.setDate(diffToMonday));
      startDate.setHours(0,0,0,0); // Set to start of the day
      endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000); // 6 days after Monday (end of Sunday)
      endDate.setHours(23,59,59,999); // Set to end of the day
    }
    return { startDate, endDate };
  };

  const handleSaveBudget = async () => {
    if (!formData.category || !formData.amount) {
      setFormError("Please select a category and enter an amount.");
      return;
    }

    const amountNum = parseFloat(formData.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setFormError("Please enter a valid amount (greater than 0).");
      return;
    }

    // Check for existing budgets (only if creating a new one)
    if (!editBudgetId) {
      const existingBudget = budgets.find(
        (b) => b.category === formData.category && b.period === formData.period,
      );
      if (existingBudget) {
        setFormError(
          `A ${formData.period} budget for '${formData.category}' already exists.`,
        );
        return;
      }
    }

    setSubmitting(true);
    setFormError("");

    try {
      const { startDate, endDate } = calculateBudgetDates(formData.period);
      const budgetData = {
        user_id: user!.id,
        category: formData.category,
        amount: amountNum,
        period: formData.period,
        start_date: startDate.toISOString().split("T")[0],
        end_date: endDate.toISOString().split("T")[0],
      };

      if (editBudgetId) {
        // Update existing budget
        const { error } = await supabase
          .from("budgets")
          .update(budgetData)
          .eq("id", editBudgetId);

        if (error) throw error;

        await supabase.from('analytics_logs').insert({
          user_id: user!.id,
          action_type: 'budget_updated',
          action_details: { id: editBudgetId, ...budgetData },
        });

      } else {
        // Create new budget
        const { error } = await supabase.from("budgets").insert(budgetData);

        if (error) throw error;

        await supabase.from('analytics_logs').insert({
          user_id: user!.id,
          action_type: 'budget_created',
          action_details: budgetData,
        });

        // Show notification for new budget
        try {
          await notificationManager.showBudgetNotification(
            budgetData.category,
            amountNum,
            budgetData.period
          );
        } catch (e) {
          console.log('Notification failed:', e);
        }
      }


      await loadBudgets(); // Reload to include new/updated budget
      setModalVisible(false);
      setFormData({ category: "", amount: "", period: "monthly" });
      setEditBudgetId(null); // Clear edit ID
    } catch (err) {
      console.error("Error saving budget:", err);
      setFormError("Failed to save budget. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBudget = async (id: string) => {
    Alert.alert(
      "Delete Budget",
      "Are you sure you want to delete this budget? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setSubmitting(true); // Disable buttons during deletion
            try {
              const { error } = await supabase
                .from("budgets")
                .delete()
                .eq("id", id);

              if (error) throw error;

              await supabase.from('analytics_logs').insert({
                user_id: user!.id,
                action_type: 'budget_deleted',
                action_details: { id },
              });

              await loadBudgets(); // Reload budgets
              setModalVisible(false); // Close modal if open
              setEditBudgetId(null);
            } catch (err) {
              console.error("Error deleting budget:", err);
              Alert.alert("Error", "Failed to delete budget. Please try again.");
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const openEditModal = (budget: Budget) => {
    setEditBudgetId(budget.id);
    setFormData({
      category: budget.category,
      amount: String(budget.amount),
      period: budget.period,
    });
    setFormError(""); // Clear any previous errors
    setModalVisible(true);
  };

  const calculateProgress = (budget: Budget) => {
    const spent = spending[budget.category] || 0;
    const percentage = (spent / Number(budget.amount)) * 100;
    return { spent, percentage: Math.min(percentage, 100) };
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return colors.error;
    if (percentage >= 80) return colors.warning;
    return colors.success;
  };

  // Filter budgets based on search query
  const filteredBudgets = budgets.filter(budget => {
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    const category = budget.category.toLowerCase();
    const amount = budget.amount.toString();
    const period = budget.period.toLowerCase();
    
    return (
      category.includes(query) ||
      amount.includes(query) ||
      period.includes(query)
    );
  });

  return (
    loading ? (
      <FullPageLoader type="dots" />
    ) : (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        <StatusBar backgroundColor={colors.background} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Budget</Text>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              setFormError(""); // Clear previous errors
              setFormData({ category: "", amount: "", period: "monthly" }); // Reset form
              setEditBudgetId(null); // Ensure we are creating a new one
              setModalVisible(true);
            }}
          >
            <Plus size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
        <View style={[styles.searchInputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search budgets..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadData}
            tintColor={colors.primary}
            colors={[colors.primary]} // For Android
            progressBackgroundColor={colors.card} // For Android
          />
        }
      >
        {filteredBudgets.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <BarChart size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              {searchQuery.trim() ? 'No Budgets Found' : 'No Budgets Set Up Yet'}
            </Text>
            <Text
              style={[styles.emptySubtext, { color: colors.textSecondary }]}
            >
              {searchQuery.trim() 
                ? 'Try a different search term or clear the search.' 
                : 'Take control of your spending by creating your first budget.'}
            </Text>
            {!searchQuery.trim() && (
              <TouchableOpacity
                style={[styles.emptyButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setFormError(""); // Clear previous errors
                  setFormData({ category: "", amount: "", period: "monthly" }); // Reset form
                  setEditBudgetId(null);
                  setModalVisible(true);
                }}
              >
                <Text style={styles.emptyButtonText}>Create New Budget</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredBudgets.map((budget) => {
            const { spent, percentage } = calculateProgress(budget);
            const progressColor = getProgressColor(percentage);

            return (
              <View
                key={budget.id}
                style={[
                  styles.budgetCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.budgetHeader}>
                  <View style={styles.budgetHeaderLeft}>
                    <Text
                      style={[styles.budgetCategory, { color: colors.text }]}
                    >
                      {budget.category}
                    </Text>
                    <View
                      style={[
                        styles.periodBadge,
                        { backgroundColor: colors.surface },
                      ]}
                    >
                      <CalendarDays size={14} color={colors.textSecondary} />
                      <Text
                        style={[
                          styles.periodBadgeText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {budget.period}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.budgetActions}>
                    <TouchableOpacity onPress={() => openEditModal(budget)} disabled={submitting}>
                      <Edit size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteBudget(budget.id)} disabled={submitting}>
                      <Trash2 size={20} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.budgetAmounts}>
                  <Text style={[styles.budgetSpent, { color: progressColor }]}>
                    {formatCurrency(spent)}
                  </Text>
                  <Text
                    style={[
                      styles.budgetTotal,
                      { color: colors.textSecondary },
                    ]}
                  >
                    of {formatCurrency(Number(budget.amount))}
                  </Text>
                </View>

                <View
                  style={[
                    styles.progressBarBackground,
                    { backgroundColor: colors.border }, // Use border color for background
                  ]}
                >
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${percentage}%`,
                        backgroundColor: progressColor,
                      },
                    ]}
                  />
                </View>

                <View style={styles.budgetFooter}>
                  <Text
                    style={[styles.percentageText, { color: progressColor }]}
                  >
                    {percentage.toFixed(0)}% used
                  </Text>
                  <Text
                    style={[
                      styles.remainingText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {formatCurrency(Math.max(0, Number(budget.amount) - spent))}{" "}
                    remaining
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editBudgetId ? "Edit Budget" : "Create New Budget"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} disabled={submitting}>
                <X size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {formError ? (
              <View
                style={[
                  styles.errorContainer,
                  {
                    backgroundColor: colors.error + "1A",
                    borderColor: colors.error + "33",
                  },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.error }]}>
                  {formError}
                </Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.text }]}>Period</Text>
            <View style={styles.periodContainer}>
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  formData.period === "weekly"
                    ? { backgroundColor: colors.primary }
                    : {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                ]}
                onPress={() => setFormData({ ...formData, period: "weekly" })}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    {
                      color:
                        formData.period === "weekly" ? "#FFFFFF" : colors.text,
                    },
                  ]}
                >
                  Weekly
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  formData.period === "monthly"
                    ? { backgroundColor: colors.primary }
                    : {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                ]}
                onPress={() => setFormData({ ...formData, period: "monthly" })}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    {
                      color:
                        formData.period === "monthly" ? "#FFFFFF" : colors.text,
                    },
                  ]}
                >
                  Monthly
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryChipsScroll}
            >
              <View style={styles.categoryContainer}>
                {TRANSACTION_CATEGORIES.expense.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      formData.category === cat
                        ? { backgroundColor: colors.primary }
                        : {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: 1,
                          },
                    ]}
                    onPress={() => setFormData({ ...formData, category: cat })}
                    disabled={submitting}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        {
                          color:
                            formData.category === cat ? "#FFFFFF" : colors.text,
                        },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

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
              placeholder="e.g., 500.00"
              placeholderTextColor={colors.textSecondary}
              value={formData.amount}
              onChangeText={(text) =>
                setFormData({
                  ...formData,
                  amount: text.replace(/[^0-9.]/g, ""),
                })
              }
              keyboardType="decimal-pad"
              editable={!submitting}
            />

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: colors.primary }]}
              onPress={handleSaveBudget}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {editBudgetId ? "Save Changes" : "Create Budget"}
                </Text>
              )}
            </TouchableOpacity>

            {editBudgetId && (
              <TouchableOpacity
                style={[styles.deleteButton, { borderColor: colors.error, backgroundColor: colors.error + '10' }]}
                onPress={() => handleDeleteBudget(editBudgetId)}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <Text style={[styles.deleteButtonText, { color: colors.error }]}>
                    Delete Budget
                  </Text>
                )}
              </TouchableOpacity>
            )}

          </View>
        </View>
      </Modal>
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 60 : 60, // Adjust for status bar and overall top spacing
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "800", // Bolder title
  },
  addButton: {
    width: 52, // Slightly larger button
    height: 52,
    borderRadius: 26, // Perfect circle
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20, // Consistent horizontal padding
    paddingBottom: 20, // Add bottom padding for scroll content
  },
  emptyState: {
    padding: 30, // More padding
    borderRadius: 16, // More rounded
    alignItems: "center",
    justifyContent: "center",
    minHeight: 250, // Ensure it has a good height
    marginTop: 20,
    elevation: 2,
  },
  emptyText: {
    fontSize: 20, // Larger text
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 15, // Slightly larger
    marginTop: 8,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20, // Space before button
  },
  emptyButton: {
    paddingVertical: 14, // More padding
    paddingHorizontal: 28, // More padding
    borderRadius: 12, // More rounded
    elevation: 3,
  },
  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 16, // Larger text
    fontWeight: "700",
  },
  budgetCard: {
    padding: 24, // More padding
    borderRadius: 20, // More rounded
    marginBottom: 16,
    borderWidth: 1, // Subtle border
    elevation: 3,
  },
  budgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16, // More space
  },
  budgetHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  budgetCategory: {
    fontSize: 20, // Larger category title
    fontWeight: "800",
  },
  periodBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 20,
    gap: 4,
  },
  periodBadgeText: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  budgetActions: {
    flexDirection: 'row',
    gap: 15, // Space between edit and delete icons
  },
  budgetAmounts: {
    flexDirection: "row",
    alignItems: "flex-end", // Align baseline for amounts
    gap: 8,
    marginBottom: 16, // More space
  },
  budgetSpent: {
    fontSize: 32, // Larger spent amount
    fontWeight: "900", // Extra bold
  },
  budgetTotal: {
    fontSize: 18, // Slightly larger
    fontWeight: "600",
  },
  progressBarBackground: {
    height: 10, // Thicker progress bar
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 5,
  },
  budgetFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  percentageText: {
    fontSize: 15, // Slightly larger
    fontWeight: "700",
  },
  remainingText: {
    fontSize: 15, // Slightly larger
    fontWeight: "500",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)", // Darker overlay
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 30, // More rounded
    borderTopRightRadius: 30,
    padding: 28, // More padding
    maxHeight: "85%", // Slightly smaller
    paddingBottom: Platform.OS === "ios" ? 40 : 28, // Adjust for iPhone notch
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28, // More space
  },
  modalTitle: {
    fontSize: 26, // Larger title
    fontWeight: "800",
  },
  errorContainer: {
    padding: 12,
    borderRadius: 10, // More rounded
    marginBottom: 20,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
  label: {
    fontSize: 17, // Larger label
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 20, // More space above labels
  },
  periodContainer: {
    flexDirection: "row",
    gap: 15, // More space between buttons
  },
  periodButton: {
    flex: 1,
    paddingVertical: 14, // More padding
    borderRadius: 12, // More rounded
    alignItems: "center",
    elevation: 2,
  },
  periodButtonText: {
    fontSize: 15, // Larger text
    fontWeight: "700",
  },
  categoryChipsScroll: {
    marginHorizontal: -2, // Allows chips to align to edge
    paddingVertical: 5, // Small padding to make scrollview tappable
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "nowrap", // Ensure horizontal scrolling
    gap: 10, // Space between chips
    paddingRight: 20, // Ensure last chip isn't cut off
  },
  categoryChip: {
    paddingVertical: 10, // More padding
    paddingHorizontal: 18, // More padding
    borderRadius: 25, // More rounded
    elevation: 2,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 14, // More rounded
    paddingVertical: 16, // More padding
    paddingHorizontal: 18,
    fontSize: 18, // Larger font
    fontWeight: "600",
    elevation: 2,
  },
  submitButton: {
    paddingVertical: 18, // More padding
    borderRadius: 14, // More rounded
    alignItems: "center",
    marginTop: 30, // More space
    elevation: 8,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 18, // Larger text
    fontWeight: "700",
  },
  deleteButton: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 15, // Space between save and delete
    borderWidth: 1,
    elevation: 3,
  },
  deleteButtonText: {
    fontSize: 18,
    fontWeight: '700',
  },
});