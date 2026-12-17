import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, Settings, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingState';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  syncAcademicNotifications,
} from '../../services/notificationsService';

const TYPE_TONE = {
  deadline: 'red',
  study_reminder: 'blue',
  group: 'purple',
  system: 'neutral',
};

export default function NotificationsPage() {
  const { user, settings, isConfigured } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | unread

  const userId = user?.id;
  const load = useCallback(
    async (runSync = false) => {
      if (!userId || !isConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        if (runSync) {
          await syncAcademicNotifications(userId, settings);
        }
        const data = await listNotifications(userId);
        setItems(data);
        window.dispatchEvent(new Event('svx-notifications-updated'));
      } catch (err) {
        toast.error(err.message || 'Failed to load notifications.');
      } finally {
        setLoading(false);
      }
    },
    [userId, isConfigured, settings, toast]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      if (!userId || !isConfigured) {
        if (active) setLoading(false);
        return;
      }
      try {
        await syncAcademicNotifications(userId, settings);
        const data = await listNotifications(userId);
        if (active) {
          setItems(data);
          window.dispatchEvent(new Event('svx-notifications-updated'));
        }
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load notifications.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [userId, isConfigured, settings, toast]);

  const filtered = useMemo(() => {
    if (filter === 'unread') return items.filter((n) => !n.is_read);
    return items;
  }, [items, filter]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const handleToggleRead = async (item) => {
    try {
      const updated = await markNotificationRead(user.id, item.id, !item.is_read);
      setItems((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      window.dispatchEvent(new Event('svx-notifications-updated'));
    } catch (err) {
      toast.error(err.message || 'Failed to update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(user.id);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      window.dispatchEvent(new Event('svx-notifications-updated'));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message || 'Failed to mark notifications read.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(user.id, id);
      setItems((prev) => prev.filter((n) => n.id !== id));
      window.dispatchEvent(new Event('svx-notifications-updated'));
    } catch (err) {
      toast.error(err.message || 'Failed to delete notification.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Notifications
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Deadline reminders, study schedule alerts, and platform updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => load(true)} disabled={!isConfigured}>
            <RefreshCw className="h-4 w-4" />
            Check Deadlines
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={!isConfigured || unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
          <Link to="/app/settings">
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
              Preferences
            </Button>
          </Link>
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === 'unread' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Upcoming task deadlines and today's study sessions automatically appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card
              key={item.id}
              padding="p-4"
              className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-center ${
                !item.is_read ? 'border-blue-500/40 bg-blue-500/5' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!item.is_read && (
                    <span className="h-2 w-2 rounded-full bg-blue-500" aria-label="Unread" />
                  )}
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <Badge tone={TYPE_TONE[item.type] || 'neutral'}>
                    {item.type.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.message}</p>
                <p className="text-[11px] text-slate-400">
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {item.action_url && (
                  <Link to={item.action_url}>
                    <Button variant="outline" size="sm">
                      Open
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={() => handleToggleRead(item)}>
                  {item.is_read ? 'Mark Unread' : 'Mark Read'}
                </Button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
