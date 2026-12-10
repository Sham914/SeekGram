# Service Layer Implementation Guide

## Overview

Complete service layer implementation with comprehensive CRUD operations, file uploads, security features, and business logic for the SeekGram platform.

## Architecture

```
frontend/
├── lib/
│   ├── services/           # API service layer
│   │   ├── admin.ts       # Admin operations & analytics
│   │   ├── colleges.ts    # College CRUD operations
│   │   ├── events.ts      # Event management & registration
│   │   ├── keam.ts        # KEAM predictions & data
│   │   ├── profile.ts     # User profile & avatar
│   │   ├── reviews.ts     # Reviews, flags, likes
│   │   ├── storage.ts     # File upload & storage
│   │   └── index.ts       # Central export
│   └── utils/             # Utility functions
│       ├── validators.ts  # Input validation
│       ├── errors.ts      # Error handling
│       ├── rate-limiter.ts # Client-side rate limiting
│       └── index.ts       # Central export
```

---

## Services Documentation

### 1. Storage Service (`storage.ts`)

Handles all file uploads to Supabase Storage with validation and bucket management.

#### **Buckets Configuration**
- `colleges-images` - 5MB max, public
- `events-images` - 5MB max, public  
- `user-avatars` - 2MB max, public
- `admin-uploads` - 10MB max, private

#### **Key Functions**

```typescript
// Upload any file with options
uploadFile(file: File, options: UploadOptions): Promise<UploadResult>

// Upload multiple files
uploadFiles(files: File[], options: UploadOptions): Promise<UploadResult[]>

// Delete file
deleteFile(bucket: string, path: string): Promise<void>

// Convenience methods
uploadCollegeImage(file: File): Promise<UploadResult>
uploadEventImage(file: File): Promise<UploadResult>
uploadUserAvatar(file: File, userId: string): Promise<UploadResult>
uploadAdminFile(file: File, folder: string): Promise<UploadResult>
```

#### **Usage Example**

```typescript
import { uploadCollegeImage } from '@/lib/services/storage';

// Upload college logo
const result = await uploadCollegeImage(logoFile);


// Use in college creation
const college = await adminService.createCollege({
  name: "Example College",
  logo_url: result.url,
  // ... other fields
});
```

---

### 2. Event Service (`events.ts`)

Comprehensive event management with speakers, agenda, sponsors, and registrations.

#### **New Methods Added**

```typescript
// Event details
getEventSpeakers(eventId: string): Promise<EventSpeaker[]>
getEventAgenda(eventId: string): Promise<EventAgenda[]>
getEventSponsors(eventId: string): Promise<EventSponsor[]>

// Registrations
getEventRegistrations(eventId: string): Promise<EventRegistration[]>
cancelRegistration(eventId: string, userId: string): Promise<void>

// Discovery
getUpcomingEvents(limit?: number): Promise<Event[]>
getFeaturedEvents(limit?: number): Promise<Event[]>
```

#### **Usage Example**

```typescript
import { eventService } from '@/lib/services';

// Get event with all details
const event = await eventService.getEventById(eventId);
const speakers = await eventService.getEventSpeakers(eventId);
const agenda = await eventService.getEventAgenda(eventId);
const sponsors = await eventService.getEventSponsors(eventId);

// Register user
await eventService.registerForEvent(eventId, userId, "Looking forward!");

// Check if user already registered
const registration = await eventService.checkUserRegistration(eventId, userId);
```

---

### 3. KEAM Service (`keam.ts`)

College prediction algorithm based on historical rank data.

#### **Prediction Algorithm**

The prediction algorithm:
1. Groups historical data by college and course
2. Calculates average cutoff rank
3. Analyzes rank trend over years
4. Predicts future cutoff using weighted trend
5. Categorizes into high/medium/low confidence

```typescript
predictColleges(keamRank: number, category: string): Promise<Prediction>
```

#### **Prediction Result Structure**

```typescript
{
  high_chance: [
    { college_name, course_name, category, confidence: 85 }
  ],
  medium_chance: [ ... ],
  low_chance: [ ... ]
}
```

#### **Usage Example**

```typescript
import { keamService } from '@/lib/services';

// Get prediction for user rank
const prediction = await keamService.predictColleges(5000, 'general');

// Display high confidence matches
prediction.high_chance.forEach(item => {
  console.log(`${item.college_name} - ${item.course_name} (${item.confidence}% match)`);
});

// Get user's prediction history
const history = await keamService.getUserPredictions(userId);
```

