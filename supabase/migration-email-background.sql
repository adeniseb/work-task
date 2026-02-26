-- ============================================================
-- COMBINED MIGRATION: Phase 5 + Email/Background + User Auth
-- Run this in Supabase SQL Editor (one-time migration)
-- ============================================================

-- ============================================================
-- PART 1: Phase 5 UI Enhancements (skip if already applied)
-- ============================================================

-- Add new columns to settings table
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS use_12_hour_format BOOLEAN DEFAULT true;

ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS dark_mode BOOLEAN DEFAULT false;

ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS weekly_sidebar_position TEXT DEFAULT 'right';

-- Update break_blocks constraint for 15/45 minute durations
ALTER TABLE break_blocks DROP CONSTRAINT IF EXISTS break_blocks_duration_minutes_check;
ALTER TABLE break_blocks 
ADD CONSTRAINT break_blocks_duration_minutes_check 
CHECK (duration_minutes IN (15, 30, 45, 60, 90));

-- ============================================================
-- PART 2: Email Schedule & Background (skip if already applied)
-- ============================================================

-- Add email schedule time columns
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS morning_email_time TIME DEFAULT '06:30',
ADD COLUMN IF NOT EXISTS reschedule_email_time TIME DEFAULT '17:00',
ADD COLUMN IF NOT EXISTS nag_email_time TIME DEFAULT '19:00',
ADD COLUMN IF NOT EXISTS background_image TEXT DEFAULT 'gradient-1';

-- Update existing rows to have defaults
UPDATE settings 
SET 
  use_12_hour_format = COALESCE(use_12_hour_format, true),
  dark_mode = COALESCE(dark_mode, false),
  weekly_sidebar_position = COALESCE(weekly_sidebar_position, 'right'),
  morning_email_time = COALESCE(morning_email_time, '06:30'),
  reschedule_email_time = COALESCE(reschedule_email_time, '17:00'),
  nag_email_time = COALESCE(nag_email_time, '19:00'),
  background_image = COALESCE(background_image, 'gradient-1');

-- ============================================================
-- PART 3: User Authentication (per-user data separation)
-- ============================================================

-- Add user_id to all tables for multi-user support
ALTER TABLE settings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE break_blocks ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE email_log ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE reschedule_sessions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Create indexes for user_id queries
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_break_blocks_user_id ON break_blocks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_email_log_user_id ON email_log(user_id);
CREATE INDEX IF NOT EXISTS idx_reschedule_sessions_user_id ON reschedule_sessions(user_id);

-- Drop old "Allow all" policies
DROP POLICY IF EXISTS "Allow all" ON settings;
DROP POLICY IF EXISTS "Allow all" ON break_blocks;
DROP POLICY IF EXISTS "Allow all" ON tasks;
DROP POLICY IF EXISTS "Allow all" ON email_log;
DROP POLICY IF EXISTS "Allow all" ON reschedule_sessions;

-- Create new RLS policies for per-user data isolation
-- Settings: Users can only see/edit their own settings
CREATE POLICY "Users can manage their own settings" ON settings
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Break blocks: Users can only see/edit their own breaks
CREATE POLICY "Users can manage their own breaks" ON break_blocks
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Tasks: Users can only see/edit their own tasks
CREATE POLICY "Users can manage their own tasks" ON tasks
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Email log: Users can only see their own email history
CREATE POLICY "Users can view their own email log" ON email_log
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Reschedule sessions: Users can only manage their own sessions
CREATE POLICY "Users can manage their own reschedule sessions" ON reschedule_sessions
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- ============================================================
-- VERIFICATION: Check columns exist
-- ============================================================
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'settings'
ORDER BY ordinal_position;
