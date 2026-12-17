import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Link2,
  LogOut,
  Plus,
  Search,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingState';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createStudyGroup,
  deleteGroupResource,
  deleteStudyGroup,
  getGroupDetails,
  joinStudyGroup,
  leaveStudyGroup,
  listStudyGroups,
  shareGroupResource,
} from '../../services/groupsService';

export default function StudyGroupsPage() {
  const { user, isConfigured } = useAuth();
  const { toast } = useToast();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('discover'); // discover | mine
  const [search, setSearch] = useState('');

  // Create group modal
  const [createOpen, setCreateOpen] = useState(false);
  const [groupForm, setGroupForm] = useState({
    name: '',
    subject: '',
    description: '',
    max_members: 50,
    is_public: true,
  });
  const [creating, setCreating] = useState(false);

  // Group details modal
  const [activeGroup, setActiveGroup] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupResources, setGroupResources] = useState([]);
  const [resourceForm, setResourceForm] = useState({
    title: '',
    resource_type: 'note',
    url: '',
    content: '',
  });
  const [sharing, setSharing] = useState(false);

  const userId = user?.id;
  const loadGroups = useCallback(async () => {
    if (!userId || !isConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await listStudyGroups(userId);
      setGroups(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load study groups.');
    } finally {
      setLoading(false);
    }
  }, [userId, isConfigured, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!userId || !isConfigured) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await listStudyGroups(userId);
        if (active) setGroups(data);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load study groups.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [userId, isConfigured, toast]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (tab === 'mine' && !g.isMember) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
      );
    });
  }, [groups, tab, search]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) return;
    setCreating(true);
    try {
      await createStudyGroup(user.id, groupForm);
      toast.success('Study group created!');
      setCreateOpen(false);
      setGroupForm({ name: '', subject: '', description: '', max_members: 50, is_public: true });
      await loadGroups();
    } catch (err) {
      toast.error(err.message || 'Could not create study group.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (group) => {
    try {
      await joinStudyGroup(user.id, group.id);
      toast.success(`Joined ${group.name}`);
      await loadGroups();
    } catch (err) {
      toast.error(err.message || 'Could not join group.');
    }
  };

  const handleLeave = async (group) => {
    try {
      await leaveStudyGroup(user.id, group.id);
      toast.info(`Left ${group.name}`);
      if (activeGroup?.id === group.id) setActiveGroup(null);
      await loadGroups();
    } catch (err) {
      toast.error(err.message || 'Could not leave group.');
    }
  };

  const handleDeleteGroup = async (group) => {
    try {
      await deleteStudyGroup(group.id);
      toast.info(`Deleted ${group.name}`);
      setActiveGroup(null);
      await loadGroups();
    } catch (err) {
      toast.error(err.message || 'Could not delete group.');
    }
  };

  const openDetails = async (group) => {
    setActiveGroup(group);
    setDetailsLoading(true);
    try {
      const data = await getGroupDetails(group.id);
      setGroupMembers(data.members);
      setGroupResources(data.resources);
    } catch (err) {
      toast.error(err.message || 'Failed to load group details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleShareResource = async (e) => {
    e.preventDefault();
    if (!resourceForm.title.trim()) return;
    setSharing(true);
    try {
      await shareGroupResource(user.id, activeGroup.id, resourceForm);
      setResourceForm({ title: '', resource_type: 'note', url: '', content: '' });
      const data = await getGroupDetails(activeGroup.id);
      setGroupResources(data.resources);
      toast.success('Resource shared with group.');
    } catch (err) {
      toast.error(err.message || 'Could not share resource.');
    } finally {
      setSharing(false);
    }
  };

  const handleDeleteResource = async (resourceId) => {
    try {
      await deleteGroupResource(resourceId);
      setGroupResources((prev) => prev.filter((r) => r.id !== resourceId));
      toast.info('Resource removed.');
    } catch (err) {
      toast.error(err.message || 'Could not remove resource.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Study Groups
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Collaborate with peers, join subject cohorts, and share study resources securely.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} disabled={!isConfigured}>
          <Plus className="h-4 w-4" />
          Create Group
        </Button>
      </div>

      {/* Filters */}
      <Card padding="p-4" className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'discover'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Discover All
          </button>
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'mine' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            My Groups ({groups.filter((g) => g.isMember).length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search groups or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </Card>

      {/* Group Cards */}
      {loading ? (
        <LoadingSpinner label="Loading study groups..." />
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          icon={Users}
          title={tab === 'mine' ? 'You have not joined any groups yet' : 'No study groups found'}
          description="Create a study group for your course or join an existing public group."
          action={
            <Button onClick={() => setCreateOpen(true)} disabled={!isConfigured}>
              <Plus className="h-4 w-4" />
              Create Study Group
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGroups.map((group, idx) => (
            <Card
              key={group.id}
              interactive
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
              className="svx-card-enter flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="purple">{group.subject}</Badge>
                  <Badge tone={group.is_public ? 'blue' : 'neutral'}>
                    {group.is_public ? 'Public' : 'Private'}
                  </Badge>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                  {group.name}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">
                  {group.description || 'Collaborative academic study group.'}
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {group.memberCount} / {group.max_members} members
                  </span>
                  {group.userRole && <Badge tone="green">{group.userRole}</Badge>}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => openDetails(group)}
                  >
                    View Details
                  </Button>
                  {group.isMember ? (
                    group.userRole !== 'owner' && (
                      <Button variant="ghost" size="sm" onClick={() => handleLeave(group)}>
                        <LogOut className="h-3.5 w-3.5" />
                        Leave
                      </Button>
                    )
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleJoin(group)}
                      disabled={group.memberCount >= group.max_members}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Join
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Group Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Study Group"
        subtitle="You will automatically be assigned as the group owner."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <Input
            label="Group Name"
            placeholder="e.g., CS301 Algorithms Prep"
            value={groupForm.name}
            onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject"
              placeholder="e.g., Algorithms"
              value={groupForm.subject}
              onChange={(e) => setGroupForm((f) => ({ ...f, subject: e.target.value }))}
              required
            />
            <Input
              label="Max Members"
              type="number"
              min={2}
              max={500}
              value={groupForm.max_members}
              onChange={(e) => setGroupForm((f) => ({ ...f, max_members: e.target.value }))}
            />
          </div>
          <Textarea
            label="Description"
            rows={3}
            placeholder="What will this group focus on?"
            value={groupForm.description}
            onChange={(e) => setGroupForm((f) => ({ ...f, description: e.target.value }))}
          />
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={groupForm.is_public}
              onChange={(e) => setGroupForm((f) => ({ ...f, is_public: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Discoverable in Public Directory
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Group
            </Button>
          </div>
        </form>
      </Modal>

      {/* Group Details Modal */}
      <Modal
        open={Boolean(activeGroup)}
        onClose={() => setActiveGroup(null)}
        title={activeGroup?.name || 'Group Details'}
        subtitle={activeGroup ? `${activeGroup.subject} • ${activeGroup.description}` : ''}
        maxWidth="max-w-3xl"
      >
        {detailsLoading ? (
          <LoadingSpinner label="Loading group members & resources..." />
        ) : (
          <div className="space-y-6">
            {/* Members */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Members ({groupMembers.length})
                </h3>
                {activeGroup?.userRole === 'owner' && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDeleteGroup(activeGroup)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Group
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {groupMembers.map((m) => (
                  <div
                    key={m.id}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-800"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {m.profiles?.full_name || 'Student'}
                    </span>
                    <Badge tone={m.role === 'owner' ? 'purple' : 'neutral'}>{m.role}</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Resources */}
            <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Shared Academic Resources
              </h3>

              {!activeGroup?.isMember ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  Join this study group to view and share academic links and notes with members.
                </div>
              ) : (
                <>
                  <form
                    onSubmit={handleShareResource}
                    className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <Input
                          label="Resource Title"
                          placeholder="e.g., Week 4 Dynamic Programming Slides"
                          value={resourceForm.title}
                          onChange={(e) =>
                            setResourceForm((f) => ({ ...f, title: e.target.value }))
                          }
                          required
                        />
                      </div>
                      <Select
                        label="Type"
                        value={resourceForm.resource_type}
                        onChange={(e) =>
                          setResourceForm((f) => ({ ...f, resource_type: e.target.value }))
                        }
                      >
                        <option value="note">Study Note</option>
                        <option value="link">External Link</option>
                      </Select>
                    </div>

                    {resourceForm.resource_type === 'link' && (
                      <Input
                        label="Resource URL"
                        type="url"
                        placeholder="https://..."
                        value={resourceForm.url}
                        onChange={(e) => setResourceForm((f) => ({ ...f, url: e.target.value }))}
                        required
                      />
                    )}

                    <Textarea
                      label="Summary / Content"
                      rows={2}
                      placeholder="Key takeaways or description for group members..."
                      value={resourceForm.content}
                      onChange={(e) => setResourceForm((f) => ({ ...f, content: e.target.value }))}
                    />

                    <Button type="submit" size="sm" loading={sharing}>
                      <Share2 className="h-3.5 w-3.5" />
                      Share with Group
                    </Button>
                  </form>

                  {groupResources.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No resources shared in this group yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {groupResources.map((res) => (
                        <div
                          key={res.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge tone={res.resource_type === 'link' ? 'blue' : 'purple'}>
                                {res.resource_type === 'link' ? (
                                  <Link2 className="h-3 w-3" />
                                ) : null}
                                {res.resource_type}
                              </Badge>
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {res.title}
                              </p>
                            </div>
                            {res.content && (
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                {res.content}
                              </p>
                            )}
                            {res.url && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                              >
                                Open resource <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            <p className="text-[11px] text-slate-400">
                              Shared by {res.profiles?.full_name || 'Member'} •{' '}
                              {new Date(res.created_at).toLocaleDateString()}
                            </p>
                          </div>

                          {(res.shared_by === user?.id || activeGroup?.userRole === 'owner') && (
                            <button
                              type="button"
                              onClick={() => handleDeleteResource(res.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                              aria-label="Delete shared resource"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
