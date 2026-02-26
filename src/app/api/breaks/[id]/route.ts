import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { BreakBlock, UpdateBreakBlockRequest } from '@/lib/database.types';

interface Params {
  params: Promise<{ id: string }>;
}

// GET /api/breaks/[id] - Get a single break block
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const { data, error } = await supabase
      .from('break_blocks')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Break block not found' }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as BreakBlock);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/breaks/[id] - Update a break block
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body: UpdateBreakBlockRequest = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.start_time !== undefined) {
      if (!/^\d{2}:\d{2}$/.test(body.start_time)) {
        return NextResponse.json(
          { error: 'start_time must be in HH:MM format' },
          { status: 400 }
        );
      }
      updates.start_time = body.start_time;
    }

    if (body.duration_minutes !== undefined) {
      if (body.duration_minutes % 30 !== 0 || body.duration_minutes <= 0) {
        return NextResponse.json(
          { error: 'duration_minutes must be a positive multiple of 30' },
          { status: 400 }
        );
      }
      updates.duration_minutes = body.duration_minutes;
    }

    if (body.enabled !== undefined) {
      updates.enabled = body.enabled;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('break_blocks')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Break block not found' }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as BreakBlock);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/breaks/[id] - Delete a break block
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const { error } = await supabase
      .from('break_blocks')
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
