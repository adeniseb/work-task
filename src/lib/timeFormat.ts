// Time formatting utilities

/**
 * Convert 24-hour time string (HH:MM) to 12-hour format (h:mm AM/PM)
 */
export function formatTime12Hour(time24: string): string {
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Convert time based on user's preference
 */
export function formatTimeDisplay(time24: string, use12Hour: boolean): string {
  if (use12Hour) {
    return formatTime12Hour(time24);
  }
  return time24;
}

/**
 * Format a Date object to time string based on user's preference
 */
export function formatDateTimeDisplay(date: Date, use12Hour: boolean): string {
  if (use12Hour) {
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  }
  return date.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false 
  });
}
