import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { updateUserSettings } from '../../services/profileService';

export default function SettingsPage() {
  const { user, settings, setSettings, updatePassword, signOut, isConfigured } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    theme: theme || 'light',
    email_notifications: true,
    deadline_reminders: true,
    study_reminders: true,
    group_updates: true,
    reminder_hours_before: 24,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPwd, setUpdatingPwd] = useState(false);

  useEffect(() => {
    if (settings) {
      setPrefs({
        theme: settings.theme || 'light',
        email_notifications: settings.email_notifications ?? true,
        deadline_reminders: settings.deadline_reminders ?? true,
        study_reminders: settings.study_reminders ?? true,
        group_updates: settings.group_updates ?? true,
        reminder_hours_before: settings.reminder_hours_before ?? 24,
      });
    }
  }, [settings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setTheme(prefs.theme);
    setSavingPrefs(true);
    try {
      const updated = await updateUserSettings(user.id, prefs);
      if (updated) setSettings(updated);
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(err.message || 'Could not save settings.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setUpdatingPwd(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not update password.');
    } finally {
      setUpdatingPwd(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Failed to sign out.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Customize theme, notification preferences, and account security.
        </p>
      </div>

      {/* Appearance & Notification Preferences */}
      <Card padding="p-6">
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Appearance & Notification Preferences
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Theme"
              value={prefs.theme}
              onChange={(e) => {
                const nextTheme = e.target.value;
                setPrefs((p) => ({ ...p, theme: nextTheme }));
                setTheme(nextTheme);
              }}
            >
              <option value="dark">Dark Theme</option>
              <option value="light">Light Theme</option>
              <option value="system">Match System</option>
            </Select>

            <Select
              label="Assignment deadline alert window"
              value={prefs.reminder_hours_before}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, reminder_hours_before: Number(e.target.value) }))
              }
            >
              <option value={6}>6 hours before due</option>
              <option value={12}>12 hours before due</option>
              <option value={24}>24 hours before due</option>
              <option value={48}>48 hours before due</option>
              <option value={72}>72 hours before due</option>
            </Select>
          </div>

          <div className="space-y-3 pt-1">
            {[
              {
                key: 'deadline_reminders',
                label: 'Assignment deadline reminders',
                desc: 'Generate notifications for overdue and upcoming assignments.',
              },
              {
                key: 'study_reminders',
                label: 'Daily study session reminders',
                desc: 'Show reminders for scheduled sessions in your Study Planner.',
              },
              {
                key: 'group_updates',
                label: 'Study group activity alerts',
                desc: 'Receive alerts for updates in groups you have joined.',
              },
              {
                key: 'email_notifications',
                label: 'Email digest preference',
                desc: 'Save preference for future scheduled email summaries.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={savingPrefs} disabled={!isConfigured}>
              <Save className="h-4 w-4" />
              Save Preferences
            </Button>
          </div>
        </form>
      </Card>

      {/* Account Password */}
      <Card padding="p-6">
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Change Password
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm new password"
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="outline" loading={updatingPwd} disabled={!isConfigured}>
              <KeyRound className="h-4 w-4" />
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      {/* Session / Sign Out */}
      <Card padding="p-6" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Session Management
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Signed in as {user?.email}. Sign out securely from this device.
          </p>
        </div>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </Card>
    </div>
  );
}
