import { createClient } from '@/lib/supabase/client';
import type { AdminRole, College, Event, FileUpload, FlaggedReview, KEAMRankData } from '@/shared/types';

export const adminService = {
  async checkAdminStatus(userId: string) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('admin_roles')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking admin status:', error);
        return { data: null, error };
      }

      return { data: data as AdminRole | null, error: null };
    } catch (err) {
      console.error('Exception in checkAdminStatus:', err);
      return { data: null, error: err as Error };
    }
  },

  async getAdminPermissions(userId: string) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('admin_roles')
        .select('permissions')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Error getting admin permissions:', error);
        return { data: [], error };
      }

      return { data: data?.permissions || [], error: null };
    } catch (err) {
      console.error('Exception in getAdminPermissions:', err);
      return { data: [], error: err as Error };
    }
  },

  async createCollege(collegeData: Omit<College, 'id' | 'created_at' | 'updated_at'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('colleges')
      .insert([collegeData])
      .select()
      .single();

    if (error) {
      console.error('Error creating college:', error);
      return { data: null, error };
    }

    return { data: data as College, error: null };
  },

  async updateCollege(id: string, collegeData: Partial<College>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('colleges')
      .update(collegeData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating college:', error);
      return { data: null, error };
    }

    return { data: data as College, error: null };
  },

  async deleteCollege(id: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from('colleges')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting college:', error);
      return { error };
    }

    return { error: null };
  },

  async createEvent(eventData: Omit<Event, 'id' | 'created_at' | 'updated_at'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('events')
      .insert([eventData])
      .select()
      .single();

    if (error) {
      console.error('Error creating event:', error);
      return { data: null, error };
    }

    return { data: data as Event, error: null };
  },

  async updateEvent(id: string, eventData: Partial<Event>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('events')
      .update(eventData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating event:', error);
      return { data: null, error };
    }

    return { data: data as Event, error: null };
  },

  async deleteEvent(id: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting event:', error);
      return { error };
    }

    return { error: null };
  },

  async uploadFile(fileData: Omit<FileUpload, 'id' | 'created_at'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('file_uploads')
      .insert([fileData])
      .select()
      .single();

    if (error) {
      console.error('Error uploading file:', error);
      return { data: null, error };
    }

    return { data: data as FileUpload, error: null };
  },

  async getFileUploads(adminId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('file_uploads')
      .select('*')
      .eq('admin_id', adminId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching file uploads:', error);
      return { data: [], error };
    }

    return { data: data as FileUpload[], error: null };
  },

  async getFlaggedReviews() {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('flagged_reviews')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching flagged reviews:', error);
        return { data: [], error };
      }

      return { data: data as FlaggedReview[], error: null };
    } catch (err) {
      console.error('Exception in getFlaggedReviews:', err);
      return { data: [], error: err as Error };
    }
  },

  async updateFlaggedReview(id: string, updateData: Partial<FlaggedReview>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('flagged_reviews')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating flagged review:', error);
      return { data: null, error };
    }

    return { data: data as FlaggedReview, error: null };
  },

  // KEAM Data Management
  async createKEAMData(keamData: Omit<KEAMRankData, 'id'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('keam_rank_data')
      .insert([keamData])
      .select()
      .single();

    if (error) {
      console.error('Error creating KEAM data:', error);
      return { data: null, error };
    }

    return { data: data as KEAMRankData, error: null };
  },

  async updateKEAMData(id: string, keamData: Partial<KEAMRankData>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('keam_rank_data')
      .update(keamData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating KEAM data:', error);
      return { data: null, error };
    }

    return { data: data as KEAMRankData, error: null };
  },

  async deleteKEAMData(id: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from('keam_rank_data')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting KEAM data:', error);
      return { error };
    }

    return { error: null };
  },

  // Placeholder methods - to be implemented
  async deleteFileUpload(id: string) {
    return { error: new Error('Not implemented') };
  },

  async getUsers() {
    return { data: [], error: new Error('Not implemented') };
  },

  async updateUserRole(userId: string, role: string) {
    return { error: new Error('Not implemented') };
  },

  async deleteUser(userId: string) {
    return { error: new Error('Not implemented') };
  },

  async exportData(dataType: string) {
    return { data: [], error: new Error('Not implemented') };
  }
};

