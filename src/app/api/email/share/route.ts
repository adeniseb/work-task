import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sendEmail, emailWrapper, priorityBadge } from '@/lib/email';
import { format } from 'date-fns';
import type { Task } from '@/lib/database.types';

// POST /api/email/share - Share a task via email
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { taskId, recipientEmail } = body;

    if (!taskId || !recipientEmail) {
      return NextResponse.json(
        { error: 'Missing required fields: taskId, recipientEmail' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    // Fetch the task
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single();

    if (taskError) {
      if (taskError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Task not found' }, { status: 404 });
      }
      return NextResponse.json({ error: taskError.message }, { status: 500 });
    }

    const t = task as Task;
    const startTime = format(new Date(t.scheduled_start), 'EEEE, MMMM d, yyyy h:mm a');
    const endDate = new Date(t.scheduled_start);
    endDate.setMinutes(endDate.getMinutes() + t.duration_minutes);
    const endTime = format(endDate, 'h:mm a');

    // Build email content
    const content = `
      <h2 style="color: #1F2937; margin-top: 0;">Shared Task</h2>
      <p style="color: #6B7280;">Someone has shared a task with you:</p>

      <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <h3 style="color: #1F2937; margin: 0 0 16px 0; font-size: 20px;">${t.title}</h3>
        
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6B7280; width: 120px;">Scheduled:</td>
            <td style="padding: 8px 0; color: #1F2937; font-weight: 500;">
              ${startTime} - ${endTime}
            </td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6B7280;">Duration:</td>
            <td style="padding: 8px 0; color: #1F2937;">${t.duration_minutes} minutes</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6B7280;">Priority:</td>
            <td style="padding: 8px 0;">${priorityBadge(t.priority)}</td>
          </tr>
          ${t.due_at ? `
          <tr>
            <td style="padding: 8px 0; color: #6B7280;">Due Date:</td>
            <td style="padding: 8px 0; color: #1F2937;">${format(new Date(t.due_at), 'MMMM d, yyyy h:mm a')}</td>
          </tr>
          ` : ''}
          ${t.notes ? `
          <tr>
            <td style="padding: 8px 0; color: #6B7280; vertical-align: top;">Notes:</td>
            <td style="padding: 8px 0; color: #1F2937;">${t.notes}</td>
          </tr>
          ` : ''}
        </table>
      </div>

      <p style="color: #9CA3AF; font-size: 13px; text-align: center;">
        Shared via Work Task
      </p>
    `;

    // Send email
    const result = await sendEmail({
      to: recipientEmail,
      subject: `Task: ${t.title}`,
      html: emailWrapper(content)
    });

    // Update task with share info
    await supabase
      .from('tasks')
      .update({
        last_shared_to_email: recipientEmail,
        last_shared_at: new Date().toISOString()
      })
      .eq('id', taskId);

    // Log the email
    await supabase.from('email_log').insert({
      email_type: 'SHARE_TASK',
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
      sharedTo: recipientEmail
    });
  } catch (error) {
    console.error('Share email error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
