import { createClient } from '@/lib/supabase/client';
import type { Review } from '@/shared/types';

export const reviewService = {
  async getReviews(collegeId?: string, status?: string) {
    const supabase = createClient();
    let query = supabase
      .from('reviews')
      .select(`*, user_profiles(full_name, profession, avatar_url, username)`)
      .order('created_at', { ascending: false });
    
    if (collegeId) query = query.eq('college_id', collegeId);
    if (status) query = query.eq('status', status);
    
    const { data, error } = await query;
    if (error) {
      console.error('Error fetching reviews:', error);
      return { data: [], error };
    }
    return { data: data as Review[], error: null };
  },

  async createReview(reviewData: Omit<Review, 'id' | 'created_at' | 'user_profiles' | 'status'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reviews')
      .insert([{ ...reviewData, status: 'pending' }])
      .select()
      .single();
    
    if (error) {
      console.error('Error creating review:', error);
      return { data: null, error };
    }
    return { data: data as Review, error: null };
  },

  async updateReviewStatus(reviewId: string, status: 'pending' | 'accepted' | 'rejected') {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reviews')
      .update({ status })
      .eq('id', reviewId)
      .select()
      .maybeSingle();
    
    if (error) {
      console.error('Error updating review status:', error);
      return { data: null, error };
    }
    return { data: data as Review, error: null };
  },

  async getUserReview(collegeId: string, userId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('college_id', collegeId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching user review:', error);
      return { data: null, error };
    }

    return { data: data as Review | null, error: null };
  },
};
