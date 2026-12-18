import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, Maximize2, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { saveAiMessage, sendAiPrompt } from '../../services/aiService';

function createSessionUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function AiAssistantMiniCard() {
  const { user, isEmailCodeVerified, session, isConfigured } = useAuth();
  const isVerifiedUser = Boolean(user && isEmailCodeVerified);
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [miniSessionId] = useState(() => createSessionUuid());

  // Avoid duplicating the full-screen AI Study Assistant page
  if (location.pathname.startsWith('/app/ai-assistant')) {
    return null;
  }

  const handleAsk = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || !session?.access_token || sending) return;

    setErrorMsg('');
    setSending(true);
    try {
      const response = await sendAiPrompt({
        prompt: trimmed,
        mode: 'doubt',
        subject: 'General',
        history: messages.slice(-6),
        accessToken: session.access_token,
      });

      setMessages((prev) => [
        ...prev,
        { role: 'user', content: trimmed },
        { role: 'assistant', content: response.reply },
      ]);
      setPrompt('');

      if (user && isConfigured) {
        await Promise.all([
          saveAiMessage(user.id, {
            sessionId: miniSessionId,
            role: 'user',
            mode: 'doubt',
            subject: 'General',
            content: trimmed,
          }),
          saveAiMessage(user.id, {
            sessionId: miniSessionId,
            role: 'assistant',
            mode: 'doubt',
            subject: 'General',
            content: response.reply,
          }),
        ]).catch(() => {});
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reach AI Study Assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside
      aria-label="Quick AI Study Assistant"
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3"
    >
      {/* Compact Popup Panel (opens when round button is clicked) */}
      {open && (
        <div className="svx-card-enter w-[calc(100vw-2.5rem)] max-w-xs sm:max-w-sm overflow-hidden rounded-2xl border border-[#cde2e4] svx-glass shadow-2xl dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-sky-600 to-emerald-500 px-3.5 py-2.5 text-white dark:from-blue-600 dark:to-violet-600">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="truncate font-display text-xs font-bold tracking-wide">
                AI Study Assistant
              </span>
            </div>

            <div className="flex items-center gap-1">
              {isVerifiedUser && (
                <Link
                  to="/app/ai-assistant"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-white/90 transition hover:bg-white/15 hover:text-white"
                  title="Open full AI Study Assistant"
                  aria-label="Open full AI Study Assistant"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-white/90 transition hover:bg-white/15 hover:text-white"
                aria-label="Close AI Assistant popup"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3 p-3.5">
            {isVerifiedUser ? (
              <>
                {messages.length > 0 ? (
                  <div className="max-h-44 space-y-2 overflow-y-auto pr-1 text-xs svx-scrollbar">
                    {messages.slice(-4).map((m, i) => (
                      <div
                        key={i}
                        className={`rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? 'ml-6 bg-sky-600 text-white dark:bg-blue-600'
                            : 'mr-4 border border-[#d9eaeb] bg-white/90 text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200'
                        }`}
                      >
                        {m.content}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Ask a quick study question anytime without leaving this page.
                  </p>
                )}

                {errorMsg && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-600 dark:text-rose-300">
                    {errorMsg}
                  </p>
                )}

                <form onSubmit={handleAsk} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Ask a quick doubt..."
                    disabled={sending}
                    className="min-w-0 flex-1 rounded-xl border border-[#d9eaeb] bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={sending || !prompt.trim()}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-sky-600 to-emerald-500 text-white transition hover:opacity-95 disabled:opacity-50 dark:from-blue-600 dark:to-violet-600"
                    aria-label="Send quick AI question"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Sign in to ask doubts, summarize notes, and generate practice quizzes.
                </p>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-95 dark:from-blue-600 dark:to-violet-600"
                >
                  Ask AI
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Permanent Round Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close AI Study Assistant' : 'Open AI Study Assistant'}
        title="AI Study Assistant"
        className="group relative flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-sky-600 to-emerald-500 text-white shadow-lg ring-4 ring-white/80 transition-all duration-200 hover:scale-105 hover:shadow-xl active:scale-95 dark:from-blue-600 dark:to-violet-600 dark:ring-slate-900/80"
      >
        {open ? (
          <X className="h-5 w-5 transition-transform duration-200" />
        ) : (
          <Sparkles className="h-5 w-5 transition-transform duration-200 group-hover:rotate-12" />
        )}
      </button>
    </aside>
  );
}
