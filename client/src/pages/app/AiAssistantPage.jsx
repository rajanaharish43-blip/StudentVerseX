import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteAiSession,
  fetchAiStatus,
  listAiHistory,
  saveAiMessage,
  sendAiPrompt,
} from '../../services/aiService';

const MODES = [
  { id: 'doubt', label: 'Ask a Doubt', placeholder: 'Ask any concept or problem question...' },
  { id: 'explain', label: 'Explain Topic', placeholder: 'Enter a topic to explain in simple steps...' },
  { id: 'summarize', label: 'Summarize Notes', placeholder: 'Paste lecture text to summarize...' },
  { id: 'flashcards', label: 'Flashcards', placeholder: 'Topic or notes to turn into Q&A flashcards...' },
  { id: 'practice', label: 'Practice Quiz', placeholder: 'Topic to generate practice questions on...' },
];

function createUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function AiAssistantPage() {
  const { user, session, isConfigured } = useAuth();
  const { toast } = useToast();

  const [aiStatus, setAiStatus] = useState({
    loading: true,
    reachable: false,
    configured: false,
    provider: 'gemini',
    model: null,
  });

  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [activeSessionId, setActiveSessionId] = useState(() => createUuid());

  const [mode, setMode] = useState('doubt');
  const [subject, setSubject] = useState('General');
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      const status = await fetchAiStatus();
      if (active) setAiStatus({ loading: false, ...status });

      if (user && isConfigured) {
        try {
          const rows = await listAiHistory(user.id);
          if (active) {
            setHistoryRows(rows);
            if (rows.length > 0) {
              setActiveSessionId(rows[rows.length - 1].session_id);
            }
          }
        } catch (err) {
          if (active) toast.error(err.message || 'Failed to load chat history.');
        }
      }
      if (active) setLoadingHistory(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [user, isConfigured, toast]);

  const sessionsList = useMemo(() => {
    const map = new Map();
    historyRows.forEach((row) => {
      if (!map.has(row.session_id)) {
        map.set(row.session_id, {
          sessionId: row.session_id,
          subject: row.subject,
          preview: row.content.slice(0, 60),
          createdAt: row.created_at,
        });
      }
    });
    return Array.from(map.values()).reverse();
  }, [historyRows]);

  const activeMessages = useMemo(
    () => historyRows.filter((row) => row.session_id === activeSessionId),
    [historyRows, activeSessionId]
  );

  const handleNewChat = () => {
    setActiveSessionId(createUuid());
    setChatError('');
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await deleteAiSession(user.id, sessionId);
      setHistoryRows((prev) => prev.filter((r) => r.session_id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(createUuid());
      }
      toast.info('Conversation deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete conversation.');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setChatError('');
    const trimmed = prompt.trim();
    if (!trimmed) return;
    if (!session?.access_token) {
      setChatError('You must be signed in to send requests to the AI Study Assistant.');
      return;
    }

    setSending(true);
    try {
      const response = await sendAiPrompt({
        prompt: trimmed,
        mode,
        subject: subject.trim() || 'General',
        history: activeMessages.map((m) => ({ role: m.role, content: m.content })),
        accessToken: session.access_token,
      });

      const userRow = await saveAiMessage(user.id, {
        sessionId: activeSessionId,
        role: 'user',
        mode,
        subject: subject.trim() || 'General',
        content: trimmed,
      });

      const assistantRow = await saveAiMessage(user.id, {
        sessionId: activeSessionId,
        role: 'assistant',
        mode,
        subject: subject.trim() || 'General',
        content: response.reply,
      });

      setHistoryRows((prev) => [...prev, userRow, assistantRow]);
      setPrompt('');
    } catch (err) {
      setChatError(err.message || 'Unable to reach AI Study Assistant.');
    } finally {
      setSending(false);
    }
  };

  const currentModeObj = MODES.find((m) => m.id === mode) || MODES[0];

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            AI Study Assistant
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Server-side AI integration keeps API keys private and saves your study threads.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {aiStatus.loading ? (
            <Badge tone="neutral">Checking backend status...</Badge>
          ) : !aiStatus.reachable ? (
            <Badge tone="red">Backend server offline</Badge>
          ) : aiStatus.configured ? (
            <Badge tone="green">
              Connected: {aiStatus.provider} ({aiStatus.model})
            </Badge>
          ) : (
            <Badge tone="amber">AI API key not configured</Badge>
          )}
        </div>
      </div>

      {!aiStatus.loading && (!aiStatus.reachable || !aiStatus.configured) && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div>
              <p className="font-semibold">
                {!aiStatus.reachable
                  ? 'Backend API server is not reachable'
                  : 'Server AI provider key is not configured yet'}
              </p>
              <p className="mt-1">
                {!aiStatus.reachable
                  ? 'Start the backend server (`npm --prefix server run dev`) and ensure VITE_API_BASE_URL (or Vite /api proxy) points to it.'
                  : 'Set GEMINI_API_KEY or OPENAI_API_KEY inside server/.env and restart the server. StudentVerse X never fabricates AI answers when no provider is configured.'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Session Sidebar */}
        <Card padding="p-4" className="space-y-3 lg:col-span-1 h-fit">
          <Button onClick={handleNewChat} className="w-full" size="sm">
            <MessageSquarePlus className="h-4 w-4" />
            New Study Thread
          </Button>

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto svx-scrollbar">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Saved Threads
            </p>
            {loadingHistory ? (
              <p className="px-2 py-4 text-xs text-slate-400">Loading history...</p>
            ) : sessionsList.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-400">No saved conversations yet.</p>
            ) : (
              sessionsList.map((item) => (
                <div
                  key={item.sessionId}
                  className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                    activeSessionId === item.sessionId
                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSessionId(item.sessionId)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-semibold">{item.subject || 'General'}</p>
                    <p className="truncate text-[11px] opacity-75">{item.preview}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(item.sessionId)}
                    className="opacity-70 hover:text-rose-500 hover:opacity-100"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Chat Workspace */}
        <Card padding="p-0" className="flex flex-col lg:col-span-3 min-h-[540px] max-h-[75vh]">
          {/* Mode & Subject Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    mode === m.id
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g., Algorithms)"
              className="w-full sm:w-48 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6 svx-scrollbar">
            {activeMessages.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="Start an academic study session"
                description="Choose a study mode above, enter your subject, and ask for explanations, summaries, flashcards, or practice questions."
              />
            ) : (
              activeMessages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200'
                      }`}
                    >
                      {msg.content}
                    </div>
                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                Generating study response...
              </div>
            )}

            {chatError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300">
                {chatError}
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSend}
            className="flex flex-col gap-2 border-t border-slate-200 p-4 sm:flex-row dark:border-slate-800"
          >
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!sending && isConfigured && prompt.trim()) {
                    handleSend(e);
                  }
                }
              }}
              placeholder={currentModeObj.placeholder}
              className="flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
            <Button
              type="submit"
              loading={sending}
              disabled={!isConfigured || !prompt.trim()}
              className="sm:self-end"
            >
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
