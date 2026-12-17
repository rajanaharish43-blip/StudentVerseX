import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import BackgroundBackdrop from '../components/common/BackgroundBackdrop';
import AiAssistantMiniCard from '../components/common/AiAssistantMiniCard';
import SupabaseNotice from '../components/common/SupabaseNotice';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { listNotifications } from '../services/notificationsService';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/app/dashboard', icon: LayoutDashboard },
  { label: 'Notes Hub', to: '/app/notes', icon: BookOpen },
  { label: 'Assignments', to: '/app/tasks', icon: CheckSquare },
  { label: 'Study Planner', to: '/app/planner', icon: CalendarClock },
  { label: 'AI Assistant', to: '/app/ai-assistant', icon: Sparkles },
  { label: 'Study Groups', to: '/app/groups', icon: Users },
  { label: 'Notifications', to: '/app/notifications', icon: Bell, showBadge: true },
  { label: 'Profile', to: '/app/profile', icon: User },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, profile, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      if (!user) return;
      try {
        const items = await listNotifications(user.id);
        if (active) {
          setUnreadCount(items.filter((n) => !n.is_read).length);
        }
      } catch {
        // Ignore transient badge error
      }
    }
    loadUnread();
    const handler = () => loadUnread();
    window.addEventListener('svx-notifications-updated', handler);
    return () => {
      active = false;
      window.removeEventListener('svx-notifications-updated', handler);
    };
  }, [user, location.pathname]);

  const handleLogout = async () => {
    try {
      await signOut();
      toast.info('You have been signed out.');
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Failed to sign out');
    }
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Student';
  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[#d9eaeb] px-5 dark:border-slate-800">
        <Logo to="/app/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 svx-scrollbar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/15 to-emerald-500/15 text-sky-700 shadow-2xs dark:from-blue-600/15 dark:to-violet-600/15 dark:text-blue-300'
                    : 'text-slate-600 hover:translate-x-1 hover:bg-[#e8f3f3]/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-sky-600 to-emerald-500 dark:from-blue-500 dark:to-violet-500"
                    />
                  )}
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                    {item.label}
                  </span>
                  {item.showBadge && unreadCount > 0 && (
                    <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-blue-600">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#d9eaeb] p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-[#e8f3f3]/80 px-3 py-2.5 dark:bg-slate-800/50">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-blue-500/30"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {displayName}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="group flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-600 transition-all duration-150 hover:bg-rose-500/10 active:scale-[0.98] dark:text-rose-400"
        >
          <LogOut className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative isolate min-h-screen bg-[#f4f9f9] text-slate-900 dark:bg-[#090d16] dark:text-slate-100 lg:flex">
      <BackgroundBackdrop variant="workspace" />
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#d9eaeb] bg-white dark:border-slate-800 dark:bg-[#0c1220] lg:block lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="svx-fade-in fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="svx-slide-in-left h-full w-72 border-r border-[#d9eaeb] bg-white dark:border-slate-800 dark:bg-[#0c1220]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#d9eaeb] px-4 svx-glass sm:px-6 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                {currentNav?.label || 'Workspace'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/app/notifications"
              className="group relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d9eaeb] bg-white text-slate-700 transition-all duration-150 hover:bg-[#e8f3f3] active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white dark:bg-blue-600">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
          <SupabaseNotice />
          <Outlet />
        </main>
      </div>
      <AiAssistantMiniCard />
    </div>
  );
}
