import { Resend } from 'resend';

// Initialize Resend client
const resend = new Resend(process.env.RESEND_API_KEY);

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    
    const { data, error } = await resend.emails.send({
      from: `Work Task <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      html: options.html
    });

    if (error) {
      console.error('Resend error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error('Email send error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Email template helpers
export function priorityBadge(priority: string): string {
  const colors: Record<string, string> = {
    High: 'background-color: #FEE2E2; color: #991B1B;',
    Medium: 'background-color: #FEF3C7; color: #92400E;',
    Low: 'background-color: #DBEAFE; color: #1E40AF;'
  };
  return `<span style="padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; ${colors[priority] || ''}">${priority}</span>`;
}

export function statusBadge(type: 'overdue' | 'missed' | 'due_today'): string {
  const styles: Record<string, string> = {
    overdue: 'background-color: #EF4444; color: white;',
    missed: 'background-color: #F97316; color: white;',
    due_today: 'background-color: #3B82F6; color: white;'
  };
  const labels: Record<string, string> = {
    overdue: 'OVERDUE',
    missed: 'MISSED',
    due_today: 'DUE TODAY'
  };
  return `<span style="padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; ${styles[type]}">${labels[type]}</span>`;
}

export function emailWrapper(content: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1F2937; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); color: white; padding: 20px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">Work Task</h1>
      </div>
      <div style="background: white; padding: 24px; border: 1px solid #E5E7EB; border-top: none; border-radius: 0 0 12px 12px;">
        ${content}
      </div>
      <div style="text-align: center; padding: 16px; color: #6B7280; font-size: 12px;">
        <p>This email was sent by Work Task. You're receiving this because you're the account owner.</p>
      </div>
    </body>
    </html>
  `;
}
