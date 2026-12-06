import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Re-export services for convenience
export { profileService } from '@/lib/services/profile';
export { reviewService } from '@/lib/services/reviews';
export { keamService } from '@/lib/services/keam';
export { collegeService as collegesService } from '@/lib/services/colleges';
export { eventService as eventsService } from '@/lib/services/events';
export { adminService } from '@/lib/services/admin';

// Re-export types
export type {
  College,
  Event,
  UserProfile,
  Review,
  KEAMRankData,
  AdminRole,
  FileUpload,
  FlaggedReview
} from '@/shared/types';
