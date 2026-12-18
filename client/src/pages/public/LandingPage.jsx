import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';

const FEATURES = [
  {
    icon: BookOpen,
    tag: 'Notes',
    to: '/app/notes',
    title: 'Notes Hub & PDF Preview',
    description:
      'Organize lecture notes by subject, bookmark key material, upload PDFs securely, and preview documents inline.',
  },
  {
    icon: CheckSquare,
    tag: 'Deadlines',
    to: '/app/tasks',
    title: 'Assignments & Deadlines',
    description:
      'Track pending, in-progress, and completed coursework with priority levels, overdue alerts, and live dashboard sync.',
  },
  {
    icon: CalendarClock,
    tag: 'Schedule',
    to: '/app/planner',
    title: 'Study Planner',
    description:
      'Schedule daily and weekly study blocks with timezone-safe duration tracking and session completion metrics.',
  },
  {
    icon: Sparkles,
    tag: 'AI Tutor',
    to: '/app/ai-assistant',
    title: 'AI Study Assistant',
    description:
      'Explain difficult concepts, summarize material, and generate practice questions or flashcards via a secure server proxy.',
  },
  {
    icon: Users,
    tag: 'Cohorts',
    to: '/app/groups',
    title: 'Study Groups',
    description:
      'Discover subject-based peer groups, collaborate with classmates, and share curated academic links and notes.',
  },
  {
    icon: Bell,
    tag: 'Alerts',
    to: '/app/notifications',
    title: 'Smart Reminders & Tracking',
    description:
      'Stay ahead with automated deadline alerts, daily study session reminders, and real-time productivity metrics.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Layers,
    title: 'Capture & organize coursework',
    detail:
      'Store subject notes, upload lecture PDFs, and keep assignments structured in one workspace.',
  },
  {
    step: '02',
    icon: Clock,
    title: 'Plan focused study blocks',
    detail:
      'Map your week in the Study Planner and track actual hours completed across every subject.',
  },
  {
    step: '03',
    icon: GraduationCap,
    title: 'Revise & collaborate',
    detail:
      'Use the AI Study Assistant for active recall and share resources inside peer Study Groups.',
  },
];

const PREVIEW_TABS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: Layers,
    to: '/app/dashboard',
    headline: 'Your live semester command center',
    summary:
      'Notes, pending deadlines, weekly study progress, and today’s schedule computed directly from your records.',
    highlights: [
      { label: 'Course Notes', value: 'Organized by Subject', tone: 'blue' },
      { label: 'Assignment Radar', value: 'Overdue & 48h Alerts', tone: 'amber' },
      { label: 'Study Tracker', value: 'Daily & Weekly Totals', tone: 'green' },
    ],
  },
  {
    id: 'notes',
    label: 'Notes & PDFs',
    icon: FileText,
    to: '/app/notes',
    headline: 'Private notes with inline PDF preview',
    summary:
      'Keep lecture summaries, important bookmarks, and uploaded PDFs protected under owner-only access rules.',
    highlights: [
      { label: 'Search & Filter', value: 'Title, Subject, Bookmarks', tone: 'blue' },
      { label: 'File Storage', value: 'Up to 10 MB per Document', tone: 'purple' },
      { label: 'Inline Viewer', value: 'Signed URL PDF Preview', tone: 'green' },
    ],
  },
  {
    id: 'planner',
    label: 'Study Planner',
    icon: CalendarClock,
    to: '/app/planner',
    headline: 'Timezone-safe daily & weekly scheduling',
    summary:
      'Plan focused blocks with exact start/end duration math and switch seamlessly between Daily and Weekly views.',
    highlights: [
      { label: 'Duration Math', value: 'Exact Minute Calculation', tone: 'blue' },
      { label: 'Views', value: 'Daily List & 7-Day Grid', tone: 'purple' },
      { label: 'Completion', value: 'One-Click Progress Sync', tone: 'green' },
    ],
  },
  {
    id: 'ai',
    label: 'AI Tutor',
    icon: Sparkles,
    to: '/app/ai-assistant',
    headline: 'Exam-focused study assistant',
    summary:
      'Switch between Ask a Doubt, Explain Topic, Summarize, Flashcards, and Practice Quiz modes with saved history.',
    highlights: [
      { label: 'Study Modes', value: '5 Tailored Prompts', tone: 'purple' },
      { label: 'Security', value: 'Server-Side API Proxy', tone: 'blue' },
      { label: 'History', value: 'Saved Study Threads', tone: 'green' },
    ],
  },
];

const STUDENT_TRACKS = [
  'College & University Courses',
  'Engineering & CS Labs',
  'Midterm & Final Exam Prep',
  'Peer Cohort Study',
  'Daily & Weekly Study Tracking',
];

