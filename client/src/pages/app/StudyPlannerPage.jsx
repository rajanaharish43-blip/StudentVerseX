import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Textarea } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingState';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createStudySession,
  deleteStudySession,
  listStudySessions,
  toggleStudySessionCompleted,
  updateStudySession,
} from '../../services/plannerService';
import {
  calculateDurationMinutes,
  formatDuration,
  formatShortDate,
  formatTime12h,
  getLocalDateString,
  getWeekDates,
} from '../../utils/dateTime';

const makeDefaultForm = (dateStr) => ({
  subject: '',
  topic: '',
  session_date: dateStr,
  start_time: '09:00',
  end_time: '10:30',
  notes: '',
  is_completed: false,
});

export default function StudyPlannerPage() {
  const { user, isConfigured } = useAuth();
  const { toast } = useToast();

  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewMode, setViewMode] = useState('daily'); // daily | weekly
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [form, setForm] = useState(() => makeDefaultForm(today));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !isConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await listStudySessions(user.id);
        if (active) setSessions(data);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load study schedule.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, isConfigured, toast]);

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const dailySessions = useMemo(
    () => sessions.filter((s) => s.session_date === selectedDate),
    [sessions, selectedDate]
  );

  const weeklySessions = useMemo(() => {
    const set = new Set(weekDates);
    return sessions.filter((s) => set.has(s.session_date));
  }, [sessions, weekDates]);

  const totals = useMemo(() => {
    const dayPlanned = dailySessions.reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);
    const dayCompleted = dailySessions
      .filter((s) => s.is_completed)
      .reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);
    const weekPlanned = weeklySessions.reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);
    const weekCompleted = weeklySessions
      .filter((s) => s.is_completed)
      .reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);
    const allCompleted = sessions
      .filter((s) => s.is_completed)
      .reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);

    return { dayPlanned, dayCompleted, weekPlanned, weekCompleted, allCompleted };
  }, [dailySessions, weeklySessions, sessions]);

  const previewDuration = calculateDurationMinutes(form.start_time, form.end_time);

  const openCreate = (dateOverride = selectedDate) => {
    setEditingSession(null);
    setForm(makeDefaultForm(dateOverride));
    setModalOpen(true);
  };

  const openEdit = (session) => {
    setEditingSession(session);
    setForm({
      subject: session.subject,
      topic: session.topic || '',
      session_date: session.session_date,
      start_time: String(session.start_time).slice(0, 5),
      end_time: String(session.end_time).slice(0, 5),
      notes: session.notes || '',
      is_completed: Boolean(session.is_completed),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      toast.error('Please enter a subject.');
      return;
    }
    if (previewDuration <= 0) {
      toast.error('End time must be after start time.');
      return;
    }

    setSaving(true);
    try {
      if (editingSession) {
        const updated = await updateStudySession(user.id, editingSession.id, form);
        setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        toast.success('Study session updated.');
      } else {
        const created = await createStudySession(user.id, form);
        setSessions((prev) => [...prev, created].sort((a, b) => a.start_time.localeCompare(b.start_time)));
        toast.success('Study session added.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save study session.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (session) => {
    try {
      const updated = await toggleStudySessionCompleted(user.id, session.id, session.is_completed);
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      toast.error(err.message || 'Could not update session.');
    }
  };

  const handleDelete = async (sessionId) => {
    try {
      await deleteStudySession(user.id, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.info('Study session deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete study session.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Study Planner
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Schedule focused study blocks and track daily & weekly study duration accurately.
          </p>
        </div>
        <Button onClick={() => openCreate(selectedDate)} disabled={!isConfigured}>
          <Plus className="h-4 w-4" />
          Add Study Session
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected Day ({formatShortDate(selectedDate)})
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {formatDuration(totals.dayCompleted)}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {formatDuration(totals.dayPlanned)} planned
            </span>
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Selected Week Total</p>
          <p className="mt-1 font-display text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatDuration(totals.weekCompleted)}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {formatDuration(totals.weekPlanned)} planned
            </span>
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">All-Time Completed Study</p>
          <p className="mt-1 font-display text-2xl font-bold text-violet-600 dark:text-violet-400">
            {formatDuration(totals.allCompleted)}
          </p>
        </Card>
      </div>

      {/* Controls */}
      <Card padding="p-4" className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300" htmlFor="planner-date">
            Focus date:
          </label>
          <input
            id="planner-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || today)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
          {selectedDate !== today && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedDate(today)}>
              Today
            </Button>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'daily'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Daily View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'weekly'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Weekly View
          </button>
        </div>
      </Card>

      {/* Schedule Content */}
      {loading ? (
        <LoadingSpinner label="Loading study schedule..." />
      ) : viewMode === 'daily' ? (
        dailySessions.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title={`No sessions planned for ${formatShortDate(selectedDate)}`}
            description="Add a study session with start and end times to track your study hours."
            action={
              <Button onClick={() => openCreate(selectedDate)} disabled={!isConfigured}>
                <Plus className="h-4 w-4" />
                Schedule Session
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {dailySessions.map((session) => (
              <Card
                key={session.id}
                padding="p-4"
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(session)}
                    className={`mt-0.5 shrink-0 transition ${
                      session.is_completed
                        ? 'text-emerald-500'
                        : 'text-slate-400 hover:text-blue-500'
                    }`}
                    aria-label={session.is_completed ? 'Mark incomplete' : 'Mark completed'}
                  >
                    {session.is_completed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {session.subject}
                      </h3>
                      <Badge tone={session.is_completed ? 'green' : 'blue'}>
                        {session.is_completed ? 'Completed' : 'Planned'}
                      </Badge>
                      <Badge tone="purple">
                        <Clock className="h-3 w-3" />
                        {formatDuration(session.duration_minutes)}
                      </Badge>
                    </div>
                    {session.topic && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {session.topic}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)}
                    </p>
                    {session.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {session.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => openEdit(session)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    aria-label="Edit study session"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(session.id)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-500"
                    aria-label="Delete study session"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {weekDates.map((dateStr) => {
            const dayItems = sessions.filter((s) => s.session_date === dateStr);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === today;

            return (
              <Card
                key={dateStr}
                padding="p-3.5"
                className={`flex flex-col gap-3 ${
                  isSelected ? 'ring-2 ring-blue-500/50' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className="text-left"
                  >
                    <p
                      className={`text-xs font-bold ${
                        isToday ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {formatShortDate(dateStr)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreate(dateStr)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                    title="Add session on this day"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {dayItems.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No sessions</p>
                ) : (
                  <div className="space-y-2">
                    {dayItems.map((s) => (
                      <div
                        key={s.id}
                        className={`rounded-xl border p-2.5 text-xs ${
                          s.is_completed
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleCompleted(s)}
                            className="font-semibold text-left text-slate-900 hover:text-blue-600 dark:text-white"
                          >
                            {s.subject}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {String(s.start_time).slice(0, 5)}–{String(s.end_time).slice(0, 5)} (
                          {formatDuration(s.duration_minutes)})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSession ? 'Edit Study Session' : 'Add Study Session'}
        subtitle="Duration is calculated automatically from start and end times."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject"
              placeholder="e.g., Linear Algebra"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              required
            />
            <Input
              label="Date"
              type="date"
              value={form.session_date}
              onChange={(e) => setForm((f) => ({ ...f, session_date: e.target.value }))}
              required
            />
          </div>

          <Input
            label="Topic / Goal"
            placeholder="e.g., Eigenvalues & Diagonalization practice set"
            value={form.topic}
            onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start time"
              type="time"
              value={form.start_time}
              onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
              required
            />
            <Input
              label="End time"
              type="time"
              value={form.end_time}
              onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
              required
              error={previewDuration <= 0 ? 'End time must be later than start time' : undefined}
            />
          </div>

          <div className="rounded-xl bg-blue-500/10 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-300">
            Calculated duration: {previewDuration > 0 ? formatDuration(previewDuration) : 'Invalid range'}
          </div>

          <Textarea
            label="Session notes (optional)"
            rows={2}
            placeholder="Chapters or problem sets to cover..."
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.is_completed}
              onChange={(e) => setForm((f) => ({ ...f, is_completed: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Mark session as completed
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={previewDuration <= 0}>
              {editingSession ? 'Save Session' : 'Add Session'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
