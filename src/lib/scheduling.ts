// Scheduling validation utilities
import { format, addMinutes, isBefore } from 'date-fns';
import type { Task, BreakBlock, Settings, TimeSlot, TaskWithDerivedState } from './database.types';

const TIMEZONE = 'America/New_York';

/**
 * Parse a time string (HH:MM) to minutes since midnight
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to time string (HH:MM)
 */
export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Get the end time of a task/block given start time and duration
 */
export function getEndTime(startTime: string, durationMinutes: number): string {
  const startMinutes = timeToMinutes(startTime);
  return minutesToTime(startMinutes + durationMinutes);
}

/**
 * Check if a time slot is within work hours
 */
export function isWithinWorkHours(
  startTime: string,
  endTime: string,
  settings: Settings
): boolean {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const workStartMinutes = timeToMinutes(settings.work_start_time);
  const workEndMinutes = timeToMinutes(settings.work_end_time);

  return startMinutes >= workStartMinutes && endMinutes <= workEndMinutes;
}

/**
 * Check if two time intervals overlap
 */
export function doIntervalsOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);

  return s1 < e2 && s2 < e1;
}

/**
 * Check if a task overlaps with any break blocks
 */
export function overlapsWithBreaks(
  taskStartTime: string,
  taskDuration: number,
  breakBlocks: BreakBlock[]
): BreakBlock | null {
  const taskEndTime = getEndTime(taskStartTime, taskDuration);

  for (const block of breakBlocks) {
    if (!block.enabled) continue;
    
    const blockEndTime = getEndTime(block.start_time, block.duration_minutes);
    
    if (doIntervalsOverlap(taskStartTime, taskEndTime, block.start_time, blockEndTime)) {
      return block;
    }
  }

  return null;
}

/**
 * Check if a task overlaps with any existing tasks
 */
export function overlapsWithTasks(
  taskStartTime: string,
  taskDuration: number,
  taskDate: Date,
  existingTasks: Task[],
  excludeTaskId?: string
): Task | null {
  const taskEndTime = getEndTime(taskStartTime, taskDuration);
  const taskDateStr = format(taskDate, 'yyyy-MM-dd');

  for (const existing of existingTasks) {
    if (excludeTaskId && existing.id === excludeTaskId) continue;
    if (existing.is_quick_task) continue;
    if (existing.status === 'Completed') continue;

    const existingDate = format(new Date(existing.scheduled_start), 'yyyy-MM-dd');
    if (existingDate !== taskDateStr) continue;

    const existingStartTime = format(new Date(existing.scheduled_start), 'HH:mm');
    const existingEndTime = getEndTime(existingStartTime, existing.duration_minutes);

    if (doIntervalsOverlap(taskStartTime, taskEndTime, existingStartTime, existingEndTime)) {
      return existing;
    }
  }

  return null;
}

/**
 * Validate task scheduling constraints
 */
export interface ValidationResult {
  valid: boolean;
  error?: string;
  conflictingTask?: Task;
  conflictingBreak?: BreakBlock;
}

export function validateTaskScheduling(
  startTime: string,
  duration: number,
  date: Date,
  settings: Settings,
  breakBlocks: BreakBlock[],
  existingTasks: Task[],
  excludeTaskId?: string
): ValidationResult {
  // Check duration is valid (30 or 60 minutes)
  if (duration !== 30 && duration !== 60) {
    return { valid: false, error: 'Duration must be 30 or 60 minutes' };
  }

  const endTime = getEndTime(startTime, duration);

  // Check within work hours
  if (!isWithinWorkHours(startTime, endTime, settings)) {
    return { 
      valid: false, 
      error: `Task must be scheduled within work hours (${settings.work_start_time} - ${settings.work_end_time})` 
    };
  }

  // Check break overlaps
  const overlappingBreak = overlapsWithBreaks(startTime, duration, breakBlocks);
  if (overlappingBreak) {
    return { 
      valid: false, 
      error: `Task overlaps with break block at ${overlappingBreak.start_time}`,
      conflictingBreak: overlappingBreak
    };
  }

  // Check task overlaps
  const overlappingTask = overlapsWithTasks(startTime, duration, date, existingTasks, excludeTaskId);
  if (overlappingTask) {
    return { 
      valid: false, 
      error: `Task overlaps with "${overlappingTask.title}" at ${format(new Date(overlappingTask.scheduled_start), 'HH:mm')}`,
      conflictingTask: overlappingTask
    };
  }

  return { valid: true };
}

/**
 * Generate available time slots for a given day
 */
