import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { checkForDuplicates } from '@/lib/dedupe';
import { addDays, subDays, format } from 'date-fns';
import type { Task } from '@/lib/database.types';

// POST /api/tasks/check-duplicate - Check for potential duplicate tasks
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, exclude_task_id } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Fetch tasks from the last 30 days to next 30 days (as per PRD)
    const now = new Date();
    const startDate = subDays(now, 30);
    const endDate = addDays(now, 30);

    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .gte('scheduled_start', startDate.toISOString())
      .lte('scheduled_start', endDate.toISOString());

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const result = checkForDuplicates(title, tasks as Task[], exclude_task_id);

    return NextResponse.json({
      isDuplicate: result.isDuplicate,
      matchingTasks: result.matchingTasks.map(t => ({
        id: t.id,
        title: t.title,
        scheduled_start: t.scheduled_start
      })),
      message: result.message
    });
  } catch (error) {
    console.error('Dedupe check error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
