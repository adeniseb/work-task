'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { Task, Settings, BreakBlock, TaskWithDerivedState } from '@/lib/database.types';
import { addDerivedState, sortTasksForTodayView } from '@/lib/scheduling';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

interface AppContextType {
  // Auth
  user: User | null;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  
  // Data
  tasks: Task[];
  settings: Settings | null;
  breakBlocks: BreakBlock[];
  todayTasks: {
    overdue: TaskWithDerivedState[];
    missed: TaskWithDerivedState[];
    today: TaskWithDerivedState[];
    quick: TaskWithDerivedState[];
  };
  
  // Loading states
  loading: boolean;
  
  // Actions
  refreshTasks: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshBreakBlocks: () => Promise<void>;
  createTask: (task: Partial<Task>) => Promise<Task | null>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<Task | null>;
  deleteTask: (id: string) => Promise<boolean>;
  markTaskDone: (id: string) => Promise<Task | null>;
  updateSettings: (updates: Partial<Settings>) => Promise<Settings | null>;
  createBreakBlock: (block: Partial<BreakBlock>) => Promise<BreakBlock | null>;
  updateBreakBlock: (id: string, updates: Partial<BreakBlock>) => Promise<BreakBlock | null>;
  deleteBreakBlock: (id: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [breakBlocks, setBreakBlocks] = useState<BreakBlock[]>([]);
  const [loading, setLoading] = useState(true);

  // Check auth state on mount and listen for changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const isAuthenticated = user !== null;

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setTasks([]);
    setSettings(null);
    setBreakBlocks([]);
  }, []);

  // Compute today's tasks with derived state
  const todayTasks = React.useMemo(() => {
    const now = new Date();
    const tasksWithState = tasks.map(t => addDerivedState(t, now));
    return sortTasksForTodayView(tasksWithState);
  }, [tasks]);

  // Fetch tasks
  const refreshTasks = useCallback(async () => {
    try {
      const response = await fetch('/api/tasks');
      if (response.ok) {
        const data = await response.json();
        setTasks(data);
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  }, []);

  // Fetch settings
  const refreshSettings = useCallback(async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    }
  }, []);

  // Fetch break blocks
  const refreshBreakBlocks = useCallback(async () => {
    try {
      const response = await fetch('/api/breaks');
      if (response.ok) {
        const data = await response.json();
        setBreakBlocks(data);
      }
    } catch (error) {
      console.error('Failed to fetch break blocks:', error);
    }
  }, []);

  // Create task
  const createTask = useCallback(async (task: Partial<Task>): Promise<Task | null> => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task)
      });
      if (response.ok) {
        const newTask = await response.json();
        setTasks(prev => [...prev, newTask]);
        return newTask;
      }
      const error = await response.json();
      throw new Error(error.error || 'Failed to create task');
    } catch (error) {
      console.error('Failed to create task:', error);
      throw error;
    }
  }, []);

  // Update task
  const updateTask = useCallback(async (id: string, updates: Partial<Task>): Promise<Task | null> => {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedTask = await response.json();
        setTasks(prev => prev.map(t => t.id === id ? updatedTask : t));
        return updatedTask;
      }
      const error = await response.json();
      throw new Error(error.error || 'Failed to update task');
    } catch (error) {
      console.error('Failed to update task:', error);
      throw error;
    }
  }, []);

  // Delete task
  const deleteTask = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setTasks(prev => prev.filter(t => t.id !== id));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete task:', error);
      return false;
    }
  }, []);

  // Mark task as done
  const markTaskDone = useCallback(async (id: string): Promise<Task | null> => {
    return updateTask(id, { status: 'Completed' });
  }, [updateTask]);

  // Update settings
  const updateSettings = useCallback(async (updates: Partial<Settings>): Promise<Settings | null> => {
    try {
      const response = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedSettings = await response.json();
        setSettings(updatedSettings);
        return updatedSettings;
      }
      return null;
    } catch (error) {
      console.error('Failed to update settings:', error);
      return null;
    }
  }, []);

  // Create break block
  const createBreakBlock = useCallback(async (block: Partial<BreakBlock>): Promise<BreakBlock | null> => {
    try {
      const response = await fetch('/api/breaks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(block)
      });
      if (response.ok) {
        const newBlock = await response.json();
        setBreakBlocks(prev => [...prev, newBlock]);
        return newBlock;
      }
      return null;
    } catch (error) {
      console.error('Failed to create break block:', error);
      return null;
    }
  }, []);

  // Update break block
  const updateBreakBlock = useCallback(async (id: string, updates: Partial<BreakBlock>): Promise<BreakBlock | null> => {
    try {
      const response = await fetch(`/api/breaks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedBlock = await response.json();
        setBreakBlocks(prev => prev.map(b => b.id === id ? updatedBlock : b));
        return updatedBlock;
      }
      return null;
    } catch (error) {
      console.error('Failed to update break block:', error);
      return null;
    }
  }, []);

  // Delete break block
  const deleteBreakBlock = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/breaks/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setBreakBlocks(prev => prev.filter(b => b.id !== id));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete break block:', error);
      return false;
    }
  }, []);

  // Initial data load - only when authenticated
  useEffect(() => {
    const loadData = async () => {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      setLoading(true);
      await Promise.all([
        refreshTasks(),
        refreshSettings(),
        refreshBreakBlocks()
      ]);
      setLoading(false);
    };
    loadData();
  }, [isAuthenticated, refreshTasks, refreshSettings, refreshBreakBlocks]);

  return (
    <AppContext.Provider value={{
      user,
      isAuthenticated,
      signOut,
      tasks,
      settings,
      breakBlocks,
      todayTasks,
      loading,
      refreshTasks,
      refreshSettings,
      refreshBreakBlocks,
      createTask,
      updateTask,
      deleteTask,
      markTaskDone,
      updateSettings,
      createBreakBlock,
      updateBreakBlock,
      deleteBreakBlock
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
