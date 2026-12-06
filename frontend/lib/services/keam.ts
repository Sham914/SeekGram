import { createClient } from '@/lib/supabase/client';
import type { KEAMRankData, KEAMPrediction } from '@/shared/types';

export const keamService = {
  async getKEAMRankData(filters?: {
    year?: number;
    college_code?: string;
    category?: string;
    course_name?: string;
  }) {
    const supabase = createClient();
    let query = supabase
      .from('keam_rank_data')
      .select('*')
      .order('year', { ascending: false });

    if (filters?.year) {
      query = query.eq('year', filters.year);
    }

    if (filters?.college_code) {
      query = query.eq('college_code', filters.college_code);
    }

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    if (filters?.course_name) {
      query = query.ilike('course_name', `%${filters.course_name}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching KEAM rank data:', error);
      return { data: [], error };
    }

    return { data: data as KEAMRankData[], error: null };
  },

  async createKEAMRankData(rankData: Omit<KEAMRankData, 'id' | 'created_at'>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('keam_rank_data')
      .insert([rankData])
      .select()
      .single();

    if (error) {
      console.error('Error creating KEAM rank data:', error);
      return { data: null, error };
    }

    return { data: data as KEAMRankData, error: null };
  },

  async bulkInsertKEAMRankData(rankDataArray: Omit<KEAMRankData, 'id' | 'created_at'>[]) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('keam_rank_data')
      .insert(rankDataArray)
      .select();

    if (error) {
      console.error('Error bulk inserting KEAM rank data:', error);
      return { data: [], error };
    }

    return { data: data as KEAMRankData[], error: null };
  },

  async predictColleges(keamRank: number, category: string) {
    try {
      const normalizedCategory = category.toLowerCase();

      const { data: historicalData, error } = await this.getKEAMRankData({
        category: normalizedCategory
      });

      if (error || !historicalData) {
        throw new Error('Failed to fetch historical data');
      }

      const predictions = this.calculatePredictions(keamRank, normalizedCategory, historicalData);

      const supabase = createClient();
      const { error: saveError } = await supabase
        .from('keam_predictions')
        .insert([{
          keam_rank: keamRank,
          category: category,
          prediction_data: predictions
        }]);

      if (saveError) {
        console.error('Error saving prediction:', saveError);
      }

      return { data: predictions, error: null };
    } catch (err) {
      console.error('Error predicting colleges:', err);
      return { data: null, error: err as Error };
    }
  },

  calculatePredictions(keamRank: number, category: string, historicalData: KEAMRankData[]) {
    const highChance: Array<{college_name: string, course_name: string, category: string, confidence: number}> = [];
    const mediumChance: Array<{college_name: string, course_name: string, category: string, confidence: number}> = [];
    const lowChance: Array<{college_name: string, course_name: string, category: string, confidence: number}> = [];

    const collegeCourseData = new Map<string, KEAMRankData[]>();
    
    historicalData.forEach(item => {
      const key = `${item.college_code}_${item.course_name}`;
      if (!collegeCourseData.has(key)) {
        collegeCourseData.set(key, []);
      }
      collegeCourseData.get(key)!.push(item);
    });

    collegeCourseData.forEach((data) => {
      if (data.length === 0) return;

      const sortedData = data.sort((a, b) => a.year - b.year);
      const avgCutoff = data.reduce((sum, item) => sum + item.rank_cutoff, 0) / data.length;
      
      let trend = 0;
      if (sortedData.length > 1) {
        const firstCutoff = sortedData[0].rank_cutoff;
        const lastCutoff = sortedData[sortedData.length - 1].rank_cutoff;
        trend = lastCutoff - firstCutoff;
      }

      const predictedCutoff = avgCutoff + (trend * 0.5);
      
      const variance = data.reduce((sum, item) => sum + Math.pow(item.rank_cutoff - avgCutoff, 2), 0) / data.length;
      const confidence = Math.max(0, 100 - (variance / 100));

      const collegeName = data[0].college_name;
      const courseName = data[0].course_name;

      const prediction = {
        college_name: collegeName,
        course_name: courseName,
        category: category,
        confidence: Math.round(confidence)
      };

      if (keamRank <= predictedCutoff * 0.8) {
        highChance.push(prediction);
      } else if (keamRank <= predictedCutoff * 1.2) {
        mediumChance.push(prediction);
      } else {
        lowChance.push(prediction);
      }
    });

    highChance.sort((a, b) => b.confidence - a.confidence);
    mediumChance.sort((a, b) => b.confidence - a.confidence);
    lowChance.sort((a, b) => b.confidence - a.confidence);

    return {
      high_chance: highChance.slice(0, 10),
      medium_chance: mediumChance.slice(0, 15),
      low_chance: lowChance.slice(0, 10)
    };
  },

  async getUserPredictions(userId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('keam_predictions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user predictions:', error);
      return { data: [], error };
    }

    return { data: data as KEAMPrediction[], error: null };
  }
};
