-- Migration: Convert boolean status to text moderation status for reviews
-- Only run if status is still boolean type

DO $$
BEGIN
  -- Check if status column exists and is boolean type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'status'
    AND data_type = 'boolean'
  ) THEN
    -- 1. Add a new text column for status
    ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status_text text;

    -- 2. Migrate boolean values to text
    UPDATE reviews SET status_text = CASE
      WHEN status = true THEN 'accepted'
      WHEN status = false THEN 'rejected'
      ELSE 'pending'
    END;

    -- 3. Drop the old boolean column
    ALTER TABLE reviews DROP COLUMN status;

    -- 4. Rename the new column to 'status'
    ALTER TABLE reviews RENAME COLUMN status_text TO status;
  END IF;
  
  -- Ensure status column exists as text if reviews table exists
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'status'
  ) THEN
    ALTER TABLE reviews ADD COLUMN status text DEFAULT 'pending';
  END IF;
END $$;

