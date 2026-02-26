'use client';

import React, { useState } from 'react';
import { format, addDays } from 'date-fns';
import { X, Clock, AlertCircle, Zap } from 'lucide-react';
import type { Priority, Settings, BreakBlock, Task } from '@/lib/database.types';
import { findAvailableSlots } from '@/lib/scheduling';

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (task: {
    title: string;
    scheduled_start: string;
    duration_minutes: 30 | 60;
    priority: Priority;
    due_at?: string;
    notes?: string;
    is_quick_task: boolean;
  }) => Promise<void>;
  settings: Settings | null;
  breakBlocks: BreakBlock[];
  existingTasks: Task[];
  quickTaskCount: number;
  editingTask?: Task | null;
}

export function AddTaskModal({
  isOpen,
  onClose,
  onSubmit,
  settings,
  breakBlocks,
  existingTasks,
  quickTaskCount,
  editingTask
}: AddTaskModalProps) {
  const [title, setTitle] = useState(editingTask?.title || '');
  const [date, setDate] = useState(
    editingTask ? format(new Date(editingTask.scheduled_start), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')
  );
  const [time, setTime] = useState(
    editingTask ? format(new Date(editingTask.scheduled_start), 'HH:mm') : ''
  );
  const [duration, setDuration] = useState<30 | 60>(editingTask?.duration_minutes || 30);
  const [priority, setPriority] = useState<Priority>(editingTask?.priority || 'Medium');
  const [dueAt, setDueAt] = useState(editingTask?.due_at ? format(new Date(editingTask.due_at), "yyyy-MM-dd'T'HH:mm") : '');
  const [notes, setNotes] = useState(editingTask?.notes || '');
  const [isQuickTask, setIsQuickTask] = useState(editingTask?.is_quick_task || false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get available slots for selected date
  const availableSlots = settings ? findAvailableSlots(
    new Date(date),
    duration,
    settings,
    breakBlocks,
    existingTasks.filter(t => editingTask?.id !== t.id)
  ) : [];

  React.useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDate(format(new Date(editingTask.scheduled_start), 'yyyy-MM-dd'));
      setTime(format(new Date(editingTask.scheduled_start), 'HH:mm'));
      setDuration(editingTask.duration_minutes);
      setPriority(editingTask.priority);
      setDueAt(editingTask.due_at ? format(new Date(editingTask.due_at), "yyyy-MM-dd'T'HH:mm") : '');
      setNotes(editingTask.notes || '');
      setIsQuickTask(editingTask.is_quick_task);
    } else {
      setTitle('');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setTime('');
      setDuration(30);
      setPriority('Medium');
      setDueAt('');
      setNotes('');
      setIsQuickTask(false);
    }
    setError('');
  }, [editingTask, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    if (!isQuickTask && !time) {
      setError('Please select a time slot');
      return;
    }

    setLoading(true);

    try {
      const scheduledStart = isQuickTask
        ? new Date(`${date}T09:00:00`).toISOString()
        : new Date(`${date}T${time}:00`).toISOString();

      await onSubmit({
        title: title.trim(),
        scheduled_start: scheduledStart,
        duration_minutes: duration,
        priority,
        due_at: dueAt ? new Date(dueAt).toISOString() : undefined,
        notes: notes.trim() || undefined,
        is_quick_task: isQuickTask
      });

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {editingTask ? 'Edit Task' : 'Add New Task'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Quick Task Toggle */}
          <div className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
            <input
              type="checkbox"
              id="quickTask"
              checked={isQuickTask}
              onChange={(e) => setIsQuickTask(e.target.checked)}
              disabled={!editingTask?.is_quick_task && quickTaskCount >= 3}
              className="w-4 h-4 text-purple-600 rounded"
            />
            <label htmlFor="quickTask" className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Quick Task (no time slot)
            </label>
            {quickTaskCount >= 3 && !editingTask?.is_quick_task && (
              <span className="text-xs text-red-500">Max 3 reached</span>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="Task title"
              required
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={format(new Date(), 'yyyy-MM-dd')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>

          {/* Time Slot (only for scheduled tasks) */}
          {!isQuickTask && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                <Clock className="w-4 h-4 inline mr-1" />
                Time Slot <span className="text-red-500">*</span>
              </label>
              {availableSlots.length === 0 ? (
                <p className="text-sm text-orange-600 dark:text-orange-400 p-2 bg-orange-50 dark:bg-orange-900/30 rounded-lg">
                  No available slots for {duration} minutes on this day.
                  Try a different date or duration.
                </p>
              ) : (
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  required={!isQuickTask}
                >
                  <option value="">Select time slot...</option>
                  {availableSlots.map(slot => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Duration */}
          {!isQuickTask && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Duration <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDuration(30)}
                  className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                    duration === 30
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-blue-300'
                  }`}
                >
                  30 min
                </button>
                <button
                  type="button"
                  onClick={() => setDuration(60)}
                  className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                    duration === 60
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-blue-300'
                  }`}
                >
                  60 min
                </button>
              </div>
            </div>
          )}

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Priority <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              {(['High', 'Medium', 'Low'] as Priority[]).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                    priority === p
                      ? p === 'High' ? 'bg-red-600 text-white border-red-600'
                        : p === 'Medium' ? 'bg-yellow-500 text-white border-yellow-500'
                        : 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-gray-400'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Due Date/Time (optional)
            </label>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Add any notes..."
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 px-4 text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || (!isQuickTask && availableSlots.length === 0)}
              className="flex-1 py-2 px-4 text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-lg transition-colors"
            >
              {loading ? 'Saving...' : editingTask ? 'Update Task' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
