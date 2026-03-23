import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { WelcomeMessage } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';

export function useWelcomeMessage() {
  const { user, profile, refreshProfile } = useAuth();
  const [welcomeMessage, setWelcomeMessage] = useState<WelcomeMessage | null>(null);
  const [shouldShow, setShouldShow] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAndLoadWelcomeMessage();
  }, [user, profile]);

  const checkAndLoadWelcomeMessage = async () => {
    try {
      // Don't show if no user or user profile not loaded
      if (!user || !profile) {
        setLoading(false);
        return;
      }

      const now = new Date().toISOString();

      // Fetch active welcome messages with scheduling/expiration filters
      const { data, error } = await supabase
        .from('welcome_messages')
        .select('*')
        .eq('is_active', true)
        .or(`scheduled_date.is.null,scheduled_date.lte.${now}`)
        .or(`expiration_date.is.null,expiration_date.gte.${now}`)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code !== 'PGRST116') { // Ignore "no rows returned" error
          console.error('Error fetching welcome message:', error);
        }
        setLoading(false);
        return;
      }

      if (data && data.length > 0) {
        // Get user's view history
        const { data: viewHistory, error: viewError } = await supabase
          .from('welcome_message_views')
          .select('message_id, view_count')
          .eq('user_id', user.id);

        if (viewError && viewError.code !== 'PGRST116') {
          console.error('Error fetching view history:', viewError);
        }

        const viewMap = new Map(viewHistory?.map(v => [v.message_id, v.view_count]) || []);
        const userEmail = user.email?.toLowerCase();
        
        // Find a message that targets this user and hasn't exceeded max repetitions
        const targetedMessage = data.find(msg => {
          // Check if user has exceeded max repetitions
          const viewCount = viewMap.get(msg.id) || 0;
          if (msg.max_repetitions !== null && viewCount >= msg.max_repetitions) {
            return false; // User has seen this message too many times
          }

          // If message is for all users
          if (msg.target_type === 'all') {
            return true;
          }
          
          // If message is for specific users
          if (msg.target_type === 'specific' && msg.target_emails && userEmail) {
            return msg.target_emails.some(
              (email: string) => email.toLowerCase() === userEmail
            );
          }
          
          return false;
        });

        if (targetedMessage) {
          const viewCount = viewMap.get(targetedMessage.id) || 0;
          console.log('📧 Welcome message found for user - showing (view count:', viewCount, ')');
          setWelcomeMessage(targetedMessage);
          setShouldShow(true);
        } else {
          console.log('ℹ️ No eligible welcome message for this user');
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error in checkAndLoadWelcomeMessage:', error);
      setLoading(false);
    }
  };

  const markAsSeen = async () => {
    if (!user || !welcomeMessage) return;

    console.log('👁️ Recording welcome message view for user:', user.id);

    // Immediately hide the modal
    setShouldShow(false);

    try {
      // Check if user has already viewed this message
      const { data: existingView } = await supabase
        .from('welcome_message_views')
        .select('view_count')
        .eq('user_id', user.id)
        .eq('message_id', welcomeMessage.id)
        .maybeSingle();

      if (existingView) {
        // Update existing view count
        const { error } = await supabase
          .from('welcome_message_views')
          .update({
            view_count: existingView.view_count + 1,
            last_viewed_at: new Date().toISOString(),
          })
          .eq('user_id', user.id)
          .eq('message_id', welcomeMessage.id);

        if (error) {
          console.error('❌ Error updating view count:', error);
          return;
        }

        console.log('✅ View count updated:', existingView.view_count + 1);
      } else {
        // Create new view record
        const { error } = await supabase
          .from('welcome_message_views')
          .insert({
            user_id: user.id,
            message_id: welcomeMessage.id,
            view_count: 1,
          });

        if (error) {
          console.error('❌ Error creating view record:', error);
          return;
        }

        console.log('✅ New view record created');
      }
    } catch (error) {
      console.error('❌ Error in markAsSeen:', error);
    }
  };

  return {
    welcomeMessage,
    shouldShow,
    loading,
    markAsSeen,
  };
}
