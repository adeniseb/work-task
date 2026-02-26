-- Migration: Add new settings columns for Phase 5 UI enhancements
-- Run this in Supabase SQL Editor if you have an existing database

-- Add new columns to settings table
ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS use_12_hour_format BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS dark_mode BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE settings 
ADD COLUMN IF NOT EXISTS weekly_sidebar_position TEXT NOT NULL DEFAULT 'right' 
CHECK (weekly_sidebar_position IN ('left', 'right'));

-- Update break_blocks constraint to allow 15 and 45 minute durations
-- First, drop the old constraint
ALTER TABLE break_blocks DROP CONSTRAINT IF EXISTS break_blocks_duration_minutes_check;

-- Add new constraint allowing 15, 30, 45, 60, 90 minute durations
ALTER TABLE break_blocks 
ADD CONSTRAINT break_blocks_duration_minutes_check 
CHECK (duration_minutes IN (15, 30, 45, 60, 90));

-- Verify changes
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'settings';