export function generateTimeSlots(
  date: Date,
  settings: Settings,
  breakBlocks: BreakBlock[],
  existingTasks: Task[]
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const workStart = timeToMinutes(settings.work_start_time);
  const workEnd = timeToMinutes(settings.work_end_time);
  const dateStr = format(date, 'yyyy-MM-dd');

  // Generate 30-minute slots
  for (let minutes = workStart; minutes < workEnd; minutes += 30) {
    const slotStart = minutesToTime(minutes);
    const slotEnd = minutesToTime(minutes + 30);

    // Check if slot is a break
    const breakBlock = overlapsWithBreaks(slotStart, 30, breakBlocks);
    const isBreak = breakBlock !== null;

    // Check if slot has a task
    const tasksForDay = existingTasks.filter(t => {
      const taskDate = format(new Date(t.scheduled_start), 'yyyy-MM-dd');
      return taskDate === dateStr && !t.is_quick_task;
    });

    const taskInSlot = tasksForDay.find(t => {
      const taskStart = format(new Date(t.scheduled_start), 'HH:mm');
      const taskEnd = getEndTime(taskStart, t.duration_minutes);
      return doIntervalsOverlap(slotStart, slotEnd, taskStart, taskEnd);
    });

    slots.push({
      start: slotStart,
      end: slotEnd,
      isAvailable: !isBreak && !taskInSlot,
      isBreak,
      task: taskInSlot
    });
  }

  return slots;
}

/**
 * Count quick tasks for validation (max 3 allowed)
 */
export function countQuickTasks(tasks: Task[]): number {
  return tasks.filter(t => t.is_quick_task && t.status === 'Pending').length;
}

/**
 * Add derived state to a task (overdue, missed schedule)
 */
export function addDerivedState(task: Task, now: Date = new Date()): TaskWithDerivedState {
  const scheduledEnd = new Date(task.scheduled_start);
  scheduledEnd.setMinutes(scheduledEnd.getMinutes() + task.duration_minutes);

  let isOverdue = false;
  let isMissedSchedule = false;

  if (task.status !== 'Completed') {
    // Overdue: due date has passed
    if (task.due_at && isBefore(new Date(task.due_at), now)) {
      isOverdue = true;
    }

    // Missed schedule: scheduled end time has passed
    if (isBefore(scheduledEnd, now)) {
      isMissedSchedule = true;
    }
  }

  return {
    ...task,
    isOverdue,
    isMissedSchedule,
    scheduledEnd: scheduledEnd.toISOString()
  };
}

/**
 * Sort tasks for Today view: Overdue → Missed → Today → Quick
 */
export function sortTasksForTodayView(tasks: TaskWithDerivedState[]): {
  overdue: TaskWithDerivedState[];
  missed: TaskWithDerivedState[];
  today: TaskWithDerivedState[];
  quick: TaskWithDerivedState[];
} {
  const overdue = tasks.filter(t => t.isOverdue && t.status === 'Pending');
  const missed = tasks.filter(t => t.isMissedSchedule && !t.isOverdue && t.status === 'Pending');
  const today = tasks.filter(t => !t.isOverdue && !t.isMissedSchedule && !t.is_quick_task && t.status === 'Pending');
  const quick = tasks.filter(t => t.is_quick_task && t.status === 'Pending');

  // Sort by scheduled time
  const byScheduledTime = (a: TaskWithDerivedState, b: TaskWithDerivedState) => 
    new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime();

  return {
    overdue: overdue.sort(byScheduledTime),
    missed: missed.sort(byScheduledTime),
    today: today.sort(byScheduledTime),
    quick: quick.sort(byScheduledTime)
  };
}

/**
 * Find available slots for a new task
 */
export function findAvailableSlots(
  date: Date,
  duration: 30 | 60,
  settings: Settings,
  breakBlocks: BreakBlock[],
  existingTasks: Task[]
): string[] {
  const availableSlots: string[] = [];
  const workStart = timeToMinutes(settings.work_start_time);
  const workEnd = timeToMinutes(settings.work_end_time);

  for (let minutes = workStart; minutes <= workEnd - duration; minutes += 30) {
    const slotStart = minutesToTime(minutes);
    const validation = validateTaskScheduling(
      slotStart,
      duration,
      date,
      settings,
      breakBlocks,
      existingTasks
    );

    if (validation.valid) {
      availableSlots.push(slotStart);
    }
  }

  return availableSlots;
}

/**
 * Check if a day is fully booked
 */
export function isDayFullyBooked(
  date: Date,
  duration: 30 | 60,
  settings: Settings,
  breakBlocks: BreakBlock[],
  existingTasks: Task[]
): boolean {
  const availableSlots = findAvailableSlots(date, duration, settings, breakBlocks, existingTasks);
  return availableSlots.length === 0;
}
