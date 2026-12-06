'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { College, Event, Review, KEAMRankData } from '@/shared/types';
import { collegeService } from '@/lib/services/colleges';
import { eventService } from '@/lib/services/events';
import { reviewService } from '@/lib/services/reviews';
import { keamService } from '@/lib/services/keam';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoggedIn: boolean;
  signInWithGoogle: () => Promise<{ error: any }>;
  signUpWithEmail: (email: string, password: string, firstName: string, lastName: string) => Promise<{ error: any }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    // Get initial session
    createClient().auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    return { error };
  };

  const signUpWithEmail = async (email: string, password: string, firstName: string, lastName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: `${firstName} ${lastName}`,
          first_name: firstName,
          last_name: lastName,
        },
      },
    });
    return { error };
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    user,
    loading,
    isLoggedIn: !!user,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Colleges Provider
interface CollegesContextType {
  colleges: College[];
  loading: boolean;
  refetch: () => Promise<void>;
}

const CollegesContext = createContext<CollegesContextType | undefined>(undefined);

export function useColleges() {
  const context = useContext(CollegesContext);
  if (context === undefined) {
    throw new Error('useColleges must be used within CollegesProvider');
  }
  return context;
}

export function CollegesProvider({ children }: { children: ReactNode }) {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchColleges = async () => {
    setLoading(true);
    const { data, error } = await collegeService.getColleges();
    if (!error && data) {
      setColleges(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchColleges();
  }, []);

  const value = {
    colleges,
    loading,
    refetch: fetchColleges,
  };

  return <CollegesContext.Provider value={value}>{children}</CollegesContext.Provider>;
}

// Events Provider
interface EventsContextType {
  events: Event[];
  loading: boolean;
  refetch: () => Promise<void>;
}

const EventsContext = createContext<EventsContextType | undefined>(undefined);

export function useEvents() {
  const context = useContext(EventsContext);
  if (context === undefined) {
    throw new Error('useEvents must be used within EventsProvider');
  }
  return context;
}

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await eventService.getEvents();
    if (!error && data) {
      setEvents(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const value = {
    events,
    loading,
    refetch: fetchEvents,
  };

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

// Reviews Provider
interface ReviewsContextType {
  reviews: Review[];
  loading: boolean;
  refetch: () => Promise<void>;
}

const ReviewsContext = createContext<ReviewsContextType | undefined>(undefined);

export function useReviews() {
  const context = useContext(ReviewsContext);
  if (context === undefined) {
    throw new Error('useReviews must be used within ReviewsProvider');
  }
  return context;
}

export function ReviewsProvider({ children }: { children: ReactNode }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async () => {
    setLoading(true);
    const { data, error } = await reviewService.getReviews();
    if (!error && data) {
      setReviews(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const value = {
    reviews,
    loading,
    refetch: fetchReviews,
  };

  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>;
}

// KEAM Provider
interface KEAMContextType {
  keamData: KEAMRankData[];
  loading: boolean;
  refetch: () => Promise<void>;
}

const KEAMContext = createContext<KEAMContextType | undefined>(undefined);

export function useKEAM() {
  const context = useContext(KEAMContext);
  if (context === undefined) {
    throw new Error('useKEAM must be used within KEAMProvider');
  }
  return context;
}

export function KEAMProvider({ children }: { children: ReactNode }) {
  const [keamData, setKEAMData] = useState<KEAMRankData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchKEAMData = async () => {
    setLoading(true);
    const { data, error } = await keamService.getKEAMRankData();
    if (!error && data) {
      setKEAMData(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchKEAMData();
  }, []);

  const value = {
    keamData,
    loading,
    refetch: fetchKEAMData,
  };

  return <KEAMContext.Provider value={value}>{children}</KEAMContext.Provider>;
}
