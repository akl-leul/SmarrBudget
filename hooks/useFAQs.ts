import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { FAQ, FAQCategory } from '@/types/features';

export function useFAQs() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFAQs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('faqs')
        .select('*')
        .eq('is_active', true)
        .order('order_index', { ascending: true });

      if (fetchError) throw fetchError;

      setFaqs(data || []);

      // Group FAQs by category
      const grouped: Record<string, FAQ[]> = {};
      data?.forEach(faq => {
        if (!grouped[faq.category]) {
          grouped[faq.category] = [];
        }
        grouped[faq.category].push(faq);
      });

      const categoryList: FAQCategory[] = Object.keys(grouped).map(name => ({
        name,
        faqs: grouped[name],
      }));

      setCategories(categoryList);
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading FAQs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const searchFAQs = useCallback(
    (query: string): FAQ[] => {
      if (!query.trim()) return faqs;

      const lowerQuery = query.toLowerCase();
      return faqs.filter(
        faq =>
          faq.question.toLowerCase().includes(lowerQuery) ||
          faq.answer.toLowerCase().includes(lowerQuery) ||
          faq.category.toLowerCase().includes(lowerQuery)
      );
    },
    [faqs]
  );

  useEffect(() => {
    loadFAQs();
  }, [loadFAQs]);

  return {
    faqs,
    categories,
    loading,
    error,
    searchFAQs,
    reload: loadFAQs,
  };
}
