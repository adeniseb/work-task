import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { Task, UpdateTaskRequest } from '@/lib/database.types';

interface Params {
  params: Promise<{ id: string }>;
}

// GET /api/tasks/[id] - Get a single task
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Task not found' }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Task);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/tasks/[id] - Update a task
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body: UpdateTaskRequest = await request.json();

    // Build update object with only provided fields
    const updates: Record<string, unknown> = {};

    if (body.title !== undefined) updates.title = body.title;
    if (body.scheduled_start !== undefined) updates.scheduled_start = body.scheduled_start;
    if (body.duration_minutes !== undefined) {
      if (body.duration_minutes !== 30 && body.duration_minutes !== 60) {
        return NextResponse.json(
          { error: 'Duration must be 30 or 60 minutes' },
          { status: 400 }
        );
      }
      updates.duration_minutes = body.duration_minutes;
    }
    if (body.priority !== undefined) {
      if (!['High', 'Medium', 'Low'].includes(body.priority)) {
        return NextResponse.json(
          { error: 'Priority must be High, Medium, or Low' },
          { status: 400 }
        );
      }
      updates.priority = body.priority;
    }
    if (body.due_at !== undefined) updates.due_at = body.due_at;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.is_quick_task !== undefined) updates.is_quick_task = body.is_quick_task;
    if (body.status !== undefined) {
      updates.status = body.status;
      if (body.status === 'Completed') {
        updates.completed_at = new Date().toISOString();
      } else {
        updates.completed_at = null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Task not found' }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Task);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/tasks/[id] - Delete a task
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
