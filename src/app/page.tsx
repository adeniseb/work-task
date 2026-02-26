'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Plus, Settings, RefreshCw, Calendar, Loader2, LogIn, LogOut, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { TaskList } from '@/components/TaskList';
import { AddTaskModal } from '@/components/AddTaskModal';
import { SettingsModal } from '@/components/SettingsModal';
import { RescheduleModal } from '@/components/RescheduleModal';
import { WeeklyTaskSidebar } from '@/components/WeeklyTaskSidebar';
import { AuthModal } from '@/components/AuthModal';
import type { Task, TaskWithDerivedState } from '@/lib/database.types';
import { formatTimeDisplay } from '@/lib/timeFormat';

// Background gradient options
const backgroundGradients: Record<string, { light: string; dark: string }> = {
  'gradient-1': {
    light: 'bg-gradient-to-br from-blue-50 to-indigo-100',
    dark: 'bg-gradient-to-br from-slate-900 to-blue-950'
  },
  'gradient-2': {
    light: 'bg-gradient-to-br from-orange-50 to-rose-100',
    dark: 'bg-gradient-to-br from-slate-900 to-rose-950'
  },
  'gradient-3': {
    light: 'bg-gradient-to-br from-green-50 to-emerald-100',
    dark: 'bg-gradient-to-br from-slate-900 to-emerald-950'
  },
  'gradient-4': {
    light: 'bg-gradient-to-br from-purple-50 to-pink-100',
    dark: 'bg-gradient-to-br from-slate-900 to-purple-950'
  },
  'gradient-5': {
    light: 'bg-gradient-to-br from-cyan-50 to-blue-100',
    dark: 'bg-gradient-to-br from-slate-900 to-cyan-950'
  },
  'gradient-6': {
    light: 'bg-gradient-to-br from-gray-100 to-slate-200',
    dark: 'bg-gradient-to-br from-gray-900 to-slate-950'
  }
};

