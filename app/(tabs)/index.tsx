import { Avatar } from "@/components/Avatar";
import { FullPageLoader } from "@/components/LoadingAnimation";
import { NotificationPopup } from "@/components/NotificationPopup";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useOffline } from "@/contexts/OfflineContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from "@/lib/supabase";
import { OfflineStorageService } from "@/services/offlineStorage";
import { NewsArticle, Transaction } from "@/types/database";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import { useNotifications } from "@/hooks/useNotifications";
import {
  BellRing,
  Globe,
  LineChart,
  Plus,
  Receipt,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon
} from 'lucide-react-native';

type QuickLink = {
  id: string;
  title: string;
  description: string;
  route: string;
  icon: LucideIcon;
  accent: 'primary' | 'secondary' | 'accent';
  gradient?: [string, string];
  badge?: string | null;
};

export default function HomeScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { formatCurrency } = useCurrency();
  const { user, profile } = useAuth();
  const router = useRouter();
  const { isOnline, pendingActions, syncPendingActions } = useOffline();
  const { getActiveNotifications, markAsRead } = useNotifications();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [balance, setBalance] = useState({ income: 0, expense: 0, total: 0 });
  const [loading, setLoading] = useState(false);
  const [activeNotifications, setActiveNotifications] = useState<any[]>([]);
  const [shownNotifications, setShownNotifications] = useState<Set<string>>(new Set());
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const quickLinks: QuickLink[] = [
    {
      id: "analytics",
      title: "Analytics",
      description: "Visual insights",
      route: "/(tabs)/analytics",
      icon: LineChart,
      accent: "accent",
      gradient: ["#667eea", "#764ba2"],
      badge: "NEW",
    },
    {
      id: "budget",
      title: "Budgets",
      description: "Smart control",
      route: "/(tabs)/budget",
      icon: Target,
      accent: "secondary",
      gradient: ["#f093fb", "#f5576c"],
      badge: null,
    },
    {
      id: "savings",
      title: "Savings",
      description: "Grow wealth",
      route: "/(tabs)/savings",
      icon: Wallet,
      accent: "primary",
      gradient: ["#4facfe", "#00f2fe"],
      badge: "HOT",
    },
    {
      id: "news",
      title: "Market News",
      description: "Live updates",
      route: "/financial-news",
      icon: Globe,
      accent: "secondary",
      gradient: ["#43e97b", "#38f9d7"],
      badge: null,
    },
    {
      id: "notifications",
      title: "Smart Alerts",
      description: "Never miss",
      route: "/notification-settings",
      icon: BellRing,
      accent: "accent",
      gradient: ["#fa709a", "#fee140"],
      badge: "3",
    },
    {
      id: "recent-transactions",
      title: "Transactions",
      description: "Track all",
      route: "/transactions",
      icon: Receipt,
      accent: "accent",
      gradient: ["#30cfd0", "#330867"],
      badge: null,
    },
  ];

  const loadLastSync = useCallback(async () => {
    const timestamp = await OfflineStorageService.getLastSync();
    if (timestamp) {
      setLastSync(new Date(timestamp).toISOString());
    } else {
      setLastSync(null);
    }
  }, []);

  const loadActiveNotifications = useCallback(async () => {
    if (!user) return;
    const notifications = await getActiveNotifications();
    const unshownNotifications = notifications.filter(
      (n: any) => !shownNotifications.has(n.id) && !n.is_read
    );
    setActiveNotifications(unshownNotifications);
  }, [getActiveNotifications, shownNotifications, user]);

  const calculateBalance = useCallback(async () => {
    if (!user || !isOnline) return;

      const { data, error } = await supabase
        .from("transactions")
        .select("type, amount")
        .eq("user_id", user.id);

      if (error) {
        console.error("Error calculating balance:", error);
        return;
      }

      const income =
        data
          ?.filter((t) => t.type === "income")
          .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      const expense =
        data
          ?.filter((t) => t.type === "expense")
          .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      const balanceData = {
        income,
        expense,
        total: income - expense,
      };
      
      setBalance(balanceData);
    await OfflineStorageService.cacheBalance(balanceData, user.id);
  }, [user, isOnline]);

  const loadTransactions = useCallback(async () => {
    if (!user) return;

    const cachedTransactions = await OfflineStorageService.getCachedTransactions(user.id);
    const cachedBalance = await OfflineStorageService.getCachedBalance(user.id);

    if (cachedTransactions && cachedBalance) {
      setTransactions(cachedTransactions.slice(0, 5));
      setBalance(cachedBalance);
    }

    if (isOnline) {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(5);

      if (error) {
        console.error("Error loading transactions:", error);
        return;
      }

      setTransactions(data || []);
      if (data) {
        await OfflineStorageService.cacheTransactions(data, user.id);
      }

      await calculateBalance();
    }
  }, [user, isOnline, calculateBalance]);

  const loadNews = useCallback(async () => {
    if (!user) return;

    const cachedNews = await OfflineStorageService.getCachedNews(user.id);
    if (cachedNews) {
      setNews(cachedNews);
    }

    if (isOnline) {
      const { data, error } = await supabase
        .from("news")
        .select("*")
        .order("published_at", { ascending: false })
        .limit(3);

      if (error) {
        console.error("Error loading news:", error);
        return;
      }

      setNews(data || []);
      if (data) {
        await OfflineStorageService.cacheNews(data, user.id);
      }
    }
  }, [user, isOnline]);

  const loadData = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    await Promise.all([loadTransactions(), loadNews(), loadActiveNotifications()]);
    setLoading(false);
  }, [user, loadTransactions, loadNews, loadActiveNotifications]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadLastSync();
  }, [loadLastSync]);

  // Auto-refresh every second (only when online)
  useEffect(() => {
    if (!user || !isOnline) return;

    const interval = setInterval(() => {
      loadTransactions();
    }, 1000);

    return () => clearInterval(interval);
  }, [user, isOnline, loadTransactions]);

  const handleManualSync = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      await syncPendingActions();
      await loadData();
      await OfflineStorageService.updateLastSync();
      setLastSync(new Date().toISOString());
    } catch (error) {
      console.error("Manual sync failed:", error);
    } finally {
      setSyncing(false);
    }
  };

  const handleCloseNotification = (notificationId: string) => {
    setShownNotifications((prev) => new Set(prev).add(notificationId));
    setActiveNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  };

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsRead(notificationId);
  };

  const onRefresh = useCallback(() => {
    loadData();
  }, [loadData]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    loading ? (
      <FullPageLoader type="dots" />
    ) : (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
       
        <StatusBar
          barStyle={theme === "dark" ? "light-content" : "dark-content"}
          backgroundColor={colors.background}
        />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]} // For Android
              progressBackgroundColor={colors.card} // For Android
            />
          }
        >
        <View style={styles.header}>
          <View style={styles.userInfoSection}>
            <TouchableOpacity
              style={styles.profileImageContainer}
              onPress={() => router.push("/profile")}
              activeOpacity={0.8}
            >
              <Avatar uri={profile?.avatar_url} size={60} />
            </TouchableOpacity>
            <View style={styles.userTextSection}>
              <Text style={[styles.greeting, { color: colors.textSecondary }]}>
                {t('home.welcome')},
              </Text>
              <Text style={[styles.username, { color: colors.text }]}>
                {profile?.username || user?.email?.split("@")[0] || "User"}
              </Text>
            </View>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={[styles.refreshButton, { backgroundColor: colors.surface }]}
              onPress={() => loadData()}
            >
              <RefreshCw size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/transaction-form")}
            >
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
 
