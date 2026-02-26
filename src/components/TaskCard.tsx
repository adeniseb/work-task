'use client';

import React from 'react';
import { format } from 'date-fns';
import { Check, Clock, AlertTriangle, AlertCircle, Trash2, Edit } from 'lucide-react';
import type { TaskWithDerivedState } from '@/lib/database.types';

interface TaskCardProps {
  task: TaskWithDerivedState;
  use12HourFormat?: boolean;
  onMarkDone: (id: string) => void;
  onEdit: (task: TaskWithDerivedState) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, use12HourFormat = true, onMarkDone, onEdit, onDelete }: TaskCardProps) {
  const timeFormat = use12HourFormat ? 'h:mm a' : 'HH:mm';
  const startTime = format(new Date(task.scheduled_start), timeFormat);
  const endTime = format(new Date(task.scheduledEnd), timeFormat);
  
  const priorityColors = {
    High: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800',
    Low: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
  };

  const statusBadge = task.isOverdue ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-red-500 text-white rounded animate-pulse">
      <AlertCircle className="w-3 h-3" />
      OVERDUE
    </span>
  ) : task.isMissedSchedule ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-orange-500 text-white rounded">
      <AlertTriangle className="w-3 h-3" />
      MISSED
    </span>
  ) : null;

  return (
    <div className={`
      p-4 rounded-lg border shadow-sm transition-all hover:shadow-md
      ${task.status === 'Completed' ? 'bg-gray-50 dark:bg-gray-800 opacity-60' : 'bg-white dark:bg-gray-800'}
      ${task.isOverdue && task.status !== 'Completed' ? 'animate-flash-overdue' : ''}
      ${task.isOverdue ? 'border-red-300 dark:border-red-700' : task.isMissedSchedule ? 'border-orange-300 dark:border-orange-700' : 'border-gray-200 dark:border-gray-700'}
    `}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Title and badges */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className={`font-medium text-gray-900 dark:text-white ${task.status === 'Completed' ? 'line-through' : ''}`}>
              {task.title}
            </h3>
            {statusBadge}
            <span className={`px-2 py-0.5 text-xs font-medium rounded border ${priorityColors[task.priority]}`}>
              {task.priority}
            </span>
          </div>
          
          {/* Time slot */}
          {!task.is_quick_task && (
            <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
              <Clock className="w-4 h-4" />
              <span>{startTime} - {endTime}</span>
              <span className="text-gray-400 dark:text-gray-500">({task.duration_minutes}min)</span>
            </div>
          )}
          
          {/* Due date if present */}
          {task.due_at && (
            <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Due: {format(new Date(task.due_at), use12HourFormat ? 'MMM d, yyyy h:mm a' : 'MMM d, yyyy HH:mm')}
            </div>
          )}
          
          {/* Notes preview */}
          {task.notes && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">{task.notes}</p>
          )}
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-1">
          {task.status !== 'Completed' && (
            <button
              onClick={() => onMarkDone(task.id)}
              className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
              title="Mark as done"
            >
              <Check className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => onEdit(task)}
            className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Edit"
          >
            <Edit className="w-5 h-5" />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