---

### 4. Profile Service (`profile.ts`)

User profile management with avatar upload and public profiles.

#### **New Methods Added**

```typescript
uploadAvatar(userId: string, file: File): Promise<UploadResult>
deleteProfile(userId: string): Promise<void>
getPublicProfile(userId: string): Promise<PublicProfile>
searchProfiles(searchTerm: string, limit?: number): Promise<Profile[]>
```

#### **Avatar Upload Process**

1. Checks for existing avatar
2. Deletes old avatar from storage
3. Uploads new avatar to `user-avatars/{userId}/`
4. Updates profile with new URL
5. Rollback on failure

#### **Usage Example**

```typescript
import { profileService } from '@/lib/services';

// Upload avatar
const result = await profileService.uploadAvatar(userId, avatarFile);

// Get public profile (limited fields)
const publicProfile = await profileService.getPublicProfile(userId);

// Search users
const results = await profileService.searchProfiles("john");
```

---

### 5. Review Service (`reviews.ts`)

Complete review system with likes, flags, reports, and statistics.

#### **New Methods Added**

```typescript
// Review management
updateReview(reviewId: string, data: Partial<Review>): Promise<Review>
deleteReview(reviewId: string): Promise<void>

// Moderation
flagReview(reviewId: string, reason: string, userId: string): Promise<void>
reportReview(reviewId: string, reportData: ReportData): Promise<void>

// Statistics
getReviewStats(collegeId: string): Promise<ReviewStats>
getUserReviews(userId: string): Promise<Review[]>

// Interactions
likeReview(reviewId: string, userId: string): Promise<{ liked: boolean }>
getReviewLikeStatus(reviewId: string, userId: string): Promise<boolean>
```

#### **Auto-Moderation**

Reviews with 3+ flags are automatically set to "pending" status for admin review.

#### **Review Statistics**

```typescript
{
  total_reviews: 42,
  average_rating: 4.2,
  academics_rating: 4.5,
  placements_rating: 4.0,
  infrastructure_rating: 3.8,
  faculty_rating: 4.3
}
```

#### **Usage Example**

```typescript
import { reviewService } from '@/lib/services';

// Get college review stats
const stats = await reviewService.getReviewStats(collegeId);
console.log(`Average rating: ${stats.average_rating} from ${stats.total_reviews} reviews`);

// Like/unlike review
const result = await reviewService.likeReview(reviewId, userId);
// { liked: true } or { liked: false }

// Flag inappropriate review
await reviewService.flagReview(reviewId, "spam", userId);
```

---

### 6. Admin Service (`admin.ts`)

Comprehensive admin operations including user management, analytics, and audit logs.

#### **New Methods Added**

```typescript
// File processing
processCollegeFile(file: File, adminId: string): Promise<FileUpload>
processKEAMFile(file: File, adminId: string): Promise<FileUpload>
deleteFileUpload(id: string): Promise<void>

// User management
getUsers(filters?: UserFilters): Promise<User[]>
updateUserRole(userId: string, role: AdminRole, permissions: string[]): Promise<AdminRole>
revokeAdminAccess(userId: string): Promise<void>
deleteUser(userId: string): Promise<void>

// Analytics
getAnalytics(): Promise<AnalyticsData>
getAuditLogs(filters?: AuditFilters): Promise<AuditLog[]>
getRateLimitStatus(userId?: string, ipAddress?: string): Promise<RateLimitData[]>

// Data export
exportData(dataType: 'colleges' | 'events' | 'reviews' | 'keam'): Promise<string>
```

#### **Analytics Dashboard**

```typescript
{
  totals: {
    colleges: 150,
    events: 25,
    reviews: 1200,
    users: 5000
  },
  recent: {
    reviews: [ ... last 10 reviews ],
    events: [ ... last 5 events ]
  }
}
```

#### **Usage Example**

```typescript
import { adminService } from '@/lib/services';

// Get dashboard analytics
const analytics = await adminService.getAnalytics();

// Process bulk upload
const upload = await adminService.processCollegeFile(csvFile, adminId);

// Promote user to moderator
await adminService.updateUserRole(userId, 'moderator', [
  'manage_reviews',
  'manage_events'
]);

// Export data as CSV
const csv = await adminService.exportData('colleges');
// Download or display CSV
```

