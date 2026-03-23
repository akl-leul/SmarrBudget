/**
 * News Article Context
 * Manages the currently selected news article for sharing between pages
 */

import React, { createContext, ReactNode, useContext, useState } from 'react';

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

interface NewsArticleContextType {
  selectedArticle: NewsArticle | null;
  setSelectedArticle: (article: NewsArticle | null) => void;
  clearSelectedArticle: () => void;
}

const NewsArticleContext = createContext<NewsArticleContextType | undefined>(undefined);

interface NewsArticleProviderProps {
  children: ReactNode;
}

export function NewsArticleProvider({ children }: NewsArticleProviderProps) {
  const [selectedArticle, setSelectedArticleState] = useState<NewsArticle | null>(null);

  const setSelectedArticle = (article: NewsArticle | null) => {
    setSelectedArticleState(article);
  };

  const clearSelectedArticle = () => {
    setSelectedArticleState(null);
  };

  return (
    <NewsArticleContext.Provider
      value={{
        selectedArticle,
        setSelectedArticle,
        clearSelectedArticle,
      }}
    >
      {children}
    </NewsArticleContext.Provider>
  );
}

export function useNewsArticle() {
  const context = useContext(NewsArticleContext);
  if (context === undefined) {
    throw new Error('useNewsArticle must be used within a NewsArticleProvider');
  }
  return context;
}
