import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import { useRouter } from "expo-router";
import {
    ArrowLeft,
    Download,
    Plus,
    Receipt,
    Settings,
    Shield,
    Target,
    TrendingUp,
    Wallet,
    type LucideIcon as LucideIconType
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface QuickAction {
  id: string;
  title: string;
  description: string;
  icon: LucideIconType;
  route: string;
  color: string;
}

const quickActions: QuickAction[] = [
  {
    id: "add-transaction",
    title: "Add Transaction",
    description: "Record a new transaction",
    icon: Plus,
    route: "/transaction-form",
    color: "#10B981"
  },
  {
    id: "view-transactions",
    title: "View Transactions",
    description: "See all transactions",
    icon: Receipt,
    route: "/transactions",
    color: "#3B82F6"
  },
  {
    id: "add-budget",
    title: "Create Budget",
    description: "Set up a new budget",
    icon: Target,
    route: "/budget",
    color: "#8B5CF6"
  },
  {
    id: "add-savings",
    title: "Add Savings Goal",
    description: "Track your savings",
    icon: Wallet,
    route: "/savings",
    color: "#F59E0B"
  },
  {
    id: "view-analytics",
    title: "View Analytics",
    description: "See financial insights",
    icon: TrendingUp,
    route: "/analytics",
    color: "#EF4444"
  },
  {
    id: "export-data",
    title: "Export Data",
    description: "Download your data",
    icon: Download,
    route: "/export",
    color: "#6366F1"
  },
  {
    id: "security",
    title: "Security",
    description: "Privacy & security",
    icon: Shield,
    route: "/security",
    color: "#059669"
  },
  {
    id: "settings",
    title: "Settings",
    description: "App preferences",
    icon: Settings,
    route: "/settings",
    color: "#6B7280"
  }
];

export default function QuickActionsScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleQuickAction = async (action: QuickAction) => {
    if (action.id === "add-transaction") {
      router.push(action.route as never);
      return;
    }

    if (action.id === "export-data") {
      await handleExportData();
      return;
    }

    if (action.id === "security") {
      router.push(action.route as never);
      return;
    }

    router.push(action.route as never);
  };

  const handleExportData = async () => {
    if (!user) {
      Alert.alert("Error", "You must be logged in to export data");
      return;
    }

    setLoading(true);
    try {
      // Fetch transactions
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Fetch budgets
      const { data: budgets } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id);

      // Fetch savings goals
      const { data: savings } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id);

      const exportData = {
        transactions: transactions || [],
        budgets: budgets || [],
        savings_goals: savings || [],
        export_date: new Date().toISOString(),
        user_id: user.id
      };

      // Convert to JSON string
      const jsonString = JSON.stringify(exportData, null, 2);
      
      // Create blob and download (in a real app, you'd use shareIntent or similar)
      Alert.alert(
        "Export Complete",
        `Exported ${transactions?.length || 0} transactions, ${budgets?.length || 0} budgets, and ${savings?.length || 0} savings goals.`,
        [{ text: "OK" }]
      );

      console.log("Export data:", jsonString);
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Export Failed", "Failed to export your data. Please try again.");
    } finally {
      setLoading(false);
    }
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
            Quick Actions
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Frequently used features
          </Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={[
                styles.actionCard,
                {
                  backgroundColor: colors.card,
                  borderColor: action.color + '33',
                  borderWidth: 1,
                },
              ]}
              onPress={() => handleQuickAction(action)}
              activeOpacity={0.85}
              disabled={loading}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                <action.icon size={24} color={action.color} />
              </View>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                {action.title}
              </Text>
              <Text style={[styles.actionDescription, { color: colors.textSecondary }]}>
                {action.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingBottom: 20,
  },
  actionCard: {
    width: '47%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  actionDescription: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});
