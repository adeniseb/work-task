'use client';

import React from 'react';
import type { TaskWithDerivedState } from '@/lib/database.types';
import { TaskCard } from './TaskCard';
import { AlertCircle, AlertTriangle, Clock, Zap } from 'lucide-react';

interface TaskListProps {
  overdue: TaskWithDerivedState[];
  missed: TaskWithDerivedState[];
  today: TaskWithDerivedState[];
  quick: TaskWithDerivedState[];
  use12HourFormat?: boolean;
  onMarkDone: (id: string) => void;
  onEdit: (task: TaskWithDerivedState) => void;
  onDelete: (id: string) => void;
}

interface SectionProps {
  title: string;
  icon: React.ReactNode;
  tasks: TaskWithDerivedState[];
  use12HourFormat?: boolean;
  onMarkDone: (id: string) => void;
  onEdit: (task: TaskWithDerivedState) => void;
  onDelete: (id: string) => void;
  emptyMessage?: string;
  bgColor?: string;
  darkBgColor?: string;
}

function TaskSection({ title, icon, tasks, use12HourFormat = true, onMarkDone, onEdit, onDelete, emptyMessage, bgColor, darkBgColor }: SectionProps) {
  if (tasks.length === 0 && !emptyMessage) return null;
  
  return (
    <div className={`p-4 rounded-xl ${bgColor || 'bg-gray-50'} ${darkBgColor || 'dark:bg-gray-800'}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">
          {title}
          {tasks.length > 0 && <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">({tasks.length})</span>}
        </h2>
      </div>
      
      {tasks.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 italic">{emptyMessage}</p>
      ) : (
        <div className="space-y-2">
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              use12HourFormat={use12HourFormat}
              onMarkDone={onMarkDone}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TaskList({ overdue, missed, today, quick, use12HourFormat = true, onMarkDone, onEdit, onDelete }: TaskListProps) {
  return (
    <div className="space-y-4">
      {/* Overdue tasks */}
      <TaskSection
        title="Overdue"
        icon={<AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400" />}
        tasks={overdue}
        use12HourFormat={use12HourFormat}
        onMarkDone={onMarkDone}
        onEdit={onEdit}
        onDelete={onDelete}
        bgColor="bg-red-50"
        darkBgColor="dark:bg-red-900/40"
      />
      
      {/* Missed schedule tasks */}
      <TaskSection
        title="Missed Schedule"
        icon={<AlertTriangle className="w-5 h-5 text-orange-500 dark:text-orange-400" />}
        tasks={missed}
        use12HourFormat={use12HourFormat}
        onMarkDone={onMarkDone}
        onEdit={onEdit}
        onDelete={onDelete}
        bgColor="bg-orange-50"
        darkBgColor="dark:bg-orange-900/40"
      />
      
      {/* Today's scheduled tasks */}
      <TaskSection
        title="Today's Schedule"
        icon={<Clock className="w-5 h-5 text-blue-500 dark:text-blue-400" />}
        tasks={today}
        use12HourFormat={use12HourFormat}
        onMarkDone={onMarkDone}
        onEdit={onEdit}
        onDelete={onDelete}
        emptyMessage="No tasks scheduled for today"
        bgColor="bg-blue-50"
        darkBgColor="dark:bg-blue-900/40"
      />
      
      {/* Quick tasks */}
      <TaskSection
        title="Quick Tasks"
        icon={<Zap className="w-5 h-5 text-purple-500 dark:text-purple-400" />}
        tasks={quick}
        use12HourFormat={use12HourFormat}
        onMarkDone={onMarkDone}
        onEdit={onEdit}
        onDelete={onDelete}
        emptyMessage="No quick tasks (max 3 allowed)"
        bgColor="bg-purple-50"
        darkBgColor="dark:bg-purple-900/40"
      />
    </div>
  );
}