export default function Home() {
  const {
    user,
    isAuthenticated,
    signOut,
    tasks,
    settings,
    breakBlocks,
    todayTasks,
    loading,
    refreshTasks,
    createTask,
    updateTask,
    deleteTask,
    markTaskDone,
    updateSettings,
    createBreakBlock,
    updateBreakBlock,
    deleteBreakBlock
  } = useApp();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Get settings values with defaults
  const use12HourFormat = settings?.use_12_hour_format ?? true;
  const darkMode = settings?.dark_mode ?? false;
  const sidebarPosition = settings?.weekly_sidebar_position || 'right';
  const selectedBackground = settings?.background_image || 'gradient-1';

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Get current background class based on user selection
  const bgClass = darkMode 
    ? backgroundGradients[selectedBackground]?.dark || backgroundGradients['gradient-1'].dark
    : backgroundGradients[selectedBackground]?.light || backgroundGradients['gradient-1'].light;

  // Count quick tasks for validation
  const quickTaskCount = todayTasks.quick.length;

  // Get unfinished tasks for reschedule
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const unfinishedTasks = tasks.filter(task => {
    const taskDate = format(new Date(task.scheduled_start), 'yyyy-MM-dd');
    return taskDate === todayStr && task.status === 'Pending' && !task.is_quick_task;
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshTasks();
    setRefreshing(false);
  };

  const handleAddTask = async (taskData: Parameters<typeof createTask>[0]) => {
    await createTask(taskData);
  };

  const handleEditTask = async (taskData: Parameters<typeof createTask>[0]) => {
    if (editingTask) {
      await updateTask(editingTask.id, taskData);
    }
  };

  const handleEdit = (task: TaskWithDerivedState) => {
    setEditingTask(task);
    setShowAddModal(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteTask(id);
    }
  };

  const handleRescheduleTask = async (taskId: string, newDate: string, newTime: string) => {
    const newScheduledStart = new Date(`${newDate}T${newTime}:00`).toISOString();
    await updateTask(taskId, { scheduled_start: newScheduledStart });
  };

  const handleCompleteRescheduleSession = async () => {
    await fetch('/api/reschedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: todayStr })
    });
    await refreshTasks();
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setEditingTask(null);
  };

  const handleSelectTaskFromSidebar = (task: Task) => {
    setEditingTask(task);
    setShowAddModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-blue-950 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Work Task</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Sign in to manage your daily tasks</p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="w-full py-3 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <LogIn className="w-5 h-5" />
            Sign In
          </button>
        </div>
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={refreshTasks}
        />
      </div>
    );
  }

  // Main content component
  const MainContent = () => (
    <div className="flex-1 min-w-0">
      {/* Action buttons */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => {
            setEditingTask(null);
            setShowAddModal(true);
          }}
          className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium shadow-sm"
        >
          <Plus className="w-5 h-5" />
          Add Task
        </button>
        <button
          onClick={() => setShowRescheduleModal(true)}
          className="flex-1 py-3 px-4 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 font-medium shadow-sm"
        >
          <RefreshCw className="w-5 h-5" />
          Reschedule
          {unfinishedTasks.length > 0 && (
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-sm">
              {unfinishedTasks.length}
            </span>
          )}
        </button>
      </div>

      {/* Work hours info */}
      {settings && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 rounded-lg text-sm text-blue-800 dark:text-blue-200">
          Work hours: {formatTimeDisplay(settings.work_start_time, use12HourFormat)} - {formatTimeDisplay(settings.work_end_time, use12HourFormat)}
          {breakBlocks.filter(b => b.enabled).length > 0 && (
            <span className="ml-2">
              | Breaks: {breakBlocks.filter(b => b.enabled).map(b => formatTimeDisplay(b.start_time, use12HourFormat)).join(', ')}
            </span>
          )}
        </div>
      )}

      {/* Task List */}
      <TaskList
        overdue={todayTasks.overdue}
        missed={todayTasks.missed}
        today={todayTasks.today}
        quick={todayTasks.quick}
        use12HourFormat={use12HourFormat}
        onMarkDone={markTaskDone}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Empty state */}
      {tasks.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No tasks yet</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            Start by adding your first task to organize your workday.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Your First Task
          </button>
        </div>
      )}
    </div>
  );

  // Sidebar component
  const Sidebar = () => (
    <div className="w-80 flex-shrink-0 hidden lg:block">
      <WeeklyTaskSidebar 
        tasks={tasks} 
        use12HourFormat={use12HourFormat}
        onSelectTask={handleSelectTaskFromSidebar}
      />
    </div>
  );

  return (
    <div className={`min-h-screen bg-gray-50 dark:bg-gray-900 ${bgClass}`}>
      {/* Header */}
      <header className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Work Task</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {format(new Date(), 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:block">
                    {user?.email}
                  </span>
                  <button
                    onClick={signOut}
                    className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    title="Sign Out"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setShowSettingsModal(true)}
                className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with Sidebar */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className={`flex gap-6 ${sidebarPosition === 'left' ? 'flex-row' : 'flex-row-reverse'}`}>
          <Sidebar />
          <MainContent />
        </div>
      </main>

      {/* Modals */}
      <AddTaskModal
        isOpen={showAddModal}
        onClose={handleCloseAddModal}
        onSubmit={editingTask ? handleEditTask : handleAddTask}
        settings={settings}
        breakBlocks={breakBlocks}
        existingTasks={tasks}
        quickTaskCount={quickTaskCount}
        editingTask={editingTask}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={settings}
        breakBlocks={breakBlocks}
        allTasks={tasks}
        onUpdateSettings={updateSettings}
        onCreateBreakBlock={createBreakBlock}
        onUpdateBreakBlock={updateBreakBlock}
        onDeleteBreakBlock={deleteBreakBlock}
      />

      <RescheduleModal
        isOpen={showRescheduleModal}
        onClose={() => setShowRescheduleModal(false)}
        unfinishedTasks={unfinishedTasks}
        settings={settings}
        breakBlocks={breakBlocks}
        allTasks={tasks}
        onRescheduleTask={handleRescheduleTask}
        onCompleteSession={handleCompleteRescheduleSession}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={refreshTasks}
      />
    </div>
  );
}
