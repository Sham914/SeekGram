import { createClient } from '@/lib/supabase/client';
import type { UserProfile } from '@/shared/types';

export const profileService = {
  async createProfile(profileData: Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .insert([profileData])
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      return { data: null, error };
    }

    return { data: data as UserProfile, error: null };
  },

  async getProfile(userId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return { data: null, error };
    }

    return { data: data as UserProfile, error: null };
  },

  async updateProfile(userId: string, profileData: Partial<UserProfile>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .update(profileData)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating profile:', error);
      return { data: null, error };
    }

    return { data: data as UserProfile, error: null };
  },
};
