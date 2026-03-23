import { Link } from "expo-router";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { Home, ArrowLeft } from "lucide-react-native";
import { Typography } from "@/components/Typography";
import { Card } from "@/components/Card";

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Card style={styles.card}>
          <View style={styles.iconContainer}>
            <Home size={64} color={colors.primary} />
          </View>

          <Typography variant="h2" style={styles.title}>
            Page Not Found
          </Typography>

          <Typography
            variant="body"
            color={colors.textSecondary}
            style={styles.message}
          >
            The page you're looking for doesn't exist or has been moved.
          </Typography>

          {/*
            href="/" usually redirects to the index route (your tabs).
            added 'replace' so the 404 screen is removed from the history stack.
          */}
          <Link href="/" replace asChild>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              activeOpacity={0.8}
            >
              <ArrowLeft size={20} color="#FFFFFF" />
              <Typography variant="label" style={styles.buttonText}>
                Go Home
              </Typography>
            </TouchableOpacity>
          </Link>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    padding: 32,
    alignItems: "center",
    maxWidth: 400,
    width: "100%",
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    textAlign: "center",
    marginBottom: 12,
  },
  message: {
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  buttonText: {
    color: "#FFFFFF",
  },
});
