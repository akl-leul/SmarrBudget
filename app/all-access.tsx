import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useRouter } from "expo-router";
import {
    AlertCircle,
    ArrowLeft,
    BarChart3,
    BellRing,
    ChevronRight,
    Clock,
    Database,
    FileText,
    Globe,
    HelpCircle,
    Info,
    LineChart,
    PieChart,
    PiggyBank,
    Plus,
    Receipt,
    Search,
    Settings,
    Shield,
    Sparkles,
    Target,
    TrendingDown,
    TrendingUp,
    User,
    Wallet,
    Zap,
    type LucideIcon as LucideIconType
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

type QuickLink = {
  id: string;
  title: string;
  description: string;
  route: string;
  icon: LucideIconType;
  accent: 'primary' | 'secondary' | 'accent';
  badge?: string | null;
  category: string;
};

const allQuickLinks: QuickLink[] = [
  // Main Features
  {
    id: "analytics",
    title: "Analytics",
    description: "Visual insights and trends",
    route: "/(tabs)/analytics",
    icon: LineChart,
    accent: "accent",
    badge: "NEW",
    category: "Main Features"
  },
  {
    id: "budget",
    title: "Budgets",
    description: "Smart budget control",
    route: "/(tabs)/budget",
    icon: Target,
    accent: "secondary",
    category: "Main Features"
  },
  {
    id: "savings",
    title: "Savings",
    description: "Grow your wealth",
    route: "/(tabs)/savings",
    icon: Wallet,
    accent: "primary",
    badge: "HOT",
    category: "Main Features"
  },
  {
    id: "transactions",
    title: "Transactions",
    description: "Track all transactions",
    route: "/transactions",
    icon: Receipt,
    accent: "accent",
    category: "Main Features"
  },
  {
    id: "financial-news",
    title: "Financial News",
    description: "Market updates and insights",
    route: "/financial-news",
    icon: Globe,
    accent: "secondary",
    category: "Main Features"
  },
  {
    id: "notifications",
    title: "Smart Alerts",
    description: "Never miss important updates",
    route: "/notification-settings",
    icon: BellRing,
    accent: "accent",
    badge: "3",
    category: "Main Features"
  },
  
  // Analytics Sub-pages
  {
    id: "income-analytics",
    title: "Income Analytics",
    description: "Detailed income breakdown",
    route: "/analysis/income",
    icon: TrendingUp,
    accent: "primary",
    category: "Analytics"
  },
  {
    id: "expense-analytics",
    title: "Expense Analytics",
    description: "Spending patterns and trends",
    route: "/analysis/expense",
    icon: TrendingDown,
    accent: "secondary",
    category: "Analytics"
  },
  {
    id: "category-analytics",
    title: "Category Analytics",
    description: "Spending by category",
    route: "/analysis/category",
    icon: PieChart,
    accent: "accent",
    category: "Analytics"
  },
  {
    id: "monthly-reports",
    title: "Monthly Reports",
    description: "Detailed monthly summaries",
    route: "/reports/monthly",
    icon: BarChart3,
    accent: "primary",
    category: "Analytics"
  },
  
  // Budget Features
  {
    id: "budget-overview",
    title: "Budget Overview",
    description: "See all budgets at once",
    route: "/budget",
    icon: Target,
    accent: "secondary",
    category: "Budget"
  },
  {
    id: "budget-categories",
    title: "Budget Categories",
    description: "Manage budget categories",
    route: "/budget/categories",
    icon: FileText,
    accent: "accent",
    category: "Budget"
  },
  {
    id: "budget-alerts",
    title: "Budget Alerts",
    description: "Set up budget notifications",
    route: "/budget/alerts",
    icon: AlertCircle,
    accent: "primary",
    category: "Budget"
  },
  
  // Savings Features
  {
    id: "savings-goals",
    title: "Savings Goals",
    description: "Track your savings goals",
    route: "/savings",
    icon: PiggyBank,
    accent: "primary",
    category: "Savings"
  },
  {
    id: "savings-progress",
    title: "Savings Progress",
    description: "Monitor savings progress",
    route: "/savings/progress",
    icon: TrendingUp,
    accent: "secondary",
    category: "Savings"
  },
  
  // Transaction Features
  {
    id: "add-transaction",
    title: "Add Transaction",
    description: "Record a new transaction",
    route: "/transaction-form",
    icon: Plus,
    accent: "primary",
    category: "Transactions"
  },
  {
    id: "transaction-history",
    title: "Transaction History",
    description: "View all past transactions",
    route: "/transactions",
    icon: Clock,
    accent: "accent",
    category: "Transactions"
  },
  {
    id: "transaction-categories",
    title: "Transaction Categories",
    description: "Manage transaction categories",
    route: "/transactions/categories",
    icon: FileText,
    accent: "secondary",
    category: "Transactions"
  },
  
  // Settings & Account
  {
    id: "profile",
    title: "Profile",
    description: "Manage your profile",
    route: "/profile",
    icon: User,
    accent: "accent",
    category: "Settings"
  },
  {
    id: "settings",
    title: "Settings",
    description: "App preferences and settings",
    route: "/settings",
    icon: Settings,
    accent: "secondary",
    category: "Settings"
  },
  {
    id: "security",
    title: "Security",
    description: "Privacy and security settings",
    route: "/security",
    icon: Shield,
    accent: "primary",
    category: "Settings"
  },
  
  // Help & Support
  {
    id: "help",
    title: "Help Center",
    description: "Get help and support",
    route: "/help",
    icon: HelpCircle,
    accent: "accent",
    category: "Help"
  },
  {
    id: "about",
    title: "About",
    description: "App information and version",
    route: "/about",
    icon: Info,
    accent: "secondary",
    category: "Help"
  },
  
  // Advanced Features
  {
    id: "data-export",
    title: "Export Data",
    description: "Export your financial data",
    route: "/export",
    icon: Database,
    accent: "accent",
    category: "Advanced"
  },
  {
    id: "quick-actions",
    title: "Quick Actions",
    description: "Quick access to common tasks",
    route: "/quick-actions",
    icon: Zap,
    accent: "primary",
    category: "Advanced"
  },
];

export default function AllAccessScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLinks = useMemo(() => {
    if (!searchQuery.trim()) return allQuickLinks;
    
    const query = searchQuery.toLowerCase();
    return allQuickLinks.filter(link => 
      link.title.toLowerCase().includes(query) ||
      link.description.toLowerCase().includes(query) ||
      link.category.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const groupedLinks = useMemo(() => {
    const groups: { [key: string]: QuickLink[] } = {};
    filteredLinks.forEach(link => {
      if (!groups[link.category]) {
        groups[link.category] = [];
      }
      groups[link.category].push(link);
    });
    return groups;
  }, [filteredLinks]);

  const getAccentColor = (accent: string) => {
    switch (accent) {
      case 'secondary':
        return colors.secondary;
      case 'accent':
        return colors.accent;
      default:
        return colors.primary;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Light mode background pattern */}
      {theme === 'light' && (
        <View style={styles.backgroundPattern} />
      )}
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
            All Access
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Quick access to all features
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
        <Search size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search features..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={[styles.clearButton, { color: colors.primary }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {Object.entries(groupedLinks).map(([category, links]) => (
          <View key={category} style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Sparkles size={16} color={colors.primary} />
              <Text style={[styles.categoryTitle, { color: colors.text }]}>
                {category}
              </Text>
            </View>
            <View style={styles.categoryGrid}>
              {links.map((link) => {
                const accentColor = getAccentColor(link.accent);
                return (
                  <TouchableOpacity
                    key={link.id}
                    style={[
                      styles.linkCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: theme === 'dark' ? accentColor + '33' : accentColor + '20',
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => router.push(link.route as never)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.linkContent}>
                      <View style={[styles.linkIcon, { backgroundColor: theme === 'dark' ? accentColor + '20' : accentColor + '15' }]}>
                        <link.icon size={20} color={accentColor} />
                        {link.badge && (
                          <View style={[styles.linkBadge, { backgroundColor: colors.error }]}>
                            <Text style={styles.linkBadgeText}>{link.badge}</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.linkText}>
                        <Text style={[styles.linkTitle, { color: colors.text }]}>
                          {link.title}
                        </Text>
                        <Text style={[styles.linkDescription, { color: colors.textSecondary }]}>
                          {link.description}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={colors.textSecondary} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
        
        {filteredLinks.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Search size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No features found for "{searchQuery}"
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Try searching with different keywords
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.01)',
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
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  clearButton: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  categorySection: {
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  categoryGrid: {
    gap: 12,
  },
  linkCard: {
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 8,
  },
  linkContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  linkIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  linkBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  linkBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  linkText: {
    flex: 1,
  },
  linkTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  linkDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginHorizontal: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
  },
});
