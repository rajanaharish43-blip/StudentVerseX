import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Plus,
  Trash2,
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
  createTask,
  deleteTask,
  listTasks,
  setTaskStatus,
  updateTask,
} from '../../services/tasksService';
import {
  formatDateTime,
  isTaskDueSoon,
  isTaskOverdue,
  toDateTimeLocalValue,
} from '../../utils/dateTime';

const EMPTY_FORM = {
  title: '',
  subject: 'General',
  description: '',
  due_date: '',
  priority: 'medium',
  status: 'pending',
};

const PRIORITY_RANK = { urgent: 4, high: 3, medium: 2, low: 1 };
const PRIORITY_TONE = { urgent: 'red', high: 'amber', medium: 'blue', low: 'neutral' };

export default function AssignmentsPage() {
  const { user, isConfigured } = useAuth();
  const { toast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('due_asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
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
        const data = await listTasks(user.id);
        if (active) setTasks(data);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load assignments.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, isConfigured, toast]);

  const counts = useMemo(() => {
    const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
    const dueSoon = tasks.filter((t) => isTaskDueSoon(t, 48)).length;
    const pending = tasks.filter((t) => t.status !== 'completed').length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    return { overdue, dueSoon, pending, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const list = tasks.filter((task) => {
      if (statusFilter === 'overdue') {
        if (!isTaskOverdue(task)) return false;
      } else if (statusFilter !== 'all' && task.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority_desc') {
        return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
      }
      const dateA = a.due_date ? new Date(a.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      const dateB = b.due_date ? new Date(b.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      return sortBy === 'due_desc' ? dateB - dateA : dateA - dateB;
    });
  }, [tasks, statusFilter, priorityFilter, sortBy]);

  const openCreate = () => {
    setEditingTask(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      subject: task.subject || 'General',
      description: task.description || '',
      due_date: toDateTimeLocalValue(task.due_date),
      priority: task.priority || 'medium',
      status: task.status || 'pending',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Please enter an assignment title.');
      return;
    }

    const payload = {
      ...form,
      due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
    };

    setSaving(true);
    try {
      if (editingTask) {
        const updated = await updateTask(user.id, editingTask.id, payload);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        toast.success('Assignment updated.');
      } else {
        const created = await createTask(user.id, payload);
        setTasks((prev) => [created, ...prev]);
        toast.success('Assignment created.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save assignment.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const updated = await setTaskStatus(user.id, task.id, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (taskId) => {
    try {
      await deleteTask(user.id, taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast.info('Assignment deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete assignment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Assignments & Tasks
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track coursework deadlines, prioritize deliverables, and keep dashboard stats synced.
          </p>
        </div>
        <Button onClick={openCreate} disabled={!isConfigured}>
          <Plus className="h-4 w-4" />
          New Assignment
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pending / Active</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {counts.pending}
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {counts.completed}
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Due Within 48h</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600 dark:text-amber-400">
            {counts.dueSoon}
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Overdue</p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-600 dark:text-rose-400">
            {counts.overdue}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Status: All</option>
            <option value="pending">Status: Pending</option>
            <option value="in_progress">Status: In Progress</option>
            <option value="completed">Status: Completed</option>
            <option value="overdue">Status: Overdue Only</option>
          </Select>

          <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="all">Priority: All</option>
            <option value="urgent">Priority: Urgent</option>
            <option value="high">Priority: High</option>
            <option value="medium">Priority: Medium</option>
            <option value="low">Priority: Low</option>
          </Select>

          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="due_asc">Sort: Earliest Deadline</option>
            <option value="due_desc">Sort: Latest Deadline</option>
            <option value="priority_desc">Sort: Highest Priority</option>
          </Select>
        </div>
      </Card>

      {/* Task List */}
      {loading ? (
        <LoadingSpinner label="Loading assignments..." />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={tasks.length === 0 ? 'No assignments yet' : 'No matching assignments'}
          description={
            tasks.length === 0
              ? 'Add homework, lab submissions, or exam prep milestones to stay ahead of deadlines.'
              : 'No assignments match the selected status or priority filters.'
          }
          action={
            tasks.length === 0 && (
              <Button onClick={openCreate} disabled={!isConfigured}>
                <Plus className="h-4 w-4" />
                Add First Assignment
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const overdue = isTaskOverdue(task);
            const completed = task.status === 'completed';

            return (
              <Card
                key={task.id}
                padding="p-4"
                className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-center ${
                  overdue ? 'border-rose-500/40' : ''
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(task)}
                    className={`mt-0.5 shrink-0 transition ${
                      completed ? 'text-emerald-500' : 'text-slate-400 hover:text-blue-500'
                    }`}
                    aria-label={completed ? 'Mark as pending' : 'Mark as completed'}
                  >
                    {completed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-display text-sm font-bold sm:text-base ${
                          completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge tone="purple">{task.subject}</Badge>
                      <Badge tone={PRIORITY_TONE[task.priority] || 'neutral'}>
                        {task.priority}
                      </Badge>
                      {overdue && (
                        <Badge tone="red">
                          <AlertCircle className="h-3 w-3" />
                          Overdue
                        </Badge>
                      )}
                      {task.status === 'in_progress' && <Badge tone="blue">In Progress</Badge>}
                    </div>

                    {task.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Due: {formatDateTime(task.due_date)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    aria-label="Edit assignment"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-500"
                    aria-label="Delete assignment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Assignment' : 'New Assignment'}
        subtitle="Set due dates and priorities to receive timely reminders."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Title"
            placeholder="e.g., DBMS Normalization Lab Report"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject"
              placeholder="e.g., Database Systems"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              required
            />
            <Input
              label="Due date & time"
              type="datetime-local"
              value={form.due_date}
              onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>

            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </Select>
          </div>

          <Textarea
            label="Description"
            rows={3}
            placeholder="Deliverables, rubric notes, or submission portal link..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTask ? 'Save Changes' : 'Add Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
