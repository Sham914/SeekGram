import { createClient } from '@/lib/supabase/client';
import type { Event, EventSpeaker, EventAgenda, EventSponsor, EventRegistration } from '@/shared/types';

export const eventService = {
  async getEvents(filters?: {
    category?: string;
    location?: string;
    search?: string;
    featured?: boolean;
    status?: string;
    limit?: number;
    offset?: number;
  }) {
    const supabase = createClient();
    let query = supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true });

    if (filters?.category && filters.category !== 'all') {
      query = query.eq('category', filters.category);
    }

    if (filters?.location && filters.location !== 'all') {
      query = query.ilike('location', `%${filters.location}%`);
    }

    if (filters?.search) {
      query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,location.ilike.%${filters.search}%`);
    }

    if (filters?.featured) {
      query = query.eq('featured', true);
    }

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching events:', error);
      return { data: [], error };
    }

    return { data: data as Event[], error: null };
  },

  async getEventById(id: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching event:', error);
      return { data: null, error };
    }

    return { data: data as Event, error: null };
  },

  async registerForEvent(eventId: string, userId: string, notes?: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('event_registrations')
      .insert([{
        event_id: eventId,
        user_id: userId,
        notes
      }])
      .select()
      .single();

    if (error) {
      console.error('Error registering for event:', error);
      return { data: null, error };
    }

    return { data: data as EventRegistration, error: null };
  },

  async checkUserRegistration(eventId: string, userId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('event_registrations')
      .select('*')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error checking user registration:', error);
      return { data: null, error };
    }

    return { data: data as EventRegistration | null, error: null };
  },
};
