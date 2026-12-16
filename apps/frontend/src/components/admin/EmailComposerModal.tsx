import { useEffect, useState } from "react";
import { Loader2, Mail, Send, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";

export interface EmailTarget {
  email: string;
  name?: string;
  service?: string;
  preferredDate?: string;
  preferredTime?: string;
}

interface EmailComposerModalProps {
  target: EmailTarget | null;
  onClose: () => void;
  onSent: () => void;
}

const TEMPLATES = [
  {
    id: "consultation",
    label: "15-Min Consultation",
    subject: "Scheduling Your 15-Minute Consultation — Anchored Love",
    body: (t: EmailTarget) =>
      `Thank you for reaching out about ${t.service || "counseling"}. We would love to schedule your complimentary 15-minute consultation.\n\nPlease reply with two times that work best for you this week, and we will send over the meeting link.`,
  },
  {
    id: "meeting-link",
    label: "Session Meeting Link",
    subject: "Your Counseling Session Meeting Link — Anchored Love",
    body: (t: EmailTarget) =>
      `We are looking forward to your upcoming ${t.service || "counseling"} session${t.preferredDate ? ` scheduled for ${t.preferredDate}${t.preferredTime ? ` at ${t.preferredTime}` : ""}` : ""}.\n\nHere is your private meeting link:\n[Insert Zoom / Google Meet Link]\n\nPlease join 5 minutes early from a quiet, private space.`,
  },
  {
    id: "welcome-pack",
    label: "Welcome Package",
    subject: "Your Welcome Package & Pre-Counseling Forms — Anchored Love",
    body: () =>
      `We're honored to walk alongside you on this journey. Please review and complete your pre-counseling intake form prior to our first session:\n\n${window.location.origin}/forms/pre-counseling-intake\n\nLet us know if you have any questions at all.`,
  },
];

export function EmailComposerModal({
  target,
  onClose,
  onSent,
}: EmailComposerModalProps) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (target) {
      setSubject("");
      setMessage("");
    }
  }, [target]);

  if (!target) return null;

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setSubject(tpl.subject);
    setMessage(tpl.body(target));
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error("Please enter both a subject and a message.");
      return;
    }

    setSending(true);
    try {
      await adminApi.post("/crm/email", {
        to: target.email,
        recipientName: target.name || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      toast.success(`Email sent to ${target.email}`);
      onSent();
      onClose();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || "Failed to send email. Check Resend configuration.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-3xl bg-card border border-border/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5" />
            <div>
              <h3 className="font-display text-xl">Send Email</h3>
              <p className="text-xs text-cream/80">
                To: {target.name ? `${target.name} <${target.email}>` : target.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-cream/10 transition"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSend} className="p-6 space-y-5">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Quick Templates
            </div>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-xs px-3 py-1.5 rounded-full border border-maroon/25 bg-maroon/5 text-maroon hover:bg-maroon/10 transition"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Subject
            </span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject..."
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Message
            </span>
            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here (greeting & sign-off are added automatically)..."
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-3 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <a
              href={`mailto:${encodeURIComponent(target.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
              className="text-xs text-maroon hover:underline font-medium"
            >
              Open in Mail App →
            </a>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-sm border border-border hover:bg-cream transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-6 py-2.5 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sending ? "Sending..." : "Send Email"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
