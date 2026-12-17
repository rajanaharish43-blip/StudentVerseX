import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonGrid } from '../../components/ui/LoadingState';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { listNotes } from '../../services/notesService';
import { listTasks } from '../../services/tasksService';
import { listStudySessions } from '../../services/plannerService';
import { syncAcademicNotifications } from '../../services/notificationsService';
import {
  formatDateTime,
  formatDuration,
  formatShortDate,
  formatTime12h,
  getLocalDateString,
  getWeekDates,
  isTaskOverdue,
} from '../../utils/dateTime';

export default function DashboardPage() {
  const { user, profile, settings, isConfigured } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    async function loadDashboard() {
      if (!userId || !isConfigured) {
        if (active) setLoading(false);
        return;
      }
      try {
        const [notesData, tasksData, sessionsData] = await Promise.all([
          listNotes(userId),
          listTasks(userId),
          listStudySessions(userId),
        ]);
        if (!active) return;
        setNotes(notesData);
        setTasks(tasksData);
        setSessions(sessionsData);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user?.id, isConfigured, toast]);

  useEffect(() => {
    const userId = user?.id;
    if (!userId || !isConfigured) return;
    syncAcademicNotifications(userId, settings)
      .then(() => window.dispatchEvent(new Event('svx-notifications-updated')))
      .catch(() => {});
  }, [user?.id, isConfigured, settings]);

  const today = getLocalDateString();
  const weekDates = useMemo(() => getWeekDates(today), [today]);

  const stats = useMemo(() => {
    const totalNotes = notes.length;
    const pendingTasks = tasks.filter((t) => t.status !== 'completed');
    const completedTasks = tasks.filter((t) => t.status === 'completed');
    const overdueCount = pendingTasks.filter((t) => isTaskOverdue(t)).length;

    const completedSessions = sessions.filter((s) => s.is_completed);
    const totalCompletedMinutes = completedSessions.reduce(
      (sum, s) => sum + (Number(s.duration_minutes) || 0),
      0
    );

    const todaySessions = sessions.filter((s) => s.session_date === today);

    const weeklyBreakdown = weekDates.map((dateStr) => {
      const daySessions = sessions.filter((s) => s.session_date === dateStr);
      const completedMins = daySessions
        .filter((s) => s.is_completed)
        .reduce((acc, s) => acc + (Number(s.duration_minutes) || 0), 0);
      const plannedMins = daySessions.reduce(
        (acc, s) => acc + (Number(s.duration_minutes) || 0),
        0
      );
      return {
        dateStr,
        label: formatShortDate(dateStr).split(',')[0],
        completedMins,
        plannedMins,
      };
    });

    const weeklyCompletedMinutes = weeklyBreakdown.reduce((acc, d) => acc + d.completedMins, 0);
    const weeklyPlannedMinutes = weeklyBreakdown.reduce((acc, d) => acc + d.plannedMins, 0);

    const upcomingDeadlines = pendingTasks
      .filter((t) => t.due_date)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 5);

    return {
      totalNotes,
      pendingCount: pendingTasks.length,
      completedCount: completedTasks.length,
      overdueCount,
      totalCompletedMinutes,
      todaySessions,
      weeklyBreakdown,
      weeklyCompletedMinutes,
      weeklyPlannedMinutes,
      upcomingDeadlines,
    };
  }, [notes, tasks, sessions, today, weekDates]);

  const maxWeeklyMinutes = Math.max(
    60,
    ...stats.weeklyBreakdown.map((d) => Math.max(d.completedMins, d.plannedMins))
  );

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Student';

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card glass className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Academic Overview
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {displayName}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {profile?.university || profile?.degree
              ? [profile.degree, profile.university, profile.academic_year].filter(Boolean).join(' • ')
              : 'Track your real-time notes, deadlines, and study sessions from one place.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/app/notes">
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4" />
              New Note
            </Button>
          </Link>
          <Link to="/app/tasks">
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4" />
              Add Assignment
            </Button>
          </Link>
          <Link to="/app/ai-assistant">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              Ask AI Tutor
            </Button>
          </Link>
        </div>
      </Card>

      {/* KPI Metrics (100% real database counts) */}
      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card interactive className="svx-card-enter group flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Notes</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                {stats.totalNotes}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {notes.filter((n) => n.is_bookmarked).length} bookmarked
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 transition-transform duration-200 group-hover:scale-110 dark:bg-blue-500/10 dark:text-blue-400">
              <BookOpen className="h-5 w-5" />
            </div>
          </Card>

          <Card
            interactive
            className="svx-card-enter group flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pending Assignments
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                {stats.pendingCount}
              </p>
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {stats.overdueCount > 0 ? `${stats.overdueCount} overdue` : 'No overdue tasks'}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 transition-transform duration-200 group-hover:scale-110 dark:text-amber-400">
              <CheckSquare className="h-5 w-5" />
            </div>
          </Card>

          <Card
            interactive
            className="svx-card-enter group flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Completed Assignments
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                {stats.completedCount}
              </p>
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                {tasks.length > 0
                  ? `${Math.round((stats.completedCount / tasks.length) * 100)}% completion rate`
                  : 'No tasks recorded yet'}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 transition-transform duration-200 group-hover:scale-110 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Study Hours
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                {(stats.totalCompletedMinutes / 60).toFixed(1)}h
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatDuration(stats.weeklyCompletedMinutes)} completed this week
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Clock className="h-5 w-5" />
            </div>
          </Card>
        </div>
      )}

      {/* Main Grid: Today's Schedule + Weekly Productivity + Upcoming Deadlines */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Weekly Productivity */}
        <Card className="lg:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Weekly Study Productivity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed vs planned study time ({formatDuration(stats.weeklyCompletedMinutes)} of{' '}
                {formatDuration(stats.weeklyPlannedMinutes)} planned)
              </p>
            </div>
            <Link
              to="/app/planner"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Open Planner <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-2">
            {stats.weeklyBreakdown.map((day) => {
              const plannedPct = Math.round((day.plannedMins / maxWeeklyMinutes) * 100);
              const completedPct = Math.round((day.completedMins / maxWeeklyMinutes) * 100);
              const isToday = day.dateStr === today;

              return (
                <div key={day.dateStr} className="flex flex-col items-center gap-2">
                  <div className="relative flex h-36 w-full max-w-10 items-end justify-center overflow-hidden rounded-xl bg-slate-100 p-1 dark:bg-slate-800/70">
                    {day.plannedMins > 0 && (
                      <div
                        style={{ height: `${Math.max(8, plannedPct)}%` }}
                        className="absolute bottom-1 left-1 right-1 rounded-lg bg-blue-500/20"
                        title={`Planned: ${formatDuration(day.plannedMins)}`}
                      />
                    )}
                    {day.completedMins > 0 && (
                      <div
                        style={{ height: `${Math.max(8, completedPct)}%` }}
                        className="relative z-10 w-full rounded-lg bg-gradient-to-t from-blue-600 to-violet-500 transition-all"
                        title={`Completed: ${formatDuration(day.completedMins)}`}
                      />
                    )}
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-xs font-semibold ${
                        isToday ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {day.label}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {day.completedMins > 0 ? formatDuration(day.completedMins) : '0m'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Quick Access Tools */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Quick Access
            </h3>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </div>
          <div className="grid gap-2.5">
            {[
              {
                to: '/app/notes',
                title: 'Notes Hub',
                sub: 'Organize notes & preview PDFs',
                icon: BookOpen,
              },
              {
                to: '/app/tasks',
                title: 'Assignments & Tasks',
                sub: 'Manage priorities & due dates',
                icon: CheckSquare,
              },
              {
                to: '/app/planner',
                title: 'Study Planner',
                sub: 'Schedule daily study sessions',
                icon: CalendarClock,
              },
              {
                to: '/app/ai-assistant',
                title: 'AI Study Assistant',
                sub: 'Explain concepts & practice quizzes',
                icon: Sparkles,
              },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group flex items-center gap-3 rounded-xl border border-[#d9eaeb] p-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-400/60 hover:bg-[#e8f3f3]/50 active:translate-y-0 dark:border-slate-800 dark:hover:border-blue-500/40 dark:hover:bg-slate-800/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 transition-transform duration-150 group-hover:scale-110 dark:bg-blue-500/10 dark:text-blue-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {tool.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{tool.sub}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-sky-600 dark:group-hover:text-blue-400" />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Today's Study Schedule & Upcoming Deadlines */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Today&apos;s Study Schedule
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{formatShortDate(today)}</p>
            </div>
            <Link
              to="/app/planner"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Manage schedule
            </Link>
          </div>

          {stats.todaySessions.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No sessions scheduled for today"
              description="Plan a focused study block in your Study Planner to build momentum."
              action={
                <Link to="/app/planner">
                  <Button size="sm">Schedule Session</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {stats.todaySessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {session.subject}
                      </p>
                      <Badge tone={session.is_completed ? 'green' : 'blue'}>
                        {session.is_completed ? 'Completed' : 'Scheduled'}
                      </Badge>
                    </div>
                    {session.topic && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {session.topic}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatTime12h(session.start_time)} – {formatTime12h(session.end_time)} (
                      {formatDuration(session.duration_minutes)})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Upcoming Deadlines
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pending & in-progress assignments sorted by due date
              </p>
            </div>
            <Link
              to="/app/tasks"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all tasks
            </Link>
          </div>

          {stats.upcomingDeadlines.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No upcoming deadlines"
              description="Add assignments with due dates to keep track of every submission."
              action={
                <Link to="/app/tasks">
                  <Button size="sm">Add Assignment</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {stats.upcomingDeadlines.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {overdue && <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {task.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {task.subject} • Due {formatDateTime(task.due_date)}
                      </p>
                    </div>
                    <Badge tone={overdue ? 'red' : task.priority === 'urgent' ? 'red' : 'purple'}>
                      {overdue ? 'Overdue' : task.priority}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
