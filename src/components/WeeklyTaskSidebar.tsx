'use client';

import React from 'react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { Calendar, ChevronRight } from 'lucide-react';
import type { Task } from '@/lib/database.types';

interface WeeklyTaskSidebarProps {
  tasks: Task[];
  use12HourFormat?: boolean;
  onSelectTask?: (task: Task) => void;
}

export function WeeklyTaskSidebar({ tasks, use12HourFormat = true, onSelectTask }: WeeklyTaskSidebarProps) {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const daysOfWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Group tasks by day
  const tasksByDay = daysOfWeek.map(day => {
    const dayTasks = tasks.filter(task => {
      const taskDate = new Date(task.scheduled_start);
      return isSameDay(taskDate, day);
    }).sort((a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime());
    
    return {
      date: day,
      tasks: dayTasks,
      isToday: isToday(day)
    };
  });

  const timeFormat = use12HourFormat ? 'h:mm a' : 'HH:mm';

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          <h2 className="font-semibold">This Week</h2>
        </div>
        <p className="text-xs text-blue-100 mt-1">
          {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
        </p>
      </div>

      {/* Days */}
      <div className="divide-y divide-gray-100 dark:divide-gray-700 max-h-[calc(100vh-200px)] overflow-y-auto">
        {tasksByDay.map(({ date, tasks: dayTasks, isToday: isTodayDay }) => (
          <div
            key={date.toISOString()}
            className={`p-3 ${isTodayDay ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
          >
            {/* Day header */}
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className={`font-medium ${isTodayDay ? 'text-blue-600 dark:text-blue-400' : 'text-gray-800 dark:text-gray-200'}`}>
                  {format(date, 'EEEE')}
                </span>
                <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                  {format(date, 'MMM d')}
                </span>
              </div>
              {isTodayDay && (
                <span className="text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full">
                  Today
                </span>
              )}
            </div>

            {/* Tasks for this day */}
            {dayTasks.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic pl-2">No tasks</p>
            ) : (
              <div className="space-y-1">
                {dayTasks.map(task => (
                  <div
                    key={task.id}
                    onClick={() => onSelectTask?.(task)}
                    className={`
                      flex items-center gap-2 p-2 rounded-lg cursor-pointer
                      transition-colors text-sm
                      ${task.status === 'Completed' 
                        ? 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400' 
                        : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'}
                      border border-gray-200 dark:border-gray-600
                    `}
                  >
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${task.status === 'Completed' ? 'line-through' : 'text-gray-800 dark:text-gray-200'}`}>
                        {task.title}
                      </p>
                      {!task.is_quick_task && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {format(new Date(task.scheduled_start), timeFormat)}
                        </p>
                      )}
                    </div>
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      task.priority === 'High' ? 'bg-red-500' :
                      task.priority === 'Medium' ? 'bg-yellow-500' : 'bg-blue-500'
                    }`} />
                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="p-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
          <span>Total tasks this week:</span>
          <span className="font-medium">{tasks.filter(t => {
            const taskDate = new Date(t.scheduled_start);
            return taskDate >= weekStart && taskDate <= weekEnd;
          }).length}</span>
        </div>
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-1">
          <span>Completed:</span>
          <span className="font-medium text-green-600 dark:text-green-400">{tasks.filter(t => {
            const taskDate = new Date(t.scheduled_start);
            return taskDate >= weekStart && taskDate <= weekEnd && t.status === 'Completed';
          }).length}</span>
        </div>
      </div>
    </div>
  );
}
