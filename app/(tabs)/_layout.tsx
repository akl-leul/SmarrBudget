import { WelcomeModal } from '@/components/WelcomeModal';
import { useTheme } from '@/contexts/ThemeContext';
import { useWelcomeMessage } from '@/hooks/useWelcomeMessage';
import { Tabs, useRouter } from 'expo-router';
import { HandCoins, Home, PieChart, Settings, TrendingUp } from 'lucide-react-native';
import { Platform, StyleSheet } from 'react-native';


export default function TabLayout() {
  const { colors } = useTheme();
  const router = useRouter();
  const { welcomeMessage, shouldShow, markAsSeen } = useWelcomeMessage();

  const handleNavigate = (link: string) => {
    router.push(link as any);
  };

  return (
    <>
      <WelcomeModal
        visible={shouldShow}
        welcomeMessage={welcomeMessage}
        onClose={markAsSeen}
        onNavigate={handleNavigate}
      />
      
      <Tabs
        screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 12, // Slightly larger font size for labels
          fontWeight: '600', // Bolder labels
          marginBottom: Platform.OS === 'ios' ? 0 : 4, // Adjust for Android bottom padding
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth, // Use hairline for a more minimalist border
          height: Platform.OS === 'ios' ? 90 : 65, // Adjust height for iOS notch and better spacing
          paddingBottom: Platform.OS === 'ios' ? 30 : 5, // Padding for iOS safe area
          paddingTop: 5, // Small top padding
          elevation: 10, // Android shadow
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ size, color }) => <Home size={22} color={color} />, // Slightly larger icon size
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: 'Budget',
          tabBarIcon: ({ size, color }) => (
            <TrendingUp size={22} color={color} /> // Slightly larger icon size
          ),
        }}
      />
      <Tabs.Screen
        name="savings"
        options={{
          title: 'Savings',
          tabBarIcon: ({ size, color }) => (
            <HandCoins  size={22} color={color} /> // Savings goals icon
          ),
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          tabBarIcon: ({ size, color }) => (
            <PieChart size={22} color={color} /> // Slightly larger icon size
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ size, color }) => (
            <Settings size={22} color={color} /> // Slightly larger icon size
          ),
        }}
      />
    </Tabs>
    </>
  );
} // Import StyleSheet for hairline

