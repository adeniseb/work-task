import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { format, startOfDay, endOfDay } from 'date-fns';
import type { RescheduleSession } from '@/lib/database.types';

// GET /api/reschedule - Get today's reschedule session status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const date = dateParam ? new Date(dateParam) : new Date();
    const dateStr = format(date, 'yyyy-MM-dd');

    // Check if a reschedule session exists for this date
    const { data: session, error: sessionError } = await supabase
      .from('reschedule_sessions')
      .select('*')
      .eq('session_date', dateStr)
      .single();

    if (sessionError && sessionError.code !== 'PGRST116') {
      return NextResponse.json({ error: sessionError.message }, { status: 500 });
    }

    // Get unfinished tasks for this date
    const dayStart = startOfDay(date);
    const dayEnd = endOfDay(date);

    const { data: unfinishedTasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*')
      .gte('scheduled_start', dayStart.toISOString())
      .lte('scheduled_start', dayEnd.toISOString())
      .eq('status', 'Pending')
      .eq('is_quick_task', false)
      .order('scheduled_start', { ascending: true });

    if (tasksError) {
      return NextResponse.json({ error: tasksError.message }, { status: 500 });
    }

    return NextResponse.json({
      session: session as RescheduleSession | null,
      unfinishedTasks: unfinishedTasks || [],
      isCompleted: session?.completed_at !== null
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/reschedule - Mark reschedule session as complete
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const dateParam = body.date;
    const date = dateParam ? new Date(dateParam) : new Date();
    const dateStr = format(date, 'yyyy-MM-dd');

    // Check if session already exists
    const { data: existing, error: existingError } = await supabase
      .from('reschedule_sessions')
      .select('*')
      .eq('session_date', dateStr)
      .single();

    if (existingError && existingError.code !== 'PGRST116') {
      return NextResponse.json({ error: existingError.message }, { status: 500 });
    }

    let data;
    let error;

    if (existing) {
      // Update existing session
      const result = await supabase
        .from('reschedule_sessions')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select()
        .single();
      data = result.data;
      error = result.error;
    } else {
      // Create new session
      const result = await supabase
        .from('reschedule_sessions')
        .insert({
          session_date: dateStr,
          completed_at: new Date().toISOString()
        })
        .select()
        .single();
      data = result.data;
      error = result.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as RescheduleSession);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
