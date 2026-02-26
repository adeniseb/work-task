import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sendEmail, emailWrapper } from '@/lib/email';
import { format } from 'date-fns';

// POST /api/email/nag - Send 7pm nag email if reschedule not completed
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
    const todayStr = format(today, 'yyyy-MM-dd');

    // Check if reschedule session was completed today
    const { data: session, error: sessionError } = await supabase
      .from('reschedule_sessions')
      .select('*')
      .eq('session_date', todayStr)
      .single();

    if (sessionError && sessionError.code !== 'PGRST116') {
      return NextResponse.json({ error: sessionError.message }, { status: 500 });
    }

    // If session exists and is completed, skip the nag email
    if (session && session.completed_at) {
      return NextResponse.json({ 
        success: true, 
        message: 'Reschedule session already completed',
        skipped: true
      });
    }

    // Build nag email content
    const content = `
      <h2 style="color: #DC2626; margin-top: 0;">⚠️ Don't Forget to Reschedule!</h2>
      
      <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
        <p style="color: #991B1B; font-size: 16px; margin: 0;">
          You haven't completed rescheduling today's unfinished tasks.
        </p>
      </div>

      <p style="color: #4B5563;">
        Your unfinished tasks will remain marked as <strong>missed</strong> until you reschedule them 
        or mark them as done.
      </p>

      <p style="color: #4B5563;">
        Taking a moment to reschedule now will help you start tomorrow with a clear plan.
      </p>

      <div style="text-align: center; margin-top: 24px;">
        <p style="background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%); color: white; padding: 12px 24px; border-radius: 8px; display: inline-block; font-weight: 600;">
          Open Work Task Now
        </p>
      </div>

      <p style="color: #9CA3AF; font-size: 13px; text-align: center; margin-top: 24px;">
        This is your final reminder for today.
      </p>
    `;

    // Send email
    const result = await sendEmail({
      to: userEmail,
      subject: `Work Task — Don't forget to reschedule!`,
      html: emailWrapper(content)
    });

    // Log the email
    await supabase.from('email_log').insert({
      email_type: 'NAG_7PM',
      success: result.success,
      provider_message_id: result.messageId || null,
      error_message: result.error || null
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      messageId: result.messageId
    });
  } catch (error) {
    console.error('Nag email error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
