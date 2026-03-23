/**
 * News Article Webview Page
 * Displays news articles in an in-app webview without external browser
 */

import { useNewsArticle } from '@/contexts/NewsArticleContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import {
    AlertTriangle,
    ArrowLeft,
    ExternalLink,
    RefreshCw,
    Share,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { WebView } from 'react-native-webview';

const { width, height } = Dimensions.get('window');

export default function NewsArticleScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { selectedArticle, clearSelectedArticle } = useNewsArticle();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const webViewRef = useRef<WebView>(null);

  const url = selectedArticle?.url || '';
  const title = selectedArticle?.title || 'News Article';
  const source = selectedArticle?.source || 'Unknown Source';

  const handleBack = useCallback(() => {
    clearSelectedArticle();
    router.back();
  }, [router, clearSelectedArticle]);

  const handleRefresh = useCallback(() => {
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
  }, []);

  const handleShare = useCallback(() => {
    Alert.alert(
      'Share Article',
      `Share this article from ${source}`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Share Link',
          onPress: () => {
            // In a real app, you would use Share.share()
            console.log('Sharing:', url);
          },
        },
      ]
    );
  }, [source, url]);

  const handleOpenInBrowser = useCallback(() => {
    Alert.alert(
      'Open in Browser',
      'This will open the article in your device browser. Continue?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Open',
          onPress: () => {
            // In a real app, you would use Linking.openURL(url)
            console.log('Opening in browser:', url);
          },
        },
      ]
    );
  }, [url]);

  const handleWebViewError = useCallback(() => {
    setError(true);
    setLoading(false);
  }, []);

  const handleWebViewLoad = useCallback(() => {
    setLoading(false);
    setError(false);
  }, []);

  const injectedJavaScript = `
    // Remove ads and improve readability
    (function() {
      // Remove common ad selectors
      const adSelectors = [
        '.ad', '.ads', '.advertisement', '.sponsored',
        '.google-ad', '.adsense', '.banner-ad',
        '[id*="ad"]', '[class*="ad"]', '[data-ad]',
        '.social-share', '.popup', '.modal'
      ];
      
      adSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => el.remove());
      });
      
      // Improve readability
      document.body.style.backgroundColor = '#ffffff';
      document.body.style.color = '#333333';
      document.body.style.fontSize = '16px';
      document.body.style.lineHeight = '1.6';
      
      // Remove some distracting elements
      const distracting = document.querySelectorAll('.sidebar, .related-articles, .comments');
      distracting.forEach(el => el.remove());
      
      true;
    })();
  `;

  if (!url) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Error</Text>
          <View style={styles.placeholder} />
        </View>
        
        <View style={styles.errorContainer}>
          <AlertTriangle size={48} color={colors.error} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Invalid URL
          </Text>
          <Text style={[styles.errorDescription, { color: colors.textSecondary }]}>
            The news article URL is not available.
          </Text>
          <TouchableOpacity
            style={[styles.errorButton, { backgroundColor: colors.primary }]}
            onPress={handleBack}
          >
            <Text style={styles.errorButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        
        <View style={styles.titleContainer}>
          <Text style={[styles.source, { color: colors.primary }]} numberOfLines={1}>
            {source}
          </Text>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleRefresh} style={styles.actionButton}>
            <RefreshCw size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={styles.actionButton}>
            <Share size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleOpenInBrowser} style={styles.actionButton}>
            <ExternalLink size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading article...
          </Text>
        </View>
      )}

      {error ? (
        <View style={styles.errorContainer}>
          <AlertTriangle size={48} color={colors.error} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Failed to Load Article
          </Text>
          <Text style={[styles.errorDescription, { color: colors.textSecondary }]}>
            Unable to load the news article. Please check your connection and try again.
          </Text>
          <View style={styles.errorActions}>
            <TouchableOpacity
              style={[styles.errorButton, { backgroundColor: colors.primary }]}
              onPress={handleRefresh}
            >
              <Text style={styles.errorButtonText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.errorButton, { backgroundColor: colors.secondary }]}
              onPress={handleBack}
            >
              <Text style={[styles.errorButtonText, { color: 'white' }]}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ uri: url }}
          style={styles.webview}
          onLoad={handleWebViewLoad}
          onError={handleWebViewError}
          onHttpError={handleWebViewError}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          injectedJavaScript={injectedJavaScript}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo={true}
          mixedContentMode="compatibility"
          cacheEnabled={true}
          incognito={false}
          userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 0,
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
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  titleContainer: {
    flex: 1,
    marginHorizontal: 16,
  },
  source: {
    fontSize: 12,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  placeholder: {
    width: 40,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  webview: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  errorDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
  },
  errorButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  errorButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