<View style={[styles.balanceCard, { backgroundColor: balance.total < 0 ? colors.error : colors.primary }]}>
          <LinearGradient
            colors={balance.total < 0 ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'] : ['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
            style={styles.balanceCardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          <View style={styles.balanceHeader}>
            <View style={styles.balanceLabelContainer}>
              <Text style={styles.balanceLabel}>
                {balance.total < 0 ? t('home.totalDeficit') : t('home.totalBalance')}
              </Text>
              <View style={styles.balanceIndicator} />
            </View>
            <View style={styles.walletIcon}>
              <Wallet size={22} color="#FFFFFF" />
            </View>
          </View>
          <Text style={[styles.balanceAmount, balance.total < 0 && { color: '#FFFFFF' }]}>
            {formatCurrency(balance.total)}
          </Text>
          <View style={styles.balanceDivider} />
          <View style={styles.balanceRow}>
            <View
              style={[
                styles.balanceItem,
                { borderRightColor: "rgba(255,255,255,0.15)" },
              ]}
            >
              <View style={styles.incomeIconContainer}>
                <TrendingUp size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.balanceItemLabel}>{t('home.income')}</Text>
                <Text style={styles.incomeAmount}>
                  {formatCurrency(balance.income)}
                </Text>
              </View>
            </View>
            <View style={styles.balanceItem}>
              <View style={styles.expenseIconContainer}>
                <TrendingDown size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.balanceItemLabel}>{t('home.expense')}</Text>
                <Text style={styles.expenseAmount} >
                  {formatCurrency(balance.expense)}
                </Text>
              </View>
            </View>
          </View>
        </View>
        {/* Enhanced Quick Links Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Quick Access
            </Text>
            <TouchableOpacity onPress={() => router.push("/all-access")}>
              <Text  style={[styles.seeAll, { color: colors.primary }, {flex: 1,}]}>
                View All 
              </Text> 
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickLinksScroll}
            contentContainerStyle={styles.quickLinksContainer}
          >
            {quickLinks.map((link) => {
              const accentColor =
                link.accent === 'secondary'
                  ? colors.secondary
                  : link.accent === 'accent'
                  ? colors.accent
                  : colors.primary;
              
              return (
                <TouchableOpacity
                  key={link.id}
                  style={styles.quickCardWrapper}
                  onPress={() => router.push(link.route as never)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.quickCardContent, { backgroundColor: theme === 'dark' ? accentColor + '15' : colors.surface }]}>
                    <View style={[styles.quickIcon, { backgroundColor: theme === 'dark' ? accentColor + '25' : accentColor + '10' }]}>
                      <link.icon size={22} color={accentColor} />
                      {link.badge && (
                        <View style={[styles.quickBadge, { backgroundColor: colors.error }]}>
                          <Text style={styles.quickBadgeText}>{link.badge}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>{link.title}</Text>
                    <Text style={[styles.quickDescription, { color: colors.textSecondary }]}>
                      {link.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>


        

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('home.recentTransactions')}
            </Text>
            <TouchableOpacity onPress={() => router.push("/transactions")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>
                {t('home.viewAll')}
              </Text>
            </TouchableOpacity>
          </View>

          {transactions.length === 0 ? (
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
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('transactions.noTransactions')}
              </Text>
              <TouchableOpacity
                style={[
                  styles.emptyButton,
                  { backgroundColor: colors.primary },
                ]}
                onPress={() => router.push("/transaction-form")}
              >
                <Text style={styles.emptyButtonText}>{t('transaction.add')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            transactions.map((transaction) => (
              <TouchableOpacity
                key={transaction.id}
                style={[
                  styles.transactionCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() =>
                  router.push(`/transaction-form?id=${transaction.id}`)
                }
              >
                <View style={styles.transactionLeft}>
                  <View
                    style={[
                      styles.transactionIcon,
                      {
                        backgroundColor:
                          transaction.type === "income"
                            ? colors.income + "1A" // Slightly more opaque for clarity
                            : colors.expense + "1A",
                      },
                    ]}
                  >
                    {transaction.type === "income" ? (
                      <TrendingUp size={20} color={colors.income} />
                    ) : (
                      <TrendingDown size={20} color={colors.expense} />
                    )}
                  </View>
                  <View>
                    <Text
                      style={[
                        styles.transactionCategory,
                        { color: colors.text },
                      ]}
                    >
                      {transaction.category}
                    </Text>
                    <Text
                      style={[
                        styles.transactionNote,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {transaction.note || `On ${formatDate(transaction.date)}`}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color:
                        transaction.type === "income"
                          ? colors.income
                          : colors.expense,
                    },
                  ]}
                >
                  {transaction.type === "income" ? "+" : "-"}
                  {formatCurrency(Number(transaction.amount))}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        
      </ScrollView>

      {/* Notification Popup */}
      <NotificationPopup
        notifications={activeNotifications}
        onClose={handleCloseNotification}
        onMarkAsRead={handleMarkAsRead}
      />
    </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60, // Adjust for status bar and overall top spacing
    paddingBottom: 20,
  },
  userInfoSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  profileImageContainer: {
    marginRight: 16,
    elevation: 4,
  },
  userTextSection: {
    flex: 1,
  },
  greeting: {
    fontSize: 15, // Slightly larger
    fontWeight: "500",
  },
  username: {
    fontSize: 28, // Larger and bolder
    fontWeight: "800",
    marginTop: 4,
  },
  headerButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  addButton: {
    width: 52, // Slightly larger button
    height: 52,
    borderRadius: 26, // Perfect circle
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  balanceCard: {
    marginHorizontal: 20,
    marginBottom: 30,
    padding: 32,
    borderRadius: 24,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  balanceCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  balanceLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    opacity: 0.85,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  balanceIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAmount: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "800",
    marginTop: 8,
    marginBottom: 20,
    letterSpacing: -2,
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  balanceDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginHorizontal: -12,
    marginBottom: 20,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  balanceItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingRight: 16,
  },
  incomeIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(76, 217, 100, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  expenseIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 107, 107, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  balanceItemLabel: {
    color: "#FFFFFF",
    fontSize: 13,
    opacity: 0.75,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  incomeAmount: {
    color: "#00ff2aff",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 3,
  },
  expenseAmount: {
    color: "#ff0000ff",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 3,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20, // Consistent spacing between sections
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18, // More space
  },
  sectionTitle: {
    fontSize: 22, // Larger title
    fontWeight: "800", // Bolder
  },
  seeAll: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  quickCard: {
    width: "48%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.03)',
  },
  quickTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  quickDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  emptyState: {
    padding: 30, // More padding
    borderRadius: 16, // More rounded
    alignItems: "center",
    justifyContent: "center",
    minHeight: 150, // Ensure it has a good height
    elevation: 2,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 20, // More space
    textAlign: "center",
    lineHeight: 24,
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
  transactionCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18, // More padding
    borderRadius: 16, // More rounded
    marginBottom: 10, // Closer together
    borderWidth: 1, // Subtle border
    elevation: 2,
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16, // More space
    flex: 1,
  },
  transactionIcon: {
    width: 48, // Larger icon container
    height: 48,
    borderRadius: 24, // Perfect circle
    justifyContent: "center",
    alignItems: "center",
  },
  transactionCategory: {
    fontSize: 17, // Slightly larger
    fontWeight: "700",
  },
  transactionNote: {
    fontSize: 13, // Slightly smaller for secondary info
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 18, // Larger amount
    fontWeight: "800", // Bolder amount
  },
  newsCard: {
    flexDirection: "row",
    padding: 16, // More padding
    borderRadius: 16, // More rounded
    marginBottom: 10, // Closer together
    alignItems: "center",
    gap: 16, // More space
    borderWidth: 1, // Subtle border
    elevation: 2,
  },
  newsImage: {
    width: 70, // Larger image
    height: 70,
    borderRadius: 12, // More rounded
  },
  newsContent: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 15, // Slightly larger
    fontWeight: "700",
    marginBottom: 6,
    lineHeight: 22, // Improve readability
  },
  newsDescription: {
    fontSize: 13, // Slightly larger
    lineHeight: 18,
  },
  // Enhanced Quick Links Styles
  quickLinksScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  quickLinksContainer: {
    paddingRight: 20,
  },
  quickCardWrapper: {
    width: 140,
    height: 160,
    marginRight: 12,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  quickCardContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  quickBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  quickBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
