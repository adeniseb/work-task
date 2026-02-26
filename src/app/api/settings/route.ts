import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { Settings, UpdateSettingsRequest } from '@/lib/database.types';

// GET /api/settings - Get current settings
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .single();

    if (error) {
      // If no settings exist, return defaults
      if (error.code === 'PGRST116') {
        return NextResponse.json({
          id: 'default',
          work_start_time: '09:00',
          work_end_time: '17:00',
          timezone: 'America/New_York',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Settings);
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Settings);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/settings - Update settings
export async function PATCH(request: NextRequest) {
  try {
    const body: UpdateSettingsRequest = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.work_start_time !== undefined) {
      // Validate time format (HH:MM)
      if (!/^\d{2}:\d{2}$/.test(body.work_start_time)) {
        return NextResponse.json(
          { error: 'work_start_time must be in HH:MM format' },
          { status: 400 }
        );
      }
      updates.work_start_time = body.work_start_time;
    }

    if (body.work_end_time !== undefined) {
      if (!/^\d{2}:\d{2}$/.test(body.work_end_time)) {
        return NextResponse.json(
          { error: 'work_end_time must be in HH:MM format' },
          { status: 400 }
        );
      }
      updates.work_end_time = body.work_end_time;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    // Get the settings ID first
    const { data: existing, error: fetchError } = await supabase
      .from('settings')
      .select('id')
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    let data;
    let error;

    if (existing) {
      // Update existing settings
      const result = await supabase
        .from('settings')
        .update(updates)
        .eq('id', existing.id)
        .select()
        .single();
      data = result.data;
      error = result.error;
    } else {
      // Insert new settings
      const result = await supabase
        .from('settings')
        .insert({
          work_start_time: body.work_start_time || '09:00',
          work_end_time: body.work_end_time || '17:00',
          timezone: 'America/New_York'
        })
        .select()
        .single();
      data = result.data;
      error = result.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data as Settings);
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