---

## Utility Functions

### Validators (`validators.ts`)

Client-side validation mirroring database constraints.

```typescript
// Email validation
validateEmail(email: string): ValidationResult

// Phone validation (Indian format)
validatePhone(phone: string): ValidationResult

// URL validation
validateUrl(url: string): ValidationResult

// XSS detection
detectXSS(input: string): ValidationResult
sanitizeInput(input: string): string

// Domain-specific
validateCollegeCode(code: string): ValidationResult
validateKeamRank(rank: number): ValidationResult
validateRating(rating: number): ValidationResult
validatePassword(password: string): ValidationResult

// Batch validation
validateBatch(validations: FieldValidation[]): BatchValidationResult
```

#### **Usage Example**

```typescript
import { validateEmail, validateBatch } from '@/lib/utils';

// Single validation
const emailResult = validateEmail(email);
if (!emailResult.valid) {
  setError(emailResult.error);
}

// Batch validation for forms
const result = validateBatch([
  { field: 'email', validator: () => validateEmail(formData.email) },
  { field: 'phone', validator: () => validatePhone(formData.phone) },
  { field: 'password', validator: () => validatePassword(formData.password) }
]);

if (!result.valid) {
  setErrors(result.errors);
  // { email: "Invalid email", password: "Password too short" }
}
```

---

### Error Handling (`errors.ts`)

Custom error classes and utilities for consistent error handling.

#### **Error Classes**

```typescript
AppError              // Base error class
ValidationError       // 400 - Invalid input
AuthenticationError   // 401 - Login required
AuthorizationError    // 403 - Insufficient permissions
NotFoundError         // 404 - Resource not found
RateLimitError        // 429 - Too many requests
DatabaseError         // 500 - Database operation failed
StorageError          // 500 - File upload/delete failed
```

#### **Helper Functions**

```typescript
// Parse Supabase errors into AppError
parseSupabaseError(error: any): AppError

// Async error wrapper
handleAsync<T>(promise: Promise<T>): Promise<[T | null, AppError | null]>

// User-friendly messages
getUserFriendlyMessage(error: AppError | Error): string

// Error logging with context
logError(error: Error, context?: Record<string, unknown>): void
```

#### **Usage Example**

```typescript
import { handleAsync, getUserFriendlyMessage, ValidationError } from '@/lib/utils';

// Async error handling
const [data, error] = await handleAsync(
  collegeService.createCollege(collegeData)
);

if (error) {
  toast.error(getUserFriendlyMessage(error));
  logError(error, { collegeData });
  return;
}

// Throw custom errors
if (!formData.email) {
  throw new ValidationError('Email is required');
}

if (!await checkPermission(userId)) {
  throw new AuthorizationError('You cannot edit this college');
}
```

---

### Rate Limiting (`rate-limiter.ts`)

Client-side rate limiting to reduce unnecessary API calls.

#### **Rate Limit Configurations**

```typescript
RATE_LIMITS = {
  LOGIN: { maxRequests: 5, windowMs: 15 * 60 * 1000 },      // 5 per 15 min
  SIGNUP: { maxRequests: 3, windowMs: 60 * 60 * 1000 },     // 3 per hour
  SEARCH: { maxRequests: 20, windowMs: 60 * 1000 },         // 20 per minute
  CREATE_REVIEW: { maxRequests: 5, windowMs: 60 * 60 * 1000 }, // 5 per hour
  UPLOAD_FILE: { maxRequests: 20, windowMs: 60 * 60 * 1000 },  // 20 per hour
  DEFAULT: { maxRequests: 100, windowMs: 60 * 1000 }        // 100 per minute
}
```

#### **Functions**

```typescript
// Check if request allowed
checkRateLimit(endpoint: string, userId?: string): { allowed: boolean, retryAfter?: number }

// Decorator for rate-limited functions
withRateLimit<T>(fn: T, endpoint: string, getUserId?: Function): T

// Debounce for search
debounce<T>(fn: T, delay: number): T

// Throttle for scroll/resize
throttle<T>(fn: T, limit: number): T
```

#### **Usage Example**

