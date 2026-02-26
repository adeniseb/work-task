import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { BreakBlock, CreateBreakBlockRequest } from '@/lib/database.types';

// GET /api/breaks - List all break blocks
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('break_blocks')
      .select('*')
      .order('start_time', { ascending: true });

    if (error) {
      console.error('Error fetching break blocks:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as BreakBlock[]);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/breaks - Create a new break block
export async function POST(request: NextRequest) {
  try {
    const body: CreateBreakBlockRequest = await request.json();

    // Validate required fields
    if (!body.start_time || !body.duration_minutes) {
      return NextResponse.json(
        { error: 'Missing required fields: start_time, duration_minutes' },
        { status: 400 }
      );
    }

    // Validate time format
    if (!/^\d{2}:\d{2}$/.test(body.start_time)) {
      return NextResponse.json(
        { error: 'start_time must be in HH:MM format' },
        { status: 400 }
      );
    }

    // Validate duration (must be multiple of 30)
    if (body.duration_minutes % 30 !== 0 || body.duration_minutes <= 0) {
      return NextResponse.json(
        { error: 'duration_minutes must be a positive multiple of 30' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('break_blocks')
      .insert({
        start_time: body.start_time,
        duration_minutes: body.duration_minutes,
        enabled: body.enabled ?? true
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating break block:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as BreakBlock, { status: 201 });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
