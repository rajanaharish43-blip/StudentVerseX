import { useState } from 'react';
import { CheckCircle2, Copy, Mail, MessageSquare, Send } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { submitContactMessage } from '../../services/contactService';

const SUPPORT_EMAIL =
  (import.meta.env.VITE_SUPPORT_EMAIL || '').trim() || 'support@studentversex.app';

export default function ContactPage() {
  const { user, profile, isConfigured } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(() => profile?.full_name || '');
  const [email, setEmail] = useState(() => user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please fill in your name, email, and message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name,
        email,
        subject: subject || 'Support Inquiry',
        message,
        userId: user?.id || null,
      });
      setSent(true);
      setSubject('');
      setMessage('');
      toast.success('Message sent! We have received your inquiry.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit your message.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComposeEmail = () => {
    const mailSubject = encodeURIComponent(`[StudentVerse X] ${subject || 'Support Inquiry'}`);
    const mailBody = encodeURIComponent(
      `Name: ${name || 'Student'}\nReply Email: ${email || 'N/A'}\n\n${message}`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      toast.success('Support email copied to clipboard.');
    } catch {
      toast.info(`Reach us at ${SUPPORT_EMAIL}`);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8 max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-blue-400">
          Contact
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Get in touch with StudentVerse X
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Questions about setup, academic feedback, or bug reports? Send us a message below.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2" padding="p-6">
          {sent ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Message received
              </h2>
              <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
                Thanks for reaching out! Your message has been saved for the StudentVerse X team.
              </p>
              <Button variant="outline" onClick={() => setSent(false)}>
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Your name"
                  placeholder="Aarav Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="Your email"
                  type="email"
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <Input
                label="Subject"
                placeholder="Feedback on Study Planner"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />

              <Textarea
                label="Message"
                rows={5}
                placeholder="Describe how we can help..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />

              <div className="flex flex-wrap gap-2.5">
                <Button type="submit" loading={submitting} disabled={!isConfigured}>
                  <Send className="h-4 w-4" />
                  Send Message
                </Button>
                <Button type="button" variant="outline" onClick={handleComposeEmail}>
                  <Mail className="h-4 w-4" />
                  Open Email App
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card padding="p-6" className="space-y-4 h-fit">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:bg-blue-500/10 dark:text-blue-400">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Direct Email
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Use your preferred mail app to reach the StudentVerse X maintainers directly.
            </p>
            <p className="mt-3 break-all text-sm font-medium text-sky-700 dark:text-blue-400">
              {SUPPORT_EMAIL}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={copyEmail} className="w-full">
            <Copy className="h-3.5 w-3.5" />
            Copy Email Address
          </Button>
        </Card>
      </div>
    </div>
  );
}
