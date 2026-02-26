import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sendEmail, emailWrapper } from '@/lib/email';
import { format, startOfDay, endOfDay } from 'date-fns';
import type { Task } from '@/lib/database.types';

// POST /api/email/reschedule - Send 5pm reschedule reminder email
export async function POST(request: NextRequest) {
  try {
    // Verify job secret
    const authHeader = request.headers.get('authorization');
    const expectedSecret = process.env.JOB_SECRET;
    
    if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userEmail = process.env.USER_EMAIL;
    if (!userEmail) {
      return NextResponse.json({ error: 'USER_EMAIL not configured' }, { status: 500 });
    }

    const today = new Date();
    const dateStr = format(today, 'MMMM d, yyyy');
    const dayStart = startOfDay(today);
    const dayEnd = endOfDay(today);

    // Fetch unfinished tasks for today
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

    const tasks = unfinishedTasks as Task[];

    if (tasks.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: 'No unfinished tasks to reschedule',
        skipped: true
      });
    }

    // Build email content
    const content = `
      <h2 style="color: #1F2937; margin-top: 0;">Time to Reschedule</h2>
      <p style="color: #4B5563;">
        You have <strong>${tasks.length} unfinished task${tasks.length !== 1 ? 's' : ''}</strong> 
        scheduled for today that ${tasks.length !== 1 ? 'are' : 'is'} not yet complete.
      </p>

      <div style="background: #FFF7ED; border: 1px solid #FDBA74; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <h3 style="color: #9A3412; margin: 0 0 12px 0;">Unfinished Tasks</h3>
        ${tasks.map(t => `
          <div style="background: white; padding: 10px 12px; border-radius: 6px; margin-bottom: 8px;">
            <span style="font-weight: 500;">${t.title}</span>
            <span style="color: #6B7280; font-size: 13px;"> - ${format(new Date(t.scheduled_start), 'h:mm a')}</span>
          </div>
        `).join('')}
      </div>

      <p style="color: #4B5563;">
        Please open the Work Task app to reschedule these tasks for tomorrow or a later date.
      </p>

      <div style="text-align: center; margin-top: 24px;">
        <p style="background: linear-gradient(135deg, #F97316 0%, #EA580C 100%); color: white; padding: 12px 24px; border-radius: 8px; display: inline-block; font-weight: 600;">
          Open Work Task to Reschedule
        </p>
      </div>

      <p style="color: #9CA3AF; font-size: 13px; text-align: center; margin-top: 24px;">
        If you don't complete rescheduling, you'll receive a reminder at 7:00 PM.
      </p>
    `;

    // Send email
    const result = await sendEmail({
      to: userEmail,
      subject: `Work Task — Reschedule unfinished tasks (${tasks.length})`,
      html: emailWrapper(content)
    });

    // Log the email
    await supabase.from('email_log').insert({
      email_type: 'RESCHEDULE_5PM',
      success: result.success,
      provider_message_id: result.messageId || null,
      error_message: result.error || null
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      messageId: result.messageId,
      unfinishedCount: tasks.length
    });
  } catch (error) {
    console.error('Reschedule email error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
