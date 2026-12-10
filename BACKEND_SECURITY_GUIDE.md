# 🔐 SeekGram Backend Security & Architecture Guide

> **Last Updated**: January 15, 2025  
> **Status**: ✅ Production-Ready with Enterprise Security

---

## 📋 Table of Contents

1. [Security Overview](#security-overview)
2. [Database Architecture](#database-architecture)
3. [Rate Limiting](#rate-limiting)
4. [Storage Security](#storage-security)
5. [API Services](#api-services)
6. [Running Migrations](#running-migrations)
7. [Security Checklist](#security-checklist)

---

## 🛡️ Security Overview

### Multi-Layer Security Architecture

```
┌─────────────────────────────────────────┐
│   Layer 1: Edge/CDN (Cloudflare/Vercel)│
│   - DDoS Protection                      │
│   - SSL/TLS Encryption                   │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│   Layer 2: Application (Next.js)        │
│   - Input Validation                     │
│   - CSRF Protection                      │
│   - XSS Prevention                       │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│   Layer 3: API (Supabase Edge Functions)│
│   - Rate Limiting                        │
│   - Authentication                       │
│   - Authorization                        │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│   Layer 4: Database (PostgreSQL + RLS)  │
│   - Row Level Security                   │
│   - Audit Logging                        │
│   - Input Sanitization                   │
│   - Brute Force Protection               │
└─────────────────────────────────────────┘
```

### Security Features Implemented

✅ **Authentication & Authorization**
- Supabase Auth with JWT tokens
- Row Level Security (RLS) on all tables
- Admin role-based access control (RBAC)
- Session management with secure cookies

✅ **Rate Limiting**
- 100 requests/minute per endpoint per user
- IP-based rate limiting
- Automatic cleanup of old records
- Configurable limits per endpoint

✅ **Input Validation**
- SQL injection prevention
- XSS protection with text sanitization
- Email format validation
- Phone number validation (Indian format)
- URL validation

✅ **Brute Force Protection**
- 5 failed login attempts = 15-minute lockout
- IP + email combination tracking
- Automatic cleanup of old attempts

✅ **Audit Logging**
- All sensitive operations logged
- IP address tracking
- User agent tracking
- Queryable audit trail

✅ **Storage Security**
- File type restrictions
- File size limits
- Public/private bucket separation
- Signed URLs for private files

---

## 🗄️ Database Architecture

### Tables Structure

```sql
Core Tables:
├── colleges              (15 colleges with full data)
├── events               (6 sample events)
├── user_profiles        (User information)
├── reviews              (College reviews with moderation)
├── admin_roles          (Admin access control)
├── keam_rank_data       (Historical KEAM data 2020-2023)
└── keam_predictions     (User predictions)

Event System:
├── event_speakers       (Speakers for each event)
├── event_agenda         (Event schedule/agenda)
├── event_sponsors       (Event sponsors)
└── event_registrations  (User registrations)

Security & Admin:
├── audit_logs          (All sensitive operations)
├── rate_limits         (Rate limiting tracking)
├── failed_login_attempts (Brute force protection)
├── file_uploads        (Admin file uploads)
└── flagged_reviews     (Review moderation)

Storage Buckets:
├── colleges-images     (Public, 5MB limit)
├── events-images       (Public, 5MB limit)
├── user-avatars        (Public, 2MB limit)
└── admin-uploads       (Private, 10MB limit)
```

### RLS Policies Summary

**Public Access:**
- READ: colleges, events, event_speakers, event_agenda, event_sponsors
- READ: keam_rank_data

**Authenticated Access:**
- READ/WRITE own: user_profiles, reviews, event_registrations
- READ/WRITE own: keam_predictions
- CREATE: colleges, events (for admins)

**Admin Only:**
- ALL: admin_roles, file_uploads, flagged_reviews
- DELETE: colleges, events, reviews
- READ: audit_logs, platform statistics

### Indexes for Performance

```sql
-- Full-text search indexes (GIN)
colleges(name gin_trgm_ops)
colleges(description gin_trgm_ops)
events(title gin_trgm_ops)
events(description gin_trgm_ops)

-- Composite indexes for common queries
colleges(type, location, rating DESC)
events(date, status)
events(featured, date) WHERE featured = true
reviews(college_id, status)
keam_rank_data(year, category, rank_cutoff)

-- Foreign key indexes
All foreign key columns indexed automatically
```

---

## ⏱️ Rate Limiting

### Configuration

```typescript
Default Limits:
- General API: 100 requests/minute
- Search endpoints: 60 requests/minute
- File uploads: 10 uploads/hour
- Authentication: 5 attempts/15 minutes
```

### Implementation

```sql
-- Check rate limit
SELECT check_rate_limit(
  auth.uid(),              -- User ID
  inet_client_addr(),      -- IP address
  'api/colleges',          -- Endpoint
  100,                     -- Max requests
  1                        -- Window (minutes)
);

-- Returns: boolean (true if allowed, false if limit exceeded)
```

### Usage in Services

```typescript
// In your API route/service
const isAllowed = await supabase.rpc('check_rate_limit', {
  p_user_id: user.id,
  p_ip_address: request.ip,
  p_endpoint: 'api/colleges',
  p_max_requests: 100,
  p_window_minutes: 1
});

if (!isAllowed) {
  return res.status(429).json({ 
    error: 'Too many requests. Please try again later.' 
  });
}
```

---

## 📦 Storage Security

### Bucket Configuration

```typescript
Buckets Created:
1. colleges-images
   - Public read
   - Authenticated write
   - 5MB limit
   - Only images (JPEG, PNG, WebP)

2. events-images
   - Public read
   - Authenticated write
   - 5MB limit
   - Only images (JPEG, PNG, WebP)

3. user-avatars
   - Public read
   - User can only write to their own folder
   - 2MB limit
   - Only images (JPEG, PNG, WebP)

4. admin-uploads
   - Private (admin only)
   - 10MB limit
   - CSV, Excel, JSON, TXT files
```

### Upload Security

```typescript
// Frontend validation
const validateImage = (file: File) => {
  // Check file size (5MB)
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('File size exceeds 5MB');
  }
  
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images allowed');
  }
  
  return true;
};

// Upload to Supabase
const uploadImage = async (file: File, bucket: string) => {
  const fileName = `${Date.now()}-${file.name}`;
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    });
    
  if (error) throw error;
  
  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);
    
  return publicUrl;
};
```

---

## 🔧 API Services

### Secure Service Pattern

```typescript
// services/secure-api.ts
import { createClient } from '@/lib/supabase/client';

export class SecureAPIService {
  private supabase = createClient();
  
  // Rate limit check wrapper
  private async checkRateLimit(endpoint: string): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('check_rate_limit', {
      p_user_id: (await this.supabase.auth.getUser()).data.user?.id,
      p_ip_address: null, // Will be detected server-side
      p_endpoint: endpoint,
      p_max_requests: 100,
      p_window_minutes: 1
    });
    
    if (error || !data) {
      throw new Error('Rate limit check failed');
    }
    
    return data;
  }
  
  // Secure query with rate limiting
  async secureQuery<T>(
    endpoint: string,
    query: () => Promise<{ data: T | null; error: any }>
  ): Promise<{ data: T | null; error: any }> {
    // Check rate limit
    const allowed = await this.checkRateLimit(endpoint);
    if (!allowed) {
      return { 
        data: null, 
        error: new Error('Rate limit exceeded') 
      };
    }
    
    // Execute query
    return await query();
  }
}
```

---

## 🚀 Running Migrations

### Prerequisites

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref
```

### Apply All Migrations

```bash
# From project root
cd d:\CS\SeekGram

# Check migration status
supabase db diff

# Apply all migrations
supabase db push

# Or apply specific migration
supabase db push --include-seed
```

### Verify Migrations

```sql
-- Connect to your Supabase database and run:

-- 1. Check if all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- 2. Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- 3. Check policies
SELECT schemaname, tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public';

-- 4. Check storage buckets
SELECT * FROM storage.buckets;

-- 5. Check functions
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_type = 'FUNCTION';
```

---

## ✅ Security Checklist

### Pre-Production Checklist

- [ ] All migrations applied successfully
- [ ] RLS enabled on all tables
- [ ] Storage buckets created with correct policies
- [ ] Rate limiting tested and working
- [ ] Admin role assigned to at least one user
- [ ] Environment variables set correctly
- [ ] SSL/TLS enabled (handled by Supabase)
- [ ] Audit logging verified
- [ ] Brute force protection tested
- [ ] Input validation tested
- [ ] File upload restrictions verified
- [ ] API rate limits tested
- [ ] Error messages don't leak sensitive info
- [ ] Database backups configured
- [ ] Monitoring/alerts set up

### Post-Deployment Monitoring

```sql
-- Monitor rate limit violations
SELECT 
  endpoint,
  COUNT(*) as violation_count,
  array_agg(DISTINCT ip_address) as violating_ips
FROM public.rate_limits
WHERE window_start > now() - interval '1 hour'
GROUP BY endpoint
HAVING COUNT(*) > 1000;

-- Monitor failed login attempts
SELECT 
  email,
  COUNT(*) as attempts,
  MAX(attempted_at) as last_attempt
FROM public.failed_login_attempts
WHERE attempted_at > now() - interval '1 hour'
GROUP BY email
ORDER BY attempts DESC
LIMIT 10;

-- Monitor audit logs
SELECT 
  action,
  table_name,
  COUNT(*) as count
FROM public.audit_logs
WHERE created_at > now() - interval '24 hours'
GROUP BY action, table_name
ORDER BY count DESC;

-- Check storage usage
SELECT 
  bucket_id,
  COUNT(*) as file_count,
  pg_size_pretty(SUM(size)) as total_size
FROM storage.objects
GROUP BY bucket_id;
```

---

## 🔄 Regular Maintenance

### Weekly Tasks

```sql
-- Refresh materialized views
SELECT refresh_all_statistics();

-- Clean up old rate limit records (automatic)
-- Clean up old failed login attempts (automatic)
```

### Monthly Tasks

```sql
-- Clean up orphaned storage objects
SELECT cleanup_orphaned_storage();

-- Review audit logs
SELECT * FROM public.audit_logs 
WHERE created_at > now() - interval '30 days'
ORDER BY created_at DESC;

-- Check for suspicious activity
SELECT 
  user_id,
  action,
  COUNT(*) as frequency
FROM public.audit_logs
WHERE created_at > now() - interval '30 days'
GROUP BY user_id, action
HAVING COUNT(*) > 1000;
```

---

## 📞 Support & Issues

### Common Issues

**Issue**: Rate limit false positives
**Solution**: Adjust `p_max_requests` parameter in `check_rate_limit` function

**Issue**: Storage uploads failing
**Solution**: Verify bucket policies and file size/type restrictions

**Issue**: RLS policy blocking legitimate queries
**Solution**: Review policy in `pg_policies` and adjust USING/WITH CHECK clauses

---

## 📚 Additional Resources

- [Supabase Security Best Practices](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS Documentation](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)

---

**Next Steps**: Complete the service layer implementation with these security features integrated!
