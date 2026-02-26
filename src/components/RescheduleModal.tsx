'use client';

import React, { useState } from 'react';
import { format, startOfDay, endOfDay } from 'date-fns';
import { X, ArrowRight, Calendar, Clock, Check } from 'lucide-react';
import type { Task, Settings, BreakBlock } from '@/lib/database.types';
import { findAvailableSlots } from '@/lib/scheduling';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  unfinishedTasks: Task[];
  settings: Settings | null;
  breakBlocks: BreakBlock[];
  allTasks: Task[];
  onRescheduleTask: (taskId: string, newDate: string, newTime: string) => Promise<void>;
  onCompleteSession: () => Promise<void>;
}

type RescheduleDecision = 'move' | 'keep' | null;

interface TaskDecision {
  taskId: string;
  decision: RescheduleDecision;
  newDate?: string;
  newTime?: string;
}

export function RescheduleModal({
  isOpen,
  onClose,
  unfinishedTasks,
  settings,
  breakBlocks,
  allTasks,
  onRescheduleTask,
  onCompleteSession
}: RescheduleModalProps) {
  const [decisions, setDecisions] = useState<Map<string, TaskDecision>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);

  const currentTask = unfinishedTasks[currentTaskIndex];
  const currentDecision = decisions.get(currentTask?.id);

  // Get available slots for tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [selectedDate, setSelectedDate] = useState(format(tomorrow, 'yyyy-MM-dd'));

  const availableSlots = settings && currentTask
    ? findAvailableSlots(
        new Date(selectedDate),
        currentTask.duration_minutes,
        settings,
        breakBlocks,
        allTasks
      )
    : [];

  const handleDecision = (decision: RescheduleDecision, newDate?: string, newTime?: string) => {
    if (!currentTask) return;

    const newDecision: TaskDecision = {
      taskId: currentTask.id,
      decision,
      newDate,
      newTime
    };

    setDecisions(prev => {
      const updated = new Map(prev);
      updated.set(currentTask.id, newDecision);
      return updated;
    });
  };

  const handleNext = () => {
    if (currentTaskIndex < unfinishedTasks.length - 1) {
      setCurrentTaskIndex(prev => prev + 1);
      setSelectedDate(format(tomorrow, 'yyyy-MM-dd'));
    }
  };

  const handlePrevious = () => {
    if (currentTaskIndex > 0) {
      setCurrentTaskIndex(prev => prev - 1);
    }
  };

  const allDecisionsMade = unfinishedTasks.every(task => decisions.has(task.id));

  const handleComplete = async () => {
    if (!allDecisionsMade) {
      setError('Please make a decision for all tasks');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Apply all move decisions
      for (const [taskId, decision] of decisions) {
        if (decision.decision === 'move' && decision.newDate && decision.newTime) {
          await onRescheduleTask(taskId, decision.newDate, decision.newTime);
        }
      }

      // Mark session as complete
      await onCompleteSession();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete reschedule');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-orange-50">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Reschedule Tasks</h2>
            <p className="text-sm text-gray-600">
              {unfinishedTasks.length} unfinished task{unfinishedTasks.length !== 1 ? 's' : ''} from today
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {unfinishedTasks.length === 0 ? (
          <div className="p-8 text-center">
            <Check className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <h3 className="font-medium text-gray-900 mb-2">All Done!</h3>
            <p className="text-gray-600">No unfinished tasks to reschedule.</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Progress indicator */}
            <div className="px-4 pt-4">
              <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                <span>Task {currentTaskIndex + 1} of {unfinishedTasks.length}</span>
                <span>{decisions.size} decision{decisions.size !== 1 ? 's' : ''} made</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${(decisions.size / unfinishedTasks.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Current task card */}
            {currentTask && (
              <div className="p-4">
                {error && (
                  <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div className="p-4 bg-gray-50 rounded-lg mb-4">
                  <h3 className="font-medium text-gray-900 mb-1">{currentTask.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span>
                      {format(new Date(currentTask.scheduled_start), 'h:mm a')} - {currentTask.duration_minutes}min
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      currentTask.priority === 'High' ? 'bg-red-100 text-red-800' :
                      currentTask.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {currentTask.priority}
                    </span>
                  </div>
                </div>

                {/* Decision options */}
                <div className="space-y-3">
                  {/* Keep as is option */}
                  <button
                    onClick={() => handleDecision('keep')}
                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                      currentDecision?.decision === 'keep'
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-200 hover:border-orange-300'
                    }`}
                  >
                    <div className="font-medium text-gray-900">Keep as Overdue/Missed</div>
                    <div className="text-sm text-gray-500">
                      Leave task on today's schedule (will show as overdue)
                    </div>
                  </button>

                  {/* Move to another day option */}
                  <div className={`p-3 rounded-lg border transition-colors ${
                    currentDecision?.decision === 'move'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200'
                  }`}>
                    <div className="font-medium text-gray-900 mb-2">Move to Another Day</div>
                    
                    <div className="space-y-2">
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">
                          <Calendar className="w-4 h-4 inline mr-1" />
                          New Date
                        </label>
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          min={format(tomorrow, 'yyyy-MM-dd')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">
                          <Clock className="w-4 h-4 inline mr-1" />
                          New Time Slot
                        </label>
                        {availableSlots.length === 0 ? (
                          <p className="text-sm text-orange-600 p-2 bg-orange-50 rounded">
                            No available slots on this date
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {availableSlots.slice(0, 8).map(slot => (
                              <button
                                key={slot}
                                onClick={() => handleDecision('move', selectedDate, slot)}
                                className={`px-3 py-1.5 rounded border text-sm transition-colors ${
                                  currentDecision?.decision === 'move' && currentDecision.newTime === slot
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                                }`}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Navigation */}
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={handlePrevious}
                    disabled={currentTaskIndex === 0}
                    className="flex-1 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Previous
                  </button>
                  {currentTaskIndex < unfinishedTasks.length - 1 ? (
                    <button
                      onClick={handleNext}
                      disabled={!decisions.has(currentTask.id)}
                      className="flex-1 py-2 text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      Next <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleComplete}
                      disabled={!allDecisionsMade || loading}
                      className="flex-1 py-2 text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <Check className="w-4 h-4" />
                      {loading ? 'Completing...' : 'Complete Reschedule'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