export default function LandingPage() {
  const { user: rawUser, isEmailCodeVerified } = useAuth();
  const user = rawUser && isEmailCodeVerified ? rawUser : null;
  const [activeTabId, setActiveTabId] = useState('dashboard');
  const activeTab = PREVIEW_TABS.find((t) => t.id === activeTabId) || PREVIEW_TABS[0];

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative border-b border-[#d9eaeb] dark:border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-500/25 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-sky-700 shadow-2xs backdrop-blur-xs dark:border-blue-500/25 dark:bg-slate-900/70 dark:text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              All-in-One Academic Workspace · Protected by Row Level Security
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Everything a student needs,{' '}
              <span className="bg-gradient-to-r from-sky-600 to-emerald-500 bg-clip-text text-transparent dark:from-blue-500 dark:to-violet-500">
                in one place.
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              StudentVerse X brings your notes, assignment deadlines, study schedule, AI tutor,
              peer study groups, and deadline reminders into one distraction-free platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              {user ? (
                <Link to="/app/dashboard">
                  <Button size="lg">
                    Go to Your Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg">
                      Start Free Workspace
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
              <a href="#features">
                <Button variant="ghost" size="lg">
                  Explore Features
                </Button>
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Private user-owned notes & tasks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Light & dark academic themes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Mobile-first responsive design
              </span>
            </div>
          </div>

          {/* Interactive Workspace Preview Frame */}
          <div className="mx-auto mt-12 max-w-5xl">
            <Card
              glass
              padding="p-0"
              className="svx-card-enter overflow-hidden border-[#cde2e4] shadow-xl dark:border-slate-800"
            >
              {/* Window Top Bar & Interactive Module Tabs */}
              <div className="flex flex-col justify-between gap-3 border-b border-[#d9eaeb] bg-white/70 px-4 py-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Interactive Module Preview
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PREVIEW_TABS.map((tab) => {
                    const TabIcon = tab.icon;
                    const selected = tab.id === activeTab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTabId(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                          selected
                            ? 'bg-gradient-to-r from-sky-600 to-emerald-500 text-white shadow-xs dark:from-blue-600 dark:to-violet-600'
                            : 'text-slate-600 hover:bg-[#e8f3f3] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preview Body */}
              <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-5 lg:items-center">
                <div className="space-y-4 lg:col-span-2">
                  <Badge tone="blue">Workspace Preview</Badge>
                  <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                    {activeTab.headline}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {activeTab.summary}
                  </p>
                  <Link to={user ? activeTab.to : '/register'} className="inline-block pt-1">
                    <Button size="sm">
                      {user ? `Open ${activeTab.label}` : 'Try This Module'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:col-span-3">
                  {activeTab.highlights.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#d9eaeb] bg-white/90 p-4 shadow-2xs transition-transform duration-150 hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-950/70"
                    >
                      <Badge tone={item.tone}>{item.label}</Badge>
                      <p className="mt-3 font-display text-sm font-bold text-slate-900 dark:text-white">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Student Track Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {STUDENT_TRACKS.map((track) => (
                <span
                  key={track}
                  className="rounded-full border border-[#d9eaeb] bg-white/75 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300"
                >
                  {track}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-blue-400">
            Core Modules
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Focused tools for real student workflows
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Every feature connects to your personal academic records — no clutter, no dummy
            metrics.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <Link key={feat.title} to={user ? feat.to : '/register'} className="block">
                <Card
                  interactive
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="svx-card-enter group h-full flex flex-col justify-between"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/15 to-emerald-500/15 text-sky-600 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 dark:from-blue-600/15 dark:to-violet-600/15 dark:text-blue-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge tone="neutral">{feat.tag}</Badge>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {feat.description}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-blue-400">
                    <span>{user ? 'Open module' : 'Get started'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workflow Section */}
      <section
        id="workflow"
        className="border-y border-[#d9eaeb] bg-[#e8f3f3]/55 py-16 dark:border-slate-800/80 dark:bg-slate-900/30"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-violet-400">
              How it works
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
              From semester syllabus to exam readiness
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const StepIcon = item.icon;
              return (
                <Card
                  key={item.step}
                  glass
                  interactive
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="svx-card-enter group"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-block font-display text-2xl font-extrabold text-sky-600/80 transition-transform duration-200 group-hover:scale-110 dark:text-blue-400/80">
                      {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:bg-blue-500/10 dark:text-blue-400">
                      <StepIcon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.detail}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-600 to-emerald-600 px-6 py-12 text-center text-white shadow-xl sm:px-12 dark:from-blue-600 dark:to-violet-600">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />
          <div className="relative">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Ready to organize your semester?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-sky-50 dark:text-blue-100">
              Create your StudentVerse X account and bring clarity to every lecture, deadline, and
              study session.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to={user ? '/app/dashboard' : '/register'}>
                <Button variant="secondary" size="lg">
                  {user ? 'Open Dashboard' : 'Create Your Account'}
                </Button>
              </Link>
              <Link to="/contact">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20 dark:border-white/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                >
                  Contact Support
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