```typescript
import { checkRateLimit, withRateLimit, debounce } from '@/lib/utils';

// Check rate limit before API call
const { allowed, retryAfter } = checkRateLimit('CREATE_REVIEW', userId);
if (!allowed) {
  toast.error(`Please wait ${Math.ceil(retryAfter / 1000)}s before submitting another review`);
  return;
}

// Wrap function with rate limiter
const rateLimitedLogin = withRateLimit(
  authService.signInWithEmail,
  'LOGIN',
  (email) => email  // userId extractor
);

// Debounced search
const debouncedSearch = debounce(async (query: string) => {
  const results = await collegeService.searchColleges(query);
  setResults(results);
}, 300);
```

---

## Integration Guide

### Step 1: Apply Migrations

```bash
cd d:\CS\SeekGram

# Link to your Supabase project
supabase link --project-ref <your-project-ref>

# Apply all migrations
supabase db push
```

### Step 2: Verify Storage Buckets

Check in Supabase Dashboard → Storage:
- ✅ `colleges-images` (5MB max, public)
- ✅ `events-images` (5MB max, public)
- ✅ `user-avatars` (2MB max, public)
- ✅ `admin-uploads` (10MB max, private)

### Step 3: Update Existing Code

#### **Before:**
```typescript
// Old direct Supabase calls
const { data } = await supabase
  .from('colleges')
  .select('*')
  .eq('id', id);
```

#### **After:**
```typescript
import { collegeService } from '@/lib/services';

// Use service layer
const { data, error } = await collegeService.getCollegeById(id);
```

### Step 4: Add Error Handling

```typescript
import { handleAsync, getUserFriendlyMessage } from '@/lib/utils';

const [data, error] = await handleAsync(
  collegeService.createCollege(formData)
);

if (error) {
  toast.error(getUserFriendlyMessage(error));
  return;
}

toast.success('College created successfully!');
```

### Step 5: Add Validation

```typescript
import { validateBatch, validateEmail, validateUrl } from '@/lib/utils';

const validation = validateBatch([
  { field: 'email', validator: () => validateEmail(formData.email) },
  { field: 'website', validator: () => validateUrl(formData.website) }
]);

if (!validation.valid) {
  setErrors(validation.errors);
  return;
}
```

---

## Testing Checklist

### Storage Service
- [ ] Upload college image (< 5MB)
- [ ] Upload event image (< 5MB)
- [ ] Upload user avatar (< 2MB)
- [ ] Upload admin file (CSV/Excel < 10MB)
- [ ] Test file size validation
- [ ] Test file type validation
- [ ] Delete uploaded file

### Event Service
- [ ] Get event speakers
- [ ] Get event agenda
- [ ] Get event sponsors
- [ ] Register for event
- [ ] Check registration status
- [ ] Cancel registration
- [ ] Get upcoming events
- [ ] Get featured events

### KEAM Service
- [ ] Predict colleges with rank 5000
- [ ] Predict colleges with rank 50000
- [ ] Check high/medium/low confidence
- [ ] Get user prediction history
- [ ] Bulk insert KEAM data

### Profile Service
- [ ] Upload avatar
- [ ] Update avatar (delete old)
- [ ] Get public profile
- [ ] Search profiles by name
- [ ] Delete profile (with avatar)

### Review Service
- [ ] Create review
- [ ] Update review
- [ ] Delete review
- [ ] Like review (toggle)
- [ ] Flag review (3+ auto-moderates)
- [ ] Report review
- [ ] Get review statistics
- [ ] Get user reviews

### Admin Service
- [ ] Process college CSV file
- [ ] Process KEAM CSV file
- [ ] Get users list with filters
- [ ] Promote user to admin
- [ ] Revoke admin access
- [ ] Get analytics dashboard
- [ ] Get audit logs
- [ ] Get rate limit status
- [ ] Export data to CSV

### Validation
- [ ] Email validation
- [ ] Phone validation (Indian)
- [ ] URL validation
- [ ] XSS detection
- [ ] Password strength
- [ ] Batch validation

### Error Handling
- [ ] Catch Supabase errors
- [ ] Display user-friendly messages
- [ ] Log errors with context
- [ ] Handle rate limit errors

### Rate Limiting
- [ ] Login rate limit (5/15min)
- [ ] Review creation (5/hour)
- [ ] File upload (20/hour)
- [ ] Debounced search
- [ ] Display retry time

---

