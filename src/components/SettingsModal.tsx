'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Clock, Coffee, Sun, Moon, LayoutPanelLeft, History } from 'lucide-react';
import type { Settings, BreakBlock, Task } from '@/lib/database.types';
import { formatTimeDisplay } from '@/lib/timeFormat';
import { format, subWeeks, startOfDay } from 'date-fns';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings | null;
  breakBlocks: BreakBlock[];
  allTasks?: Task[];
  onUpdateSettings: (updates: Partial<Settings>) => Promise<Settings | null>;
  onCreateBreakBlock: (block: { start_time: string; duration_minutes: number }) => Promise<BreakBlock | null>;
  onUpdateBreakBlock: (id: string, updates: Partial<BreakBlock>) => Promise<BreakBlock | null>;
  onDeleteBreakBlock: (id: string) => Promise<boolean>;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  breakBlocks,
  allTasks = [],
  onUpdateSettings,
  onCreateBreakBlock,
  onUpdateBreakBlock,
  onDeleteBreakBlock
}: SettingsModalProps) {
  const [workStart, setWorkStart] = useState(settings?.work_start_time || '09:00');
  const [workEnd, setWorkEnd] = useState(settings?.work_end_time || '17:00');
  const [use12Hour, setUse12Hour] = useState(settings?.use_12_hour_format ?? true);
  const [darkMode, setDarkMode] = useState(settings?.dark_mode ?? false);
  const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(settings?.weekly_sidebar_position || 'right');
  const [newBreakStart, setNewBreakStart] = useState('12:00');
  const [newBreakDuration, setNewBreakDuration] = useState(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  
  // Email schedule state
  const [morningEmailTime, setMorningEmailTime] = useState(settings?.morning_email_time || '06:30');
  const [rescheduleEmailTime, setRescheduleEmailTime] = useState(settings?.reschedule_email_time || '17:00');
  const [nagEmailTime, setNagEmailTime] = useState(settings?.nag_email_time || '19:00');
  const [backgroundImage, setBackgroundImage] = useState(settings?.background_image || 'gradient-1');

  useEffect(() => {
    if (settings) {
      setWorkStart(settings.work_start_time);
      setWorkEnd(settings.work_end_time);
      setUse12Hour(settings.use_12_hour_format ?? true);
      setDarkMode(settings.dark_mode ?? false);
      setSidebarPosition(settings.weekly_sidebar_position || 'right');
      setMorningEmailTime(settings.morning_email_time || '06:30');
      setRescheduleEmailTime(settings.reschedule_email_time || '17:00');
      setNagEmailTime(settings.nag_email_time || '19:00');
      setBackgroundImage(settings.background_image || 'gradient-1');
    }
  }, [settings]);

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Get completed tasks from last 6 weeks
  const sixWeeksAgo = startOfDay(subWeeks(new Date(), 6));
  const completedTasks = allTasks.filter(task => {
    if (task.status !== 'Completed' || !task.completed_at) return false;
    const completedDate = new Date(task.completed_at);
    return completedDate >= sixWeeksAgo;
  }).sort((a, b) => {
    return new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime();
  });

  const handleSaveWorkHours = async () => {
    setLoading(true);
    setError('');
    try {
      await onUpdateSettings({
        work_start_time: workStart,
        work_end_time: workEnd
      });
    } catch (err) {
      setError('Failed to save work hours');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDisplaySettings = async () => {
    setLoading(true);
    setError('');
    try {
      await onUpdateSettings({
        use_12_hour_format: use12Hour,
        dark_mode: darkMode,
        weekly_sidebar_position: sidebarPosition
      });
    } catch (err) {
      setError('Failed to save display settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEmailSettings = async () => {
    setLoading(true);
    setError('');
    try {
      await onUpdateSettings({
        morning_email_time: morningEmailTime,
        reschedule_email_time: rescheduleEmailTime,
        nag_email_time: nagEmailTime,
        background_image: backgroundImage
      });
    } catch (err) {
      setError('Failed to save email settings');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBreak = async () => {
    setLoading(true);
    setError('');
    try {
      await onCreateBreakBlock({
        start_time: newBreakStart,
        duration_minutes: newBreakDuration
      });
      setNewBreakStart('12:00');
      setNewBreakDuration(60);
    } catch (err) {
      setError('Failed to add break');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBreak = async (block: BreakBlock) => {
    await onUpdateBreakBlock(block.id, { enabled: !block.enabled });
  };

  const handleDeleteBreak = async (id: string) => {
    if (confirm('Delete this break block?')) {
      await onDeleteBreakBlock(id);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Display Settings */}
          <div>
            <h3 className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200 mb-3">
              {darkMode ? <Moon className="w-5 h-5 text-purple-500" /> : <Sun className="w-5 h-5 text-yellow-500" />}
              Display Settings
            </h3>
            
            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-3">
              <span className="text-gray-700 dark:text-gray-300">Dark Mode</span>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  darkMode ? 'bg-purple-600' : 'bg-gray-300'
                }`}
              >
                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  darkMode ? 'right-1' : 'left-1'
                }`} />
              </button>
            </div>

            {/* 12-hour clock toggle */}
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-3">
              <span className="text-gray-700 dark:text-gray-300">Use 12-hour clock</span>
              <button
                onClick={() => setUse12Hour(!use12Hour)}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  use12Hour ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              >
                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  use12Hour ? 'right-1' : 'left-1'
                }`} />
              </button>
            </div>

            {/* Weekly sidebar position */}
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-3">
              <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                <LayoutPanelLeft className="w-4 h-4" />
                Weekly Tasks Position
              </span>
              <select
                value={sidebarPosition}
                onChange={(e) => setSidebarPosition(e.target.value as 'left' | 'right')}
                className="px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded text-sm"
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>

            <button
              onClick={handleSaveDisplaySettings}
              disabled={loading}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 transition-colors"
            >
              {loading ? 'Saving...' : 'Save Display Settings'}
            </button>
          </div>

          {/* Work Hours */}
          <div>
            <h3 className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200 mb-3">
              <Clock className="w-5 h-5 text-blue-500" />
              Work Hours
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Start Time</label>
                <input
                  type="time"
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">End Time</label>
                <input
                  type="time"
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              onClick={handleSaveWorkHours}
              disabled={loading}
              className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
            >
              {loading ? 'Saving...' : 'Save Work Hours'}
            </button>
          </div>

          {/* Break Blocks */}
          <div>
            <h3 className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200 mb-3">
              <Coffee className="w-5 h-5 text-orange-500" />
              Break Blocks
            </h3>

            {/* Existing breaks */}
            <div className="space-y-2 mb-4">
              {breakBlocks.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No break blocks configured</p>
              ) : (
                breakBlocks.map(block => (
                  <div
                    key={block.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      block.enabled 
                        ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800' 
                        : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={block.enabled}
                        onChange={() => handleToggleBreak(block)}
                        className="w-4 h-4 text-orange-600 rounded"
                      />
                      <span className={block.enabled ? 'text-gray-800 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}>
                        {formatTimeDisplay(block.start_time, use12Hour)} ({block.duration_minutes} min)
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteBreak(block.id)}
                      className="p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/20 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add new break */}
            <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Add Break Block</p>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={newBreakStart}
                    onChange={(e) => setNewBreakStart(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded text-sm"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Duration</label>
                  <select
                    value={newBreakDuration}
                    onChange={(e) => setNewBreakDuration(Number(e.target.value))}
                    className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded text-sm"
                  >
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
                <button
                  onClick={handleAddBreak}
                  disabled={loading}
                  className="p-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:bg-gray-400"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Completed Tasks History */}
          <div>
            <h3 className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200 mb-3">
              <History className="w-5 h-5 text-green-500" />
              Completed Tasks (Last 6 Weeks)
            </h3>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full py-2 px-4 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors mb-2"
            >
              {showHistory ? 'Hide History' : `Show History (${completedTasks.length} tasks)`}
            </button>
            {showHistory && (
              <div className="max-h-60 overflow-y-auto space-y-2">
                {completedTasks.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic p-2">No completed tasks in the last 6 weeks</p>
                ) : (
                  completedTasks.map(task => (
                    <div key={task.id} className="p-2 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{task.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Completed: {format(new Date(task.completed_at!), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Email Schedule */}
          <div>
            <h3 className="font-medium text-gray-800 dark:text-gray-200 mb-3">Email Schedule</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label className="text-sm text-gray-600 dark:text-gray-400">Morning Summary</label>
                <input
                  type="time"
                  value={morningEmailTime}
                  onChange={(e) => setMorningEmailTime(e.target.value)}
                  className="px-3 py-1 border dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <label className="text-sm text-gray-600 dark:text-gray-400">Reschedule Reminder</label>
                <input
                  type="time"
                  value={rescheduleEmailTime}
                  onChange={(e) => setRescheduleEmailTime(e.target.value)}
                  className="px-3 py-1 border dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <label className="text-sm text-gray-600 dark:text-gray-400">Nag Email</label>
                <input
                  type="time"
                  value={nagEmailTime}
                  onChange={(e) => setNagEmailTime(e.target.value)}
                  className="px-3 py-1 border dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Timezone: America/New_York
            </p>
            <button
              onClick={handleSaveEmailSettings}
              disabled={loading}
              className="mt-3 w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Saving...' : 'Save Email Settings'}
            </button>
          </div>

          {/* Background Image Selection */}
          <div>
            <h3 className="font-medium text-gray-800 dark:text-gray-200 mb-3">Background Style</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'gradient-1', name: 'Blue Dawn', preview: 'bg-gradient-to-br from-blue-50 to-indigo-100' },
                { id: 'gradient-2', name: 'Warm Sunset', preview: 'bg-gradient-to-br from-orange-50 to-rose-100' },
                { id: 'gradient-3', name: 'Forest Mist', preview: 'bg-gradient-to-br from-green-50 to-emerald-100' },
                { id: 'gradient-4', name: 'Lavender Dream', preview: 'bg-gradient-to-br from-purple-50 to-pink-100' },
                { id: 'gradient-5', name: 'Ocean Breeze', preview: 'bg-gradient-to-br from-cyan-50 to-blue-100' },
                { id: 'gradient-6', name: 'Midnight', preview: 'bg-gradient-to-br from-gray-800 to-slate-900' },
              ].map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => setBackgroundImage(bg.id)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    backgroundImage === bg.id
                      ? 'border-blue-500 ring-2 ring-blue-200'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                  }`}
                >
                  <div className={`w-full h-8 rounded ${bg.preview} mb-1`}></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">{bg.name}</span>
                </button>
              ))}
            </div>
            <button
              onClick={handleSaveEmailSettings}
              disabled={loading}
              className="mt-3 w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Saving...' : 'Save Background'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
