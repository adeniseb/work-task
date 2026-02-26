import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { Task, CreateTaskRequest, UpdateTaskRequest } from '@/lib/database.types';

// GET /api/tasks - List all tasks
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date'); // Optional: filter by date
    const status = searchParams.get('status'); // Optional: filter by status

    let query = supabase
      .from('tasks')
      .select('*')
      .order('scheduled_start', { ascending: true });

    if (date) {
      // Filter tasks for a specific date
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      query = query
        .gte('scheduled_start', startOfDay.toISOString())
        .lte('scheduled_start', endOfDay.toISOString());
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching tasks:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Task[]);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/tasks - Create a new task
export async function POST(request: NextRequest) {
  try {
    const body: CreateTaskRequest = await request.json();

    // Validate required fields
    if (!body.title || !body.scheduled_start || !body.duration_minutes || !body.priority) {
      return NextResponse.json(
        { error: 'Missing required fields: title, scheduled_start, duration_minutes, priority' },
        { status: 400 }
      );
    }

    // Validate duration
    if (body.duration_minutes !== 30 && body.duration_minutes !== 60) {
      return NextResponse.json(
        { error: 'Duration must be 30 or 60 minutes' },
        { status: 400 }
      );
    }

    // Validate priority
    if (!['High', 'Medium', 'Low'].includes(body.priority)) {
      return NextResponse.json(
        { error: 'Priority must be High, Medium, or Low' },
        { status: 400 }
      );
    }

    // Check quick task limit if creating a quick task
    if (body.is_quick_task) {
      const { data: existingQuickTasks, error: countError } = await supabase
        .from('tasks')
        .select('id')
        .eq('is_quick_task', true)
        .eq('status', 'Pending');

      if (countError) {
        return NextResponse.json({ error: countError.message }, { status: 500 });
      }

      if (existingQuickTasks && existingQuickTasks.length >= 3) {
        return NextResponse.json(
          { error: 'Maximum of 3 Quick Tasks allowed' },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        title: body.title,
        scheduled_start: body.scheduled_start,
        duration_minutes: body.duration_minutes,
        priority: body.priority,
        due_at: body.due_at || null,
        notes: body.notes || null,
        is_quick_task: body.is_quick_task || false,
        status: 'Pending'
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating task:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Task, { status: 201 });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
