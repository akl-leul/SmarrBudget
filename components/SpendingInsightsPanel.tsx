import { Typography } from '@/components/Typography';
import { useTheme } from '@/contexts/ThemeContext';
import { SpendingInsightsSnapshot } from '@/types/insights';
import { AlertTriangle, Lightbulb, RefreshCw, Sparkles } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

interface Props {
  insights: SpendingInsightsSnapshot | null;
  loading: boolean;
  onRefresh: () => void;
  onOpenDetails?: () => void;
  fromCache?: boolean;
}

export function SpendingInsightsPanel({ insights, loading, onRefresh, onOpenDetails, fromCache }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconBadge, { backgroundColor: colors.primary + '22' }]}>
            <Sparkles size={18} color={colors.primary} />
          </View>
          <View>
            <Typography variant="h3">AI Spending Insights</Typography>
            <Typography variant="caption" color={colors.textSecondary}>
              {insights ? 'Updated ' + new Date(insights.generatedAt).toLocaleString() : 'Stay tuned for data-driven tips.'}
            </Typography>
          </View>
          {fromCache && (
            <Typography variant="label" color={colors.warning} style={styles.badge}>
              Offline
            </Typography>
          )}
        </View>
        <TouchableOpacity style={[styles.refreshButton, { borderColor: colors.border }]} onPress={onRefresh} disabled={loading}>
          {loading ? <ActivityIndicator size="small" color={colors.primary} /> : <RefreshCw size={18} color={colors.primary} />}
        </TouchableOpacity>
      </View>

      {insights ? (
        <>
          <View style={styles.narrative}>
            <Typography variant="h2" style={styles.headline}>
              {insights.narrative.headline}
            </Typography>
            <Typography variant="body" color={colors.textSecondary}>
              {insights.narrative.summary}
            </Typography>
          </View>

          <View style={styles.weekGrid}>
            {insights.weeklySnapshots.slice(-4).map((snapshot) => (
              <View key={snapshot.weekStart} style={[styles.weekCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Typography variant="caption" color={colors.textSecondary}>
                  {snapshot.weekLabel}
                </Typography>
                <Typography variant="body" style={styles.weekAmount}>
                  {snapshot.expense.toFixed(2)} spent
                </Typography>
                <Typography variant="caption" color={snapshot.net >= 0 ? colors.income : colors.expense}>
                  Net {snapshot.net >= 0 ? '+' : ''}
                  {snapshot.net.toFixed(2)}
                </Typography>
              </View>
            ))}
          </View>

          {insights.alerts.length > 0 && (
            <View style={styles.alertSection}>
              {insights.alerts.slice(0, 2).map((alert) => (
                <View key={alert.id} style={[styles.alertCard, { backgroundColor: colors.warning + '18', borderColor: colors.warning + '55' }]}>
                  <AlertTriangle size={18} color={colors.warning} />
                  <View style={styles.alertText}>
                    <Typography variant="body">{alert.category}</Typography>
                    <Typography variant="caption" color={colors.textSecondary}>
                      {alert.description}
                    </Typography>
                  </View>
                  <Typography variant="label" color={colors.warning}>
                    +{alert.changePercentage.toFixed(0)}%
                  </Typography>
                </View>
              ))}
            </View>
          )}

          {insights.suggestions.length > 0 && (
            <View style={[styles.suggestionCard, { backgroundColor: colors.primary + '10' }]}>
              <Lightbulb size={20} color={colors.primary} />
              <View style={styles.alertText}>
                <Typography variant="body">{insights.suggestions[0].title}</Typography>
                <Typography variant="caption" color={colors.textSecondary}>
                  {insights.suggestions[0].action}
                </Typography>
              </View>
              <Typography variant="label" color={colors.primary}>
                Save {insights.suggestions[0].potentialSavings.toFixed(0)}
              </Typography>
            </View>
          )}

          {onOpenDetails && (
            <TouchableOpacity style={[styles.detailsButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={onOpenDetails}>
              <Typography variant="body" color={colors.primary}>
                Open detailed insights
              </Typography>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <View style={styles.emptyState}>
          <Typography variant="body" color={colors.textSecondary}>
            We are analyzing your recent transactions. Add a few entries to unlock personalized insights.
          </Typography>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  badge: {
    marginLeft: 8,
  },
  narrative: {
    marginVertical: 12,
    gap: 6,
  },
  headline: {
    fontSize: 18,
  },
  weekGrid: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 16,
  },
  weekCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  weekAmount: {
    fontWeight: '600',
    marginTop: 4,
  },
  alertSection: {
    gap: 10,
    marginBottom: 12,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  alertText: {
    flex: 1,
    gap: 4,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    gap: 12,
  },
  detailsButton: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyState: {
    paddingVertical: 24,
  },
});

