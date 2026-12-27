import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Star,
  Sun,
  Bell,
  Calendar,
  Repeat,
  User,
  Trash2,
  Plus,
  ExternalLink,
  MessageCircle,
  Clock,
  Layers,
  AlertCircle,
  FileText,
  MapPin,
  Navigation,
  Loader2,
  Volume2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EnrichedTask, ToDoStep, TaskLocationCheckIn, ReminderTone } from '../../../types/todo';
import { Customer, Profile } from '../../../lib/supabase';
import { useAuth } from '../../../contexts/AuthContext';
import {
  getTodayDateString,
  getTomorrowDateString,
  playReminderTone,
  getDefaultReminderTone,
  setDefaultReminderTone,
  getCustomReminderAudio,
  setCustomReminderAudio,
} from '../../../lib/todoStorage';

interface ToDoDetailPaneProps {
  task: EnrichedTask | null;
  onClose: () => void;
  onUpdateTask: (updated: EnrichedTask) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  employees: Profile[];
  customers: Customer[];
}

export default function ToDoDetailPane({
  task,
  onClose,
  onUpdateTask,
  onDeleteTask,
  employees,
  customers,
}: ToDoDetailPaneProps) {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [newStepTitle, setNewStepTitle] = useState('');
  const [steps, setSteps] = useState<ToDoStep[]>([]);
  const [dueDate, setDueDate] = useState<string>('');
  const [reminderAt, setReminderAt] = useState<string>('');
  const [reminderTone, setReminderTone] = useState<ReminderTone>(() => getDefaultReminderTone());
  const [hasCustomAudio, setHasCustomAudio] = useState<boolean>(() => Boolean(getCustomReminderAudio()));
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [customerId, setCustomerId] = useState<string>('');
  const [priority, setPriority] = useState<string>('medium');
  const [taskType, setTaskType] = useState<string>('other');
  const [remarks, setRemarks] = useState('');
  const [isImportant, setIsImportant] = useState(false);
  const [isMyDay, setIsMyDay] = useState(false);
  const [repeat, setRepeat] = useState<string>('none');
  const [saving, setSaving] = useState(false);
  const [capturingLocation, setCapturingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showMapPreview, setShowMapPreview] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setSteps(task.meta?.steps || []);
      setDueDate(task.due_date ? task.due_date.slice(0, 10) : '');
      setReminderAt(task.meta?.reminder_at ? task.meta.reminder_at.slice(0, 16) : '');
      setReminderTone(task.meta?.reminder_tone || getDefaultReminderTone());
      setAssignedTo(task.assigned_to || '');
      setCustomerId(task.customer_id || '');
      setPriority(task.priority || 'medium');
      setTaskType(task.task_type || 'other');
      setRemarks(task.cleanRemarks || '');
      setIsImportant(task.isImportant);
      setIsMyDay(task.isMyDay);
      setRepeat(task.meta?.repeat || 'none');
      setLocationError(null);
    }
  }, [task]);

  if (!task) return null;

  const currentCustomer = customers.find((c) => c.id === customerId) || task.customer;
  const isCompleted = task.status === 'completed';

  const triggerUpdate = async (overrides: Partial<EnrichedTask>) => {
    if (!task) return;
    setSaving(true);
    try {
      const merged: EnrichedTask = {
        ...task,
        ...overrides,
        meta: {
          ...task.meta,
          ...(overrides.meta || {}),
        },
      };
      await onUpdateTask(merged);
    } finally {
      setSaving(false);
    }
  };

  const handleTitleBlur = () => {
    if (title.trim() && title !== task.title) {
      triggerUpdate({ title: title.trim() });
    }
  };

  const handleToggleComplete = () => {
    const nextStatus = isCompleted ? 'pending' : 'completed';
    triggerUpdate({
      status: nextStatus,
      completed_at: nextStatus === 'completed' ? new Date().toISOString() : undefined,
    });
  };

  const handleToggleImportant = () => {
    const next = !isImportant;
    setIsImportant(next);
    triggerUpdate({
      isImportant: next,
      priority: next ? 'urgent' : 'medium',
      meta: { ...task.meta, is_important: next },
    });
  };

  const handleToggleMyDay = () => {
    const today = getTodayDateString();
    const next = !isMyDay;
    setIsMyDay(next);
    triggerUpdate({
      isMyDay: next,
      meta: {
        ...task.meta,
        my_day_date: next ? today : null,
      },
    });
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    const newStep: ToDoStep = {
      id: `step_${Date.now()}`,
      title: newStepTitle.trim(),
      completed: false,
    };
    const updated = [...steps, newStep];
    setSteps(updated);
    setNewStepTitle('');
    triggerUpdate({
      meta: { ...task.meta, steps: updated },
      completedStepsCount: updated.filter((s) => s.completed).length,
      totalStepsCount: updated.length,
    });
  };

  const handleToggleStep = (stepId: string) => {
    const updated = steps.map((s) =>
      s.id === stepId
        ? {
            ...s,
            completed: !s.completed,
            completed_at: !s.completed ? new Date().toISOString() : undefined,
          }
        : s
    );
    setSteps(updated);
    triggerUpdate({
      meta: { ...task.meta, steps: updated },
      completedStepsCount: updated.filter((s) => s.completed).length,
      totalStepsCount: updated.length,
    });
  };

  const handleDeleteStep = (stepId: string) => {
    const updated = steps.filter((s) => s.id !== stepId);
    setSteps(updated);
    triggerUpdate({
      meta: { ...task.meta, steps: updated },
      completedStepsCount: updated.filter((s) => s.completed).length,
      totalStepsCount: updated.length,
    });
  };

  const handleDueDateChange = (newDate: string) => {
    setDueDate(newDate);
    const todayStr = getTodayDateString();
    const tomorrowStr = getTomorrowDateString();
    triggerUpdate({
      due_date: newDate || undefined,
      isDueToday: Boolean(newDate && newDate === todayStr),
      isDueTomorrow: Boolean(newDate && newDate === tomorrowStr),
      isOverdue: Boolean(newDate && newDate < todayStr && task.status !== 'completed'),
    });
  };

  const toLocalDatetimeInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore
      }
    }
  };

  const handleReminderChange = async (newReminder: string) => {
    setReminderAt(newReminder);
    if (newReminder) {
      await requestNotificationPermission();
    }
    triggerUpdate({
      meta: { ...task.meta, reminder_at: newReminder || null },
    });
  };

  const handleTestNotification = async () => {
    playReminderTone(reminderTone);
    await requestNotificationPermission();
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
      alert('Please allow Notifications in your browser/PWA settings to receive task reminders.');
      return;
    }
    const bodyText = `${task.title}${currentCustomer ? ` (${currentCustomer.customer_name})` : ''}`;
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification('Solar CRM Task Reminder', {
          body: bodyText,
          icon: '/logo.png',
          badge: '/logo.png',
          tag: `task-test-${task.id}`,
          data: { url: '/tasks' },
        });
        return;
      } catch {
        // fallback below
      }
    }
    new Notification('Solar CRM Task Reminder', { body: bodyText, icon: '/logo.png' });
  };

  const handleToneChange = (newTone: ReminderTone) => {
    setReminderTone(newTone);
    setDefaultReminderTone(newTone);
    playReminderTone(newTone);
    triggerUpdate({
      meta: { ...task.meta, reminder_tone: newTone },
    });
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      alert('Please choose an audio file under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCustomReminderAudio(dataUrl);
      setHasCustomAudio(true);
      setReminderTone('custom');
      setDefaultReminderTone('custom');
      playReminderTone('custom');
      triggerUpdate({
        meta: { ...task.meta, reminder_tone: 'custom' },
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCaptureLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('GPS / Geolocation is not supported on this browser.');
      return;
    }
    setCapturingLocation(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const checkIn: TaskLocationCheckIn = {
          lat,
          lng,
          accuracy: Math.round(pos.coords.accuracy),
          captured_at: new Date().toISOString(),
          captured_by_name: profile?.full_name || 'Staff',
          captured_by_id: profile?.id,
          maps_url: `https://www.google.com/maps?q=${lat},${lng}`,
        };
        setCapturingLocation(false);
        setShowMapPreview(true);
        triggerUpdate({
          meta: { ...task.meta, check_in: checkIn },
        });
      },
      (err) => {
        setCapturingLocation(false);
        setLocationError(
          err.code === 1
            ? 'Location permission denied. Please allow GPS access in your browser.'
            : err.message || 'Unable to capture GPS location.'
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleClearLocation = () => {
    setShowMapPreview(false);
    triggerUpdate({
      meta: { ...task.meta, check_in: null },
    });
  };

  const handleRemarksBlur = () => {
    if (remarks !== task.cleanRemarks) {
      triggerUpdate({ cleanRemarks: remarks });
    }
  };

  return (
    <div className="w-80 sm:w-96 bg-white border-l border-gray-200 h-full flex flex-col shadow-xl z-20 flex-shrink-0 select-none animate-in slide-in-from-right duration-200">
      {/* Detail Pane Header */}
      <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-slate-50/50">
        <span className="text-xs font-semibold text-gray-500">Task Details</span>
        <div className="flex items-center gap-1">
          {saving && <span className="text-[10px] text-gray-400 animate-pulse mr-2">Saving...</span>}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Detail Pane Scroll Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Title & Complete & Star */}
        <div className="flex items-start gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
          <button
            type="button"
            onClick={handleToggleComplete}
            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
              isCompleted
                ? 'bg-blue-600 border-2 border-blue-600 text-white'
                : 'border-2 border-gray-300 hover:border-blue-600 hover:bg-blue-50 text-transparent hover:text-blue-600'
            }`}
          >
            <Check className={`w-3 h-3 stroke-[3] ${isCompleted ? 'block' : 'opacity-0'}`} />
          </button>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder="Task Title..."
            className={`flex-1 font-medium text-sm border-none focus:outline-none bg-transparent ${
              isCompleted ? 'line-through text-gray-400' : 'text-gray-900'
            }`}
          />

          <button
            type="button"
            onClick={handleToggleImportant}
            className="p-1 rounded text-gray-400 hover:text-rose-500 transition-colors"
            title={isImportant ? 'Remove importance' : 'Mark as important'}
          >
            <Star
              className={`w-4 h-4 ${
                isImportant ? 'text-rose-500 fill-rose-500' : 'text-gray-300'
              }`}
            />
          </button>
        </div>

        {/* Subtasks / Steps */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-gray-700">
            <span>Steps</span>
            {steps.length > 0 && (
              <span className="text-[10px] text-gray-400 font-mono">
                {steps.filter((s) => s.completed).length} of {steps.length}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {steps.map((step) => (
              <div
                key={step.id}
                className="group flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStep(step.id)}
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
                      step.completed
                        ? 'bg-blue-600 border border-blue-600 text-white'
                        : 'border border-gray-300 hover:border-blue-600'
                    }`}
                  >
                    <Check
                      className={`w-2.5 h-2.5 stroke-[3] ${
                        step.completed ? 'block' : 'opacity-0'
                      }`}
                    />
                  </button>
                  <span
                    className={`text-xs truncate ${
                      step.completed ? 'line-through text-gray-400' : 'text-gray-800'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteStep(step.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-gray-300 hover:text-red-600 transition-opacity"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddStep} className="pt-1 flex items-center gap-2">
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <input
              type="text"
              value={newStepTitle}
              onChange={(e) => setNewStepTitle(e.target.value)}
              placeholder="Add next step..."
              className="flex-1 text-xs bg-transparent border-none focus:outline-none placeholder-blue-600/70 text-gray-800"
            />
          </form>
        </div>

        {/* My Day Toggle Button */}
        <button
          type="button"
          onClick={handleToggleMyDay}
          className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
            isMyDay
              ? 'bg-amber-50 border-amber-200 text-amber-900 font-semibold'
              : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sun className={`w-4 h-4 ${isMyDay ? 'text-amber-500 fill-amber-500' : 'text-gray-400'}`} />
            <span>{isMyDay ? 'Added to My Day' : 'Add to My Day'}</span>
          </div>
          {isMyDay && (
            <span className="text-[10px] text-amber-700 font-bold bg-amber-100/80 px-2 py-0.5 rounded-full">
              Today
            </span>
          )}
        </button>

        {/* Due Date & Remind & Repeat Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-3">
          {/* Due Date */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-gray-700">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Due Date</span>
            </div>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => handleDueDateChange(e.target.value)}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Quick Date Pills */}
          <div className="flex gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => handleDueDateChange(getTodayDateString())}
              className="px-2 py-1 rounded-md bg-gray-100 hover:bg-blue-50 text-gray-600 hover:text-blue-700 text-[10px] font-medium transition-colors"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleDueDateChange(getTomorrowDateString())}
              className="px-2 py-1 rounded-md bg-gray-100 hover:bg-blue-50 text-gray-600 hover:text-blue-700 text-[10px] font-medium transition-colors"
            >
              Tomorrow
            </button>
            {dueDate && (
              <button
                type="button"
                onClick={() => handleDueDateChange('')}
                className="px-2 py-1 rounded-md hover:bg-rose-50 text-gray-400 hover:text-rose-600 text-[10px] font-medium ml-auto"
              >
                Clear
              </button>
            )}
          </div>

          {/* Remind Me */}
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-gray-700">
                <Bell className={`w-4 h-4 ${reminderAt ? 'text-amber-500 fill-amber-100' : 'text-gray-400'}`} />
                <span>Remind Me</span>
              </div>
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => handleReminderChange(e.target.value)}
                className="text-[11px] border border-gray-200 rounded-lg px-2 py-1 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[175px]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const d = new Date(Date.now() + 60 * 60 * 1000);
                  handleReminderChange(toLocalDatetimeInput(d));
                }}
                className="px-2 py-1 rounded-md bg-gray-100 hover:bg-amber-50 text-gray-600 hover:text-amber-700 text-[10px] font-medium transition-colors"
              >
                In 1 hr
              </button>
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setHours(18, 0, 0, 0);
                  handleReminderChange(toLocalDatetimeInput(d));
                }}
                className="px-2 py-1 rounded-md bg-gray-100 hover:bg-amber-50 text-gray-600 hover:text-amber-700 text-[10px] font-medium transition-colors"
              >
                Today 6 PM
              </button>
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 1);
                  d.setHours(9, 0, 0, 0);
                  handleReminderChange(toLocalDatetimeInput(d));
                }}
                className="px-2 py-1 rounded-md bg-gray-100 hover:bg-amber-50 text-gray-600 hover:text-amber-700 text-[10px] font-medium transition-colors"
              >
                Tomorrow 9 AM
              </button>
              {reminderAt && (
                <>
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-semibold transition-colors"
                    title="Send a test PWA notification now"
                  >
                    Test Alert
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReminderChange('')}
                    className="px-2 py-1 rounded-md hover:bg-rose-50 text-gray-400 hover:text-rose-600 text-[10px] font-medium ml-auto"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>

            {/* Reminder Tone Selector */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 text-gray-600 text-[11px]">
                <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                <span>Tone</span>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={reminderTone}
                  onChange={(e) => handleToneChange(e.target.value as ReminderTone)}
                  className="text-[11px] border border-gray-200 rounded-lg px-2 py-1 bg-gray-50 focus:bg-white focus:outline-none"
                >
                  <option value="chime">Chime (Default)</option>
                  <option value="ping">Crisp Ping</option>
                  <option value="alert">Urgent Alert</option>
                  <option value="gentle">Gentle Bell</option>
                  <option value="custom">Custom Audio</option>
                </select>
                <button
                  type="button"
                  onClick={() => playReminderTone(reminderTone)}
                  className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-semibold cursor-pointer"
                  title="Preview tone"
                >
                  ▶ Play
                </button>
              </div>
            </div>

            {reminderTone === 'custom' && (
              <div className="flex items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[10px]">
                <span className="text-amber-900 font-medium">
                  {hasCustomAudio ? 'Custom audio saved' : 'Upload MP3 / WAV (<1.5MB)'}
                </span>
                <label className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer">
                  {hasCustomAudio ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleCustomAudioUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Repeat */}
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-gray-700">
              <Repeat className="w-4 h-4 text-indigo-500" />
              <span>Repeat</span>
            </div>
            <select
              value={repeat}
              onChange={(e) => {
                const rep = e.target.value as any;
                setRepeat(rep);
                triggerUpdate({ meta: { ...task.meta, repeat: rep } });
              }}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-gray-50 focus:bg-white focus:outline-none"
            >
              <option value="none">Never</option>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        {/* GPS Check-In & Employee Location Map */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <MapPin className={`w-4 h-4 ${task.meta?.check_in ? 'text-emerald-600' : 'text-gray-400'}`} />
              <span>Site Check-In & Location</span>
            </div>
            <button
              type="button"
              onClick={handleCaptureLocation}
              disabled={capturingLocation}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              {capturingLocation ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Locating...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-3 h-3" />
                  <span>{task.meta?.check_in ? 'Re-capture' : 'Check-In GPS'}</span>
                </>
              )}
            </button>
          </div>

          {locationError && (
            <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
              {locationError}
            </p>
          )}

          {task.meta?.check_in ? (
            <div className="space-y-2 pt-1 border-t border-gray-100">
              <div className="text-[11px] text-gray-600 space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-800">
                    {task.meta.check_in.captured_by_name || 'Employee'}
                  </span>
                  <span className="text-[10px] text-gray-400">
                    {new Date(task.meta.check_in.captured_at).toLocaleString()}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-gray-500">
                  {task.meta.check_in.lat}, {task.meta.check_in.lng}
                  {task.meta.check_in.accuracy ? ` (±${task.meta.check_in.accuracy}m)` : ''}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowMapPreview((prev) => !prev)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <MapPin className="w-3 h-3" />
                  <span>{showMapPreview ? 'Hide Map' : 'View on Map'}</span>
                </button>
                <a
                  href={task.meta.check_in.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={handleClearLocation}
                  className="px-2 py-1 rounded-lg hover:bg-rose-50 text-gray-400 hover:text-rose-600 text-[10px] font-medium ml-auto cursor-pointer"
                >
                  Clear
                </button>
              </div>

              {showMapPreview && (
                <div className="rounded-xl overflow-hidden border border-gray-200 h-44 bg-gray-100">
                  <iframe
                    title="Employee Check-In Location"
                    src={`https://maps.google.com/maps?q=${task.meta.check_in.lat},${task.meta.check_in.lng}&z=16&output=embed`}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-gray-400">
              Tap <strong>Check-In GPS</strong> to record employee site coordinates & view on map.
            </p>
          )}
        </div>

        {/* Solar CRM Integrations: Customer & Stage & Assignee */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-3">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            CRM Integration
          </p>

          {/* Customer Selection & Quick Actions */}
          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-1">
              Linked Customer
            </label>
            <select
              value={customerId}
              onChange={(e) => {
                const newCId = e.target.value;
                setCustomerId(newCId);
                const found = customers.find((c) => c.id === newCId);
                triggerUpdate({
                  customer_id: newCId || undefined,
                  customer: found,
                });
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">None (General Task)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.customer_name} {c.phone ? `(${c.phone})` : ''}
                </option>
              ))}
            </select>

            {currentCustomer && (
              <div className="mt-2 p-2 bg-blue-50/70 border border-blue-100 rounded-lg flex items-center justify-between">
                <div className="truncate mr-2">
                  <p className="font-semibold text-blue-900 truncate">
                    {currentCustomer.customer_name}
                  </p>
                  <p className="text-[10px] text-blue-700">{currentCustomer.phone || 'No phone'}</p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {currentCustomer.phone && (
                    <a
                      href={`https://wa.me/91${currentCustomer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hi ${currentCustomer.customer_name}, regarding your solar task: ${task.title}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                      title="Open WhatsApp chat"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    onClick={() => navigate(`/customers/${currentCustomer.id}/details`)}
                    className="p-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                    title="View Customer Profile"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Solar Task Type */}
          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-1">
              Solar Task Stage
            </label>
            <select
              value={taskType}
              onChange={(e) => {
                const tt = e.target.value as any;
                setTaskType(tt);
                triggerUpdate({ task_type: tt });
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50 focus:bg-white focus:outline-none capitalize"
            >
              <option value="follow_up">Follow Up</option>
              <option value="document_collection">Document Collection</option>
              <option value="eb_change">EB / Net Metering</option>
              <option value="installation">Installation</option>
              <option value="verification">Verification</option>
              <option value="other">Other / General</option>
            </select>
          </div>

          {/* Assigned To */}
          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-1">
              Assigned To
            </label>
            <select
              value={assignedTo}
              onChange={(e) => {
                const aId = e.target.value;
                setAssignedTo(aId);
                const foundProfile = employees.find((p) => p.id === aId);
                triggerUpdate({
                  assigned_to: aId || undefined,
                  assigned_to_profile: foundProfile,
                });
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50 focus:bg-white focus:outline-none"
            >
              <option value="">Unassigned</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.role})
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-[11px] font-medium text-gray-600 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => {
                const pr = e.target.value as any;
                setPriority(pr);
                const isImp = pr === 'urgent' || pr === 'high';
                setIsImportant(isImp);
                triggerUpdate({
                  priority: pr,
                  isImportant: isImp,
                  meta: { ...task.meta, is_important: isImp },
                });
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50 focus:bg-white focus:outline-none capitalize"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        {/* Notes / Remarks textarea */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs">
          <label className="block text-[11px] font-medium text-gray-600 mb-1">
            Notes & Remarks
          </label>
          <textarea
            rows={4}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            onBlur={handleRemarksBlur}
            placeholder="Add detailed notes, site measurements, DISCOM references..."
            className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-gray-50 focus:bg-white resize-y"
          />
        </div>
      </div>

      {/* Detail Pane Bottom Footer */}
      <div className="p-3 bg-slate-50 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
        <span className="font-mono">
          Created{' '}
          {new Date(task.created_at).toLocaleDateString('en-IN', {
            month: 'short',
            day: 'numeric',
          })}
        </span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Delete task "${task.title}"?`)) {
              onDeleteTask(task.id);
            }
          }}
          className="flex items-center gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded transition-colors"
          title="Delete task"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
