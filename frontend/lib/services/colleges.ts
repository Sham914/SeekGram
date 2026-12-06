import { createClient } from '@/lib/supabase/client';
import type { College } from '@/shared/types';

export const collegeService = {
  async getColleges(filters?: {
    type?: string;
    location?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const supabase = createClient();
    let query = supabase
      .from('colleges')
      .select('*')
      .order('rating', { ascending: false });

    if (filters?.type && filters.type !== 'all') {
      query = query.eq('type', filters.type);
    }

    if (filters?.location && filters.location !== 'all') {
      query = query.ilike('location', `%${filters.location}%`);
    }

    if (filters?.search) {
      const term = `%${filters.search}%`;
      query = query.or(`name.ilike.${term},location.ilike.${term},description.ilike.${term}`);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching colleges:', error);
      return { data: [], error };
    }

    return { data: data as College[], error: null };
  },

  async getCollegeById(id: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('colleges')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching college:', error);
      return { data: null, error };
    }

    return { data: data as College, error: null };
  },

  async searchColleges(searchTerm: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('colleges')
      .select('*')
      .or(`name.ilike.%${searchTerm}%,location.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
      .order('rating', { ascending: false });

    if (error) {
      console.error('Error searching colleges:', error);
      return { data: [], error };
    }

    return { data: data as College[], error: null };
  },
};