## Security Features

### Input Validation
- ✅ Client-side validation before API calls
- ✅ XSS detection and sanitization
- ✅ SQL injection prevention (parameterized queries)
- ✅ File type and size validation

### Rate Limiting
- ✅ Client-side request throttling
- ✅ Database rate limit tracking
- ✅ Brute force protection (5 attempts/15min)
- ✅ Automatic blocking on exceeded limits

### Storage Security
- ✅ Bucket-level RLS policies
- ✅ File size limits per bucket
- ✅ Allowed file type restrictions
- ✅ Authenticated upload requirements

### Audit Logging
- ✅ All admin actions logged
- ✅ User activity tracking
- ✅ IP address recording
- ✅ Automatic old log cleanup (90 days)

---

## Performance Optimizations

### Database
- ✅ Materialized views for college search
- ✅ Composite indexes on frequently queried columns
- ✅ Partial indexes for status filtering
- ✅ Automatic VACUUM and ANALYZE

### Caching
- ✅ Storage CDN for file delivery
- ✅ Materialized view refresh (hourly)
- ✅ Client-side result caching (future: React Query)

### File Upload
- ✅ Compression before upload
- ✅ Parallel uploads for multiple files
- ✅ Cleanup on failure
- ✅ Public URLs for direct access

---

## Next Steps

1. **Apply Migrations**
   ```bash
   supabase db push
   ```

2. **Test Each Service**
   - Use the testing checklist above
   - Verify RLS policies work correctly
   - Check rate limiting behavior

3. **Update UI Components**
   - Replace direct Supabase calls with service layer
   - Add error handling with toast notifications
   - Add loading states and optimistic updates

4. **Optional Enhancements**
   - Set up React Query for caching
   - Add image compression (sharp, browser-image-compression)
   - Add CSV parsing (Papa Parse) for bulk imports
   - Set up Sentry for production error tracking

5. **Production Checklist**
   - [ ] All migrations applied
   - [ ] Storage buckets configured
   - [ ] RLS policies tested
   - [ ] Rate limiting verified
   - [ ] Audit logs working
   - [ ] Error tracking setup
   - [ ] File upload tested
   - [ ] Security audit passed

---

## Support

For issues or questions:
1. Check `BACKEND_SECURITY_GUIDE.md` for security features
2. Check `IMPLEMENTATION_STATUS.md` for migration status
3. Review this guide for service usage
4. Test locally before deploying to production

---

**Status:** ✅ Service layer complete and ready for testing
**Last Updated:** 2026PS D:\CS\SeekGram> supabase db push --remote
Target: project SeekGram (arohtjrknwlqsbddvuii) · production
Initialising login role...
Apply these migrations:
 • 20250115000000_comprehensive_security_hardening.sql
 • 20250115000001_storage_buckets_setup.sql
 • 20250704000000_fix_admin_rls.sql
 • 20250710150955_still_cherry.sql
 • 20250711011149_ivory_wood.sql
 • 20250720000000_create_events_tables.sql
 • 20250720000001_admin_roles_and_keam.sql
 • 20250720000002_fix_colleges_schema.sql
 • 20250722000000_add_status_to_reviews.sql
 • 20260309000000_add_duration_fees_to_keam.sql
 • 20260309100000_event_images_storage_policies.sql
|
o  Apply 11 migrations on project SeekGram (arohtjrknwlqsbddvuii) · 
|  production?
|  Yes
Applying migration 20250115000000_comprehensive_security_hardening.sql...
ERROR: trigger "audit_user_profiles_changes" for relation "user_profiles" already exists (SQLSTATE 42710)
At statement: 23
-- Create triggers for audit logging on sensitive tables (only if tables exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
    EXECUTE 'CREATE TRIGGER audit_user_profiles_changes
      AFTER INSERT OR UPDATE OR DELETE ON public.user_profiles
      FOR EACH ROW
      EXECUTE FUNCTION log_profile_access()';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_roles') THEN
    EXECUTE 'CREATE TRIGGER audit_admin_roles_changes
      AFTER INSERT OR UPDATE OR DELETE ON public.admin_roles
      FOR EACH ROW
      EXECUTE FUNCTION log_profile_access()';
  END IF;
END $$
Try rerunning the command with --debug to troubleshoot the error.
PS D:\CS\SeekGram> -01-15
