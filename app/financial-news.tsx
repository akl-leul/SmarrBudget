/**
 * Financial News Page
 * Displays financial news articles with in-app webview for reading
 */

import { FullPageLoader } from '@/components/LoadingAnimation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNewsArticle } from '@/contexts/NewsArticleContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Globe,
  RefreshCw,
  TrendingUp,
  User
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

const { width } = Dimensions.get('window');

interface NewsArticle {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  urlToImage?: string;
  author?: string;
  content?: string;
}

interface NewsResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}

const FINANCIAL_NEWS_SOURCES = [
  'bloomberg',
  'reuters',
  'cnbc',
  'financial-times',
  'the-wall-street-journal',
  'marketwatch',
  'business-insider',
];

export default function FinancialNewsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { setSelectedArticle } = useNewsArticle();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFinancialNews = useCallback(async () => {
    try {
      setError(null);
      
      // Fetch news from Supabase database
      const { data, error: fetchError } = await supabase
        .from('news')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(20);

      if (fetchError) {
        console.error('Supabase error:', fetchError);
        throw new Error(fetchError.message);
      }

      if (data && data.length > 0) {
        // Transform Supabase data to match NewsArticle interface
        const transformedArticles: NewsArticle[] = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          url: item.link || '#', // Use link as URL, fallback to #
          source: 'Financial Hub', // Default source since DB doesn't have source field
          publishedAt: item.published_at,
          urlToImage: item.image_url,
          author: undefined, // DB doesn't have author field
          content: item.description, // Use description as content
        }));
        
        setArticles(transformedArticles);
      } else {
        // If no data in database, use fallback data
        setArticles(getFallbackNewsData());
      }
    } catch (err) {
      console.error('Error fetching financial news:', err);
      setError('Failed to load financial news. Please try again.');
      
      // Fallback to demo data if fetch fails
      setArticles(getFallbackNewsData());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const getFallbackNewsData = (): NewsArticle[] => [
    {
      id: '1',
      title: 'Stock Markets Rally as Economic Data Shows Recovery',
      description: 'Major stock indexes climbed higher today as new economic data suggested a stronger-than-expected recovery in key sectors.',
      url: 'https://example.com/news1',
      source: 'Financial Times',
      publishedAt: new Date().toISOString(),
      urlToImage: 'https://picsum.photos/seed/finance1/400/200.jpg',
      author: 'John Smith',
    },
    {
      id: '2',
      title: 'Federal Reserve Signals Potential Rate Changes',
      description: 'The Federal Reserve hinted at possible adjustments to interest rates in response to changing economic conditions.',
      url: 'https://example.com/news2',
      source: 'Bloomberg',
      publishedAt: new Date(Date.now() - 3600000).toISOString(),
      urlToImage: 'https://picsum.photos/seed/finance2/400/200.jpg',
      author: 'Jane Doe',
    },
    {
      id: '3',
      title: 'Cryptocurrency Market Sees Major Developments',
      description: 'Bitcoin and other cryptocurrencies experience significant volatility as regulatory frameworks evolve.',
      url: 'https://example.com/news3',
      source: 'CoinDesk',
      publishedAt: new Date(Date.now() - 7200000).toISOString(),
      urlToImage: 'https://picsum.photos/seed/crypto/400/200.jpg',
      author: 'Mike Johnson',
    },
    {
      id: '4',
      title: 'Tech Giants Report Strong Quarterly Earnings',
      description: 'Leading technology companies exceeded expectations with their latest financial reports, driving market optimism.',
      url: 'https://example.com/news4',
      source: 'Reuters',
      publishedAt: new Date(Date.now() - 10800000).toISOString(),
      urlToImage: 'https://picsum.photos/seed/tech/400/200.jpg',
      author: 'Sarah Wilson',
    },
  ];

  useEffect(() => {
    fetchFinancialNews();
  }, [fetchFinancialNews]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFinancialNews();
  }, [fetchFinancialNews]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const handleArticlePress = (article: NewsArticle) => {
    // Set the selected article in context and navigate
    setSelectedArticle(article);
    router.push('/news-article');
  };

  const renderArticle = (article: NewsArticle) => (
    <TouchableOpacity
      key={article.id}
      style={[styles.articleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => handleArticlePress(article)}
      activeOpacity={0.8}
    >
      {article.urlToImage && (
        <Image source={{ uri: article.urlToImage }} style={styles.articleImage} />
      )}
      
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.source, { color: colors.primary }]}>{article.source}</Text>
          <View style={styles.timeContainer}>
            <Clock size={12} color={colors.textSecondary} />
            <Text style={[styles.time, { color: colors.textSecondary }]}>
              {formatDate(article.publishedAt)}
            </Text>
          </View>
        </View>
        
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={3}>
          {article.title}
        </Text>
        
        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
          {article.description}
        </Text>
        
        <View style={styles.articleFooter}>
          {article.author && (
            <View style={styles.authorContainer}>
              <User size={12} color={colors.textSecondary} />
              <Text style={[styles.author, { color: colors.textSecondary }]}>
                {article.author}
              </Text>
            </View>
          )}
          <ExternalLink size={16} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return <FullPageLoader type="pulse" />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Financial News</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <RefreshCw size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {error && (
          <View style={[styles.errorContainer, { backgroundColor: colors.error + '10', borderColor: colors.error }]}>
            <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={fetchFinancialNews}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.newsHeader}>
          <View style={styles.headerContent}>
            <TrendingUp size={24} color={colors.primary} />
            <View>
              <Text style={[styles.newsTitle, { color: colors.text }]}>Market Updates</Text>
              <Text style={[styles.newsSubtitle, { color: colors.textSecondary }]}>
                Latest financial news and market analysis
              </Text>
            </View>
          </View>
        </View>

        {articles.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Globe size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No News Available</Text>
            <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
              Unable to load financial news at the moment.
            </Text>
          </View>
        ) : (
          <View style={styles.articlesContainer}>
            {articles.map(renderArticle)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  refreshButton: {
    padding: 8,
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  errorContainer: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  newsHeader: {
    marginBottom: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  newsTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  newsSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  emptyContainer: {
    padding: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  articlesContainer: {
    gap: 16,
  },
  articleCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  articleImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#f0f0f0',
  },
  articleContent: {
    padding: 16,
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  source: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  time: {
    fontSize: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  author: {
    fontSize: 12,
  },
});
