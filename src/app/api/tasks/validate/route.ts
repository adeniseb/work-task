import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import type { Task, Settings, BreakBlock } from '@/lib/database.types';
import { validateTaskScheduling } from '@/lib/scheduling';

// POST /api/tasks/validate - Validate task scheduling without saving
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { scheduled_start, duration_minutes, exclude_task_id } = body;

    if (!scheduled_start || !duration_minutes) {
      return NextResponse.json(
        { error: 'Missing required fields: scheduled_start, duration_minutes' },
        { status: 400 }
      );
    }

    // Fetch settings
    const { data: settings, error: settingsError } = await supabase
      .from('settings')
      .select('*')
      .single();

    if (settingsError && settingsError.code !== 'PGRST116') {
      return NextResponse.json({ error: settingsError.message }, { status: 500 });
    }

    const effectiveSettings: Settings = settings || {
      id: 'default',
      work_start_time: '09:00',
      work_end_time: '17:00',
      timezone: 'America/New_York',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Fetch break blocks
    const { data: breakBlocks, error: breaksError } = await supabase
      .from('break_blocks')
      .select('*')
      .eq('enabled', true);

    if (breaksError) {
      return NextResponse.json({ error: breaksError.message }, { status: 500 });
    }

    // Fetch existing tasks for the same day
    const scheduledDate = new Date(scheduled_start);
    const dateStr = format(scheduledDate, 'yyyy-MM-dd');
    const startOfDay = new Date(dateStr + 'T00:00:00');
    const endOfDay = new Date(dateStr + 'T23:59:59');

    const { data: existingTasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*')
      .gte('scheduled_start', startOfDay.toISOString())
      .lte('scheduled_start', endOfDay.toISOString())
      .eq('status', 'Pending');

    if (tasksError) {
      return NextResponse.json({ error: tasksError.message }, { status: 500 });
    }

    // Validate the scheduling
    const startTime = format(scheduledDate, 'HH:mm');
    const result = validateTaskScheduling(
      startTime,
      duration_minutes,
      scheduledDate,
      effectiveSettings,
      breakBlocks as BreakBlock[],
      existingTasks as Task[],
      exclude_task_id
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
