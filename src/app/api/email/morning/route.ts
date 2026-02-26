import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sendEmail, emailWrapper, priorityBadge, statusBadge } from '@/lib/email';
import { format, startOfDay, endOfDay, isBefore } from 'date-fns';
import type { Task } from '@/lib/database.types';

// POST /api/email/morning - Send morning daily summary email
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

    // Fetch all pending tasks
    const { data: allTasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'Pending')
      .order('scheduled_start', { ascending: true });

    if (tasksError) {
      return NextResponse.json({ error: tasksError.message }, { status: 500 });
    }

    const tasks = allTasks as Task[];

    // Categorize tasks
    const overdueTasks = tasks.filter(t => t.due_at && isBefore(new Date(t.due_at), today));
    const missedTasks = tasks.filter(t => {
      const endTime = new Date(t.scheduled_start);
      endTime.setMinutes(endTime.getMinutes() + t.duration_minutes);
      return isBefore(endTime, today) && !overdueTasks.includes(t);
    });
    const todayTasks = tasks.filter(t => {
      const taskDate = new Date(t.scheduled_start);
      return taskDate >= dayStart && taskDate <= dayEnd && !t.is_quick_task;
    });
    const quickTasks = tasks.filter(t => t.is_quick_task);

    // Build email content
    let content = `<h2 style="color: #1F2937; margin-top: 0;">Today's Plan - ${dateStr}</h2>`;

    // Overdue section
    if (overdueTasks.length > 0) {
      content += `
        <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <h3 style="color: #991B1B; margin: 0 0 12px 0;">⚠️ Overdue (${overdueTasks.length})</h3>
          ${overdueTasks.map(t => `
            <div style="background: white; padding: 12px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid #EF4444;">
              <div style="font-weight: 600;">${t.title}</div>
              <div style="font-size: 13px; color: #6B7280; margin-top: 4px;">
                Due: ${format(new Date(t.due_at!), 'MMM d, h:mm a')} ${priorityBadge(t.priority)}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Missed schedule section
    if (missedTasks.length > 0) {
      content += `
        <div style="background: #FFF7ED; border: 1px solid #FDBA74; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <h3 style="color: #9A3412; margin: 0 0 12px 0;">⏰ Missed Schedule (${missedTasks.length})</h3>
          ${missedTasks.map(t => `
            <div style="background: white; padding: 12px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid #F97316;">
              <div style="font-weight: 600;">${t.title}</div>
              <div style="font-size: 13px; color: #6B7280; margin-top: 4px;">
                Was scheduled: ${format(new Date(t.scheduled_start), 'h:mm a')} ${priorityBadge(t.priority)}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Today's schedule section
    content += `
      <div style="background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <h3 style="color: #1E40AF; margin: 0 0 12px 0;">📅 Today's Schedule (${todayTasks.length})</h3>
        ${todayTasks.length === 0 ? '<p style="color: #6B7280; margin: 0;">No tasks scheduled for today.</p>' :
          todayTasks.map(t => {
            const startTime = format(new Date(t.scheduled_start), 'h:mm a');
            const endDate = new Date(t.scheduled_start);
            endDate.setMinutes(endDate.getMinutes() + t.duration_minutes);
            const endTime = format(endDate, 'h:mm a');
            const isDueToday = t.due_at && new Date(t.due_at) >= dayStart && new Date(t.due_at) <= dayEnd;
            
            return `
              <div style="background: white; padding: 12px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid #3B82F6;">
                <div style="font-weight: 600;">${t.title}</div>
                <div style="font-size: 13px; color: #6B7280; margin-top: 4px;">
                  ${startTime} - ${endTime} (${t.duration_minutes}min) ${priorityBadge(t.priority)} ${isDueToday ? statusBadge('due_today') : ''}
                </div>
              </div>
            `;
          }).join('')
        }
      </div>
    `;

    // Quick tasks section
    if (quickTasks.length > 0) {
      content += `
        <div style="background: #F5F3FF; border: 1px solid #C4B5FD; border-radius: 8px; padding: 16px;">
          <h3 style="color: #5B21B6; margin: 0 0 12px 0;">⚡ Quick Tasks (${quickTasks.length}/3)</h3>
          ${quickTasks.map(t => `
            <div style="background: white; padding: 12px; border-radius: 6px; margin-bottom: 8px; border-left: 4px solid #8B5CF6;">
              <div style="font-weight: 600;">${t.title}</div>
              <div style="font-size: 13px; color: #6B7280; margin-top: 4px;">
                ${priorityBadge(t.priority)}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    content += `
      <div style="margin-top: 24px; text-align: center;">
        <p style="color: #6B7280; font-size: 14px;">Have a productive day! 🚀</p>
      </div>
    `;

    // Send email
    const result = await sendEmail({
      to: userEmail,
      subject: `Work Task — Today's Plan (${dateStr})`,
      html: emailWrapper(content)
    });

    // Log the email
    await supabase.from('email_log').insert({
      email_type: 'MORNING',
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
      summary: {
        overdue: overdueTasks.length,
        missed: missedTasks.length,
        today: todayTasks.length,
        quick: quickTasks.length
      }
    });
  } catch (error) {
    console.error('Morning email error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
