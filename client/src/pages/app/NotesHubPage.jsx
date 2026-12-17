import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ExternalLink,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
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
  createNote,
  deleteNote,
  getNoteAttachmentUrl,
  listNotes,
  toggleNoteBookmark,
  updateNote,
} from '../../services/notesService';

const EMPTY_FORM = {
  title: '',
  subject: 'General',
  content: '',
  is_bookmarked: false,
};

export default function NotesHubPage() {
  const { user, isConfigured } = useAuth();
  const { toast } = useToast();

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('all'); // all | bookmarked | files

  // Editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [saving, setSaving] = useState(false);

  // Preview modal state
  const [previewState, setPreviewState] = useState({
    open: false,
    note: null,
    url: '',
    loading: false,
  });

  const userId = user?.id;

  useEffect(() => {
    let active = true;
    async function init() {
      if (!userId || !isConfigured) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await listNotes(userId);
        if (active) setNotes(data);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load notes.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [userId, isConfigured, toast]);

  const subjects = useMemo(() => {
    const set = new Set(['All']);
    notes.forEach((n) => {
      if (n.subject) set.add(n.subject);
    });
    return Array.from(set);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (subjectFilter !== 'All' && note.subject !== subjectFilter) return false;
      if (modeFilter === 'bookmarked' && !note.is_bookmarked) return false;
      if (modeFilter === 'files' && !note.file_path) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        (note.content || '').toLowerCase().includes(q) ||
        (note.file_name || '').toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, subjectFilter, modeFilter]);

  const openCreateModal = () => {
    setEditingNote(null);
    setForm(EMPTY_FORM);
    setAttachmentFile(null);
    setRemoveExistingFile(false);
    setEditorOpen(true);
  };

  const openEditModal = (note) => {
    setEditingNote(note);
    setForm({
      title: note.title,
      subject: note.subject || 'General',
      content: note.content || '',
      is_bookmarked: Boolean(note.is_bookmarked),
    });
    setAttachmentFile(null);
    setRemoveExistingFile(false);
    setEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Please provide a note title.');
      return;
    }

    setSaving(true);
    try {
      if (editingNote) {
        const updated = await updateNote(
          user.id,
          editingNote.id,
          form,
          attachmentFile,
          removeExistingFile,
          editingNote.file_path
        );
        setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        toast.success('Note updated.');
      } else {
        const created = await createNote(user.id, form, attachmentFile);
        setNotes((prev) => [created, ...prev]);
        toast.success('Note saved.');
      }
      setEditorOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note) => {
    try {
      await deleteNote(user.id, note);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      toast.info('Note deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete note.');
    }
  };

  const handleBookmark = async (note) => {
    try {
      const updated = await toggleNoteBookmark(user.id, note.id, note.is_bookmarked);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      toast.error(err.message || 'Could not update bookmark.');
    }
  };

  const openPreview = async (note) => {
    if (!note.file_path) return;
    setPreviewState({ open: true, note, url: '', loading: true });
    try {
      const signedUrl = await getNoteAttachmentUrl(note.file_path);
      setPreviewState({ open: true, note, url: signedUrl, loading: false });
    } catch (err) {
      toast.error(err.message || 'Could not load document preview.');
      setPreviewState({ open: false, note: null, url: '', loading: false });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Private Notes & Documents
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize lecture notes by subject, bookmark key concepts, and preview uploaded PDFs.
          </p>
        </div>
        <Button onClick={openCreateModal} disabled={!isConfigured}>
          <Plus className="h-4 w-4" />
          New Note
        </Button>
      </div>

      {/* Filters Bar */}
      <Card padding="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search titles, content, or files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100"
            />
          </div>

          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                Subject: {sub}
              </option>
            ))}
          </Select>

          <Select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)}>
            <option value="all">Filter: All Notes</option>
            <option value="bookmarked">Filter: Bookmarked Only</option>
            <option value="files">Filter: With Attachments</option>
          </Select>
        </div>
      </Card>

      {/* Notes Grid */}
      {loading ? (
        <LoadingSpinner label="Loading your notes..." />
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={notes.length === 0 ? 'No notes yet' : 'No matching notes'}
          description={
            notes.length === 0
              ? 'Create your first subject note or upload a lecture PDF to keep everything organized.'
              : 'Try adjusting your search query or subject filter.'
          }
          action={
            notes.length === 0 && (
              <Button onClick={openCreateModal} disabled={!isConfigured}>
                <Plus className="h-4 w-4" />
                Create First Note
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredNotes.map((note, idx) => (
            <Card
              key={note.id}
              interactive
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
              className="svx-card-enter flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="blue">{note.subject}</Badge>
                  <button
                    type="button"
                    onClick={() => handleBookmark(note)}
                    className={`rounded-lg p-1.5 transition ${
                      note.is_bookmarked
                        ? 'text-amber-500 hover:bg-amber-500/10'
                        : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    aria-label={note.is_bookmarked ? 'Remove bookmark' : 'Bookmark note'}
                    title={note.is_bookmarked ? 'Bookmarked' : 'Bookmark note'}
                  >
                    <Bookmark className={`h-4 w-4 ${note.is_bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                  {note.title}
                </h3>
                <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                  {note.content || 'No written content.'}
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                {note.file_path && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800/70">
                    <span className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-200">
                      <FileText className="h-4 w-4 shrink-0 text-blue-500" />
                      <span className="truncate">{note.file_name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openPreview(note)}
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Updated {new Date(note.updated_at).toLocaleDateString()}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(note)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                      aria-label="Edit note"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(note)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-500"
                      aria-label="Delete note"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingNote ? 'Edit Note' : 'Create New Note'}
        subtitle="Notes and attached files remain private to your account."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Title"
            placeholder="e.g., Operating Systems — Deadlocks & Banker's Algorithm"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject"
              placeholder="e.g., Computer Science"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              required
            />
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_bookmarked}
                  onChange={(e) => setForm((f) => ({ ...f, is_bookmarked: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Bookmark this note
              </label>
            </div>
          </div>

          <Textarea
            label="Note Content"
            rows={6}
            placeholder="Write key points, formulas, or lecture summaries..."
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Attachment (PDF, Markdown, Text, or Image — max 10 MB)
            </label>

            {editingNote?.file_path && !removeExistingFile && !attachmentFile && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                <span className="truncate text-slate-700 dark:text-slate-200">
                  Current file: {editingNote.file_name}
                </span>
                <button
                  type="button"
                  onClick={() => setRemoveExistingFile(true)}
                  className="text-rose-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs font-medium text-slate-600 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300">
              <Upload className="h-4 w-4" />
              <span>{attachmentFile ? attachmentFile.name : 'Choose a file to upload'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp,application/pdf,text/plain,text/markdown,image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > 10 * 1024 * 1024) {
                    toast.error('File exceeds the 10 MB upload limit.');
                    e.target.value = '';
                    return;
                  }
                  setAttachmentFile(file);
                }}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingNote ? 'Save Changes' : 'Create Note'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* PDF / File Preview Modal */}
      <Modal
        open={previewState.open}
        onClose={() => setPreviewState({ open: false, note: null, url: '', loading: false })}
        title={previewState.note?.file_name || 'Document Preview'}
        subtitle={previewState.note?.title}
        maxWidth="max-w-4xl"
      >
        {previewState.loading ? (
          <LoadingSpinner label="Generating secure document preview..." />
        ) : previewState.url ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <a
                href={previewState.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Open in new tab <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            {previewState.note?.file_type?.startsWith('image/') ? (
              <img
                src={previewState.url}
                alt={previewState.note.file_name}
                className="max-h-[70vh] w-full rounded-xl object-contain bg-slate-100 dark:bg-slate-950"
              />
            ) : (
              <iframe
                src={previewState.url}
                title={previewState.note?.file_name || 'Document preview'}
                className="h-[70vh] w-full rounded-xl border border-slate-200 dark:border-slate-800"
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Preview unavailable.</p>
        )}
      </Modal>
    </div>
  );
}
