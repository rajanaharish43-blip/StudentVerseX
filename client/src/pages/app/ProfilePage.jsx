import { useEffect, useState } from 'react';
import { Camera, Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { updateProfile, uploadAvatar } from '../../services/profileService';

export default function ProfilePage() {
  const { user, profile, refreshProfile, isConfigured } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    full_name: '',
    university: '',
    degree: '',
    academic_year: '',
    bio: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        university: profile.university || '',
        degree: profile.degree || '',
        academic_year: profile.academic_year || '',
        bio: profile.bio || '',
      });
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error('Full name is required.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(user.id, form);
      await refreshProfile();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Profile image must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setUploadingAvatar(true);
    try {
      await uploadAvatar(user.id, file);
      await refreshProfile();
      toast.success('Profile picture updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to upload avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const displayName = form.full_name || user?.email?.split('@')[0] || 'Student';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Student Profile
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your academic identity and profile photo.
        </p>
      </div>

      <Card className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-blue-500/30"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {displayName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
          <div className="mt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
              <Camera className="h-4 w-4" />
              {uploadingAvatar ? 'Uploading...' : 'Upload New Photo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                disabled={!isConfigured || uploadingAvatar}
                onChange={handleAvatarChange}
              />
            </label>
          </div>
        </div>
      </Card>

      <Card padding="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              required
            />
            <Input label="Email (read-only)" value={user?.email || ''} disabled />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="University / College"
              placeholder="e.g., National Institute of Technology"
              value={form.university}
              onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
            />
            <Input
              label="Degree / Major"
              placeholder="e.g., B.Tech Computer Science"
              value={form.degree}
              onChange={(e) => setForm((f) => ({ ...f, degree: e.target.value }))}
            />
          </div>

          <Input
            label="Academic Year / Semester"
            placeholder="e.g., 3rd Year — Semester 6"
            value={form.academic_year}
            onChange={(e) => setForm((f) => ({ ...f, academic_year: e.target.value }))}
          />

          <Textarea
            label="Bio & Study Goals"
            rows={3}
            placeholder="Courses, career interests, or semester goals..."
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={!isConfigured}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
