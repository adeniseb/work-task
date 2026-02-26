// Database types for Work Task app
// Matches Supabase schema defined in PLAN.MD

export type Priority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'Completed';

export interface Settings {
  id: string;
  user_id: string | null;  // User ID from Supabase Auth
  work_start_time: string; // e.g., "09:00"
  work_end_time: string;   // e.g., "17:00"
  timezone: string;        // Fixed to "America/New_York" for PoC
  use_12_hour_format: boolean; // true = 12-hour clock, false = 24-hour
  dark_mode: boolean;      // true = dark mode, false = light mode
  weekly_sidebar_position: 'left' | 'right'; // Position of weekly task list
  // Email schedule times
  morning_email_time: string; // e.g., "06:30"
  reschedule_email_time: string; // e.g., "17:00"
  nag_email_time: string; // e.g., "19:00"
  // Background image selection
  background_image: string; // e.g., "gradient-1", "supplies-1", etc.
  created_at: string;
  updated_at: string;
}

export interface BreakBlock {
  id: string;
  user_id: string | null;  // User ID from Supabase Auth
  start_time: string;      // e.g., "12:00"
  duration_minutes: number; // 15, 30, 45, 60, or 90
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string | null;  // User ID from Supabase Auth
  title: string;
  scheduled_start: string;  // ISO timestamp
  duration_minutes: 30 | 60;
  priority: Priority;
  due_at: string | null;    // ISO timestamp, optional
  notes: string | null;
  is_quick_task: boolean;
  status: TaskStatus;
  completed_at: string | null;
  last_shared_to_email: string | null;
  last_shared_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailLog {
  id: string;
  user_id: string | null;  // User ID from Supabase Auth
  email_type: 'MORNING' | 'RESCHEDULE_5PM' | 'NAG_7PM' | 'SHARE_TASK';
  sent_at: string;
  provider_message_id: string | null;
  success: boolean;
  error_message: string | null;
}

export interface RescheduleSession {
  id: string;
  user_id: string | null;  // User ID from Supabase Auth
  session_date: string;     // Date string (YYYY-MM-DD)
  completed_at: string | null;
}

// API request/response types
export interface CreateTaskRequest {
  title: string;
  scheduled_start: string;
  duration_minutes: 30 | 60;
  priority: Priority;
  due_at?: string | null;
  notes?: string | null;
  is_quick_task?: boolean;
}

export interface UpdateTaskRequest extends Partial<CreateTaskRequest> {
  status?: TaskStatus;
  completed_at?: string | null;
}

export interface UpdateSettingsRequest {
  work_start_time?: string;
  work_end_time?: string;
}

export interface CreateBreakBlockRequest {
  start_time: string;
  duration_minutes: number;
  enabled?: boolean;
}

export interface UpdateBreakBlockRequest extends Partial<CreateBreakBlockRequest> {}

// Derived states for UI
export interface TaskWithDerivedState extends Task {
  isOverdue: boolean;
  isMissedSchedule: boolean;
  scheduledEnd: string;
}

// Time slot for scheduling UI
export interface TimeSlot {
  start: string;  // HH:MM format
  end: string;    // HH:MM format
  isAvailable: boolean;
  isBreak: boolean;
  task?: Task;
}
