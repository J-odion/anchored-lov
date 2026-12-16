import { useEffect, useState } from "react";
import { Heart, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

const STORAGE_KEY = "anchored_love_popup_state_v1";
const DISMISS_DAYS = 7;

export function SubscriptionPopup() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.subscribed) return;
        if (
          parsed.dismissedAt &&
          Date.now() - Number(parsed.dismissedAt) <
            DISMISS_DAYS * 24 * 60 * 60 * 1000
        ) {
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 8000);

    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ dismissedAt: Date.now() }),
      );
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await api.post("/crm/subscribe", {
        email: email.trim(),
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
        source: "popup",
      });
      setSubscribed(true);
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ subscribed: true, subscribedAt: Date.now() }),
        );
      } catch {
        // ignore
      }
      toast.success("Welcome to the Anchored Love community!");
      window.setTimeout(() => setOpen(false), 1800);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        "Could not subscribe right now. Please try again.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl bg-card border border-border/70 shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close popup"
          className="absolute top-4 right-4 z-10 rounded-full p-1.5 bg-cream/15 text-cream hover:bg-cream/25 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Header */}
        <div className="bg-maroon text-cream px-6 pt-7 pb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cream/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]">
            <Sparkles className="w-3 h-3 text-ember" />
            Stay Anchored
          </div>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl leading-tight">
            Faithful guidance for your heart &amp; home
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-cream/85 leading-relaxed">
            Join our private community for marriage &amp; relationship insights,
            event invites, and priority consultation openings.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {subscribed ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <Heart className="w-6 h-6 fill-current" />
              </div>
              <h3 className="font-display text-xl text-maroon">
                You&apos;re in!
              </h3>
              <p className="text-xs text-muted-foreground">
                Thank you for joining Anchored Love. Watch your inbox for our
                warm welcome note.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="First & last name"
                  className="w-full rounded-xl border border-input bg-cream/70 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-input bg-cream/70 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">
                  WhatsApp / Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234…"
                  className="w-full rounded-xl border border-input bg-cream/70 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-maroon hover:bg-maroon/90 text-cream py-3 text-sm font-medium transition disabled:opacity-60 shadow-soft"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "Joining..." : "Join Our Community"}
              </button>

              <p className="text-[11px] text-center text-muted-foreground">
                No spam, ever. Unsubscribe anytime.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
