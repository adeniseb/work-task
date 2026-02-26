-- Work Task Database Schema
-- Run this in Supabase SQL Editor to create the database structure

-- Settings table (one row per user)
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  work_start_time TIME NOT NULL DEFAULT '09:00',
  work_end_time TIME NOT NULL DEFAULT '17:00',
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  use_12_hour_format BOOLEAN NOT NULL DEFAULT true,
  dark_mode BOOLEAN NOT NULL DEFAULT false,
  weekly_sidebar_position TEXT NOT NULL DEFAULT 'right' CHECK (weekly_sidebar_position IN ('left', 'right')),
  morning_email_time TIME NOT NULL DEFAULT '06:30',
  reschedule_email_time TIME NOT NULL DEFAULT '17:00',
  nag_email_time TIME NOT NULL DEFAULT '19:00',
  background_image TEXT NOT NULL DEFAULT 'gradient-1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Break blocks table
CREATE TABLE IF NOT EXISTS break_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (15, 30, 45, 60, 90)),
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  scheduled_start TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
  priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  due_at TIMESTAMPTZ,
  notes TEXT,
  is_quick_task BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed')),
  completed_at TIMESTAMPTZ,
  last_shared_to_email TEXT,
  last_shared_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Email log table
CREATE TABLE IF NOT EXISTS email_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  email_type TEXT NOT NULL CHECK (email_type IN ('MORNING', 'RESCHEDULE_5PM', 'NAG_7PM', 'SHARE_TASK')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  provider_message_id TEXT,
  success BOOLEAN NOT NULL DEFAULT true,
  error_message TEXT
);

-- Reschedule sessions table
CREATE TABLE IF NOT EXISTS reschedule_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  session_date DATE NOT NULL,
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, session_date)
);

-- Note: Default settings are created when a user first logs in
-- No default INSERT needed since settings are per-user

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_scheduled_start ON tasks(scheduled_start);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_at ON tasks(due_at);
CREATE INDEX IF NOT EXISTS idx_email_log_sent_at ON email_log(sent_at);
CREATE INDEX IF NOT EXISTS idx_reschedule_sessions_date ON reschedule_sessions(session_date);

-- Enable Row Level Security (RLS) - per-user data isolation
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE break_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE reschedule_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for per-user data isolation
-- Users can only see and modify their own data
CREATE POLICY "Users manage own settings" ON settings 
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users manage own breaks" ON break_blocks 
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users manage own tasks" ON tasks 
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users view own email log" ON email_log 
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users manage own reschedule sessions" ON reschedule_sessions 
  FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Create indexes for user_id queries
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_break_blocks_user_id ON break_blocks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_email_log_user_id ON email_log(user_id);
CREATE INDEX IF NOT EXISTS idx_reschedule_sessions_user_id ON reschedule_sessions(user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_settings_updated_at
  BEFORE UPDATE ON settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_break_blocks_updated_at
  BEFORE UPDATE ON break_blocks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
