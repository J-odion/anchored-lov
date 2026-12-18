import { useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

interface AddContactModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const SERVICE_OPTIONS = [
  "Individual Counseling",
  "Individual Counseling (6-session package)",
  "Individual Counseling (12-session healing journey)",
  "Premarital Counseling",
  "Premarital Counseling (4-session package)",
  "Premarital Counseling (8-session package)",
  "Newlywed Marriage Foundation Counseling",
  "Newlywed Marriage Foundation (4-session package)",
  "Newlywed Marriage Foundation (8-session package)",
  "Marriage & Couples Counseling",
  "Marriage & Couples (6-session package)",
  "Marriage & Couples (12-session Relationship Renewal)",
  "Family Life Counseling",
  "Family Life (6-session package)",
  "Family Life (12-session Family Harmony)",
  "Faith & Life Counseling",
  "Online Counseling",
];

export function AddContactModal({
  open,
  onClose,
  onCreated,
}: AddContactModalProps) {
  const [kind, setKind] = useState<"lead" | "client">("lead");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [service, setService] = useState("Individual Counseling");
  const [sessionType, setSessionType] = useState("Online (Zoom/Google Meet)");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [messageOrNeeds, setMessageOrNeeds] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const reset = () => {
    setName("");
    setEmail("");
    setPhone("");
    setLocation("");
    setPreferredDate("");
    setPreferredTime("");
    setMessageOrNeeds("");
    setTransferNote("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required.");
      return;
    }

    setSaving(true);
    try {
      if (kind === "lead") {
        await api.post("/crm/leads", {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          service,
          message: messageOrNeeds.trim() || "Added manually from Admin CRM.",
        });
        toast.success("Lead added to pipeline");
      } else {
        await api.post("/crm/clients", {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          location: location.trim() || undefined,
          service,
          sessionType,
          preferredDate: preferredDate || undefined,
          preferredTime: preferredTime || undefined,
          needs: messageOrNeeds.trim() || undefined,
          paymentMethod: "bank_transfer",
          transferNote: transferNote.trim() || "Walk-in / Manual CRM entry",
        });
        toast.success("Client booking logged (pending transfer approval)");
      }
      reset();
      onCreated();
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to create contact";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-3xl bg-card border border-border/70 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-maroon text-cream">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5" />
            <h3 className="font-display text-xl">Add Contact Manually</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-cream/10 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-cream border border-border/60">
            <button
              type="button"
              onClick={() => setKind("lead")}
              className={`py-2 rounded-xl text-xs font-semibold transition ${
                kind === "lead"
                  ? "bg-maroon text-cream shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              New Lead / Inquiry
            </button>
            <button
              type="button"
              onClick={() => setKind("client")}
              className={`py-2 rounded-xl text-xs font-semibold transition ${
                kind === "client"
                  ? "bg-maroon text-cream shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Client Booking (Manual)
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                Full Name *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                Email *
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                Phone
              </span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234..."
                className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
            {kind === "client" ? (
              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                  Location
                </span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Lagos, Nigeria"
                  className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                />
              </label>
            ) : (
              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                  Service Interest
                </span>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-cream px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {kind === "client" && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                    Service *
                  </span>
                  <select
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-cream px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                    Session Format
                  </span>
                  <select
                    value={sessionType}
                    onChange={(e) => setSessionType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-cream px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                  >
                    <option value="Online (Zoom/Google Meet)">
                      Online (Zoom/Google Meet)
                    </option>
                    <option value="Phone Call">Phone Call</option>
                    <option value="In-Person">In-Person</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                    Preferred Date
                  </span>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                    Preferred Time
                  </span>
                  <input
                    type="time"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                  Transfer Reference / Note
                </span>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Optional bank transfer reference"
                  className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                />
              </label>
            </>
          )}

          <label className="block">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              {kind === "lead" ? "Inquiry Message" : "Client Needs / Notes"}
            </span>
            <textarea
              rows={3}
              value={messageOrNeeds}
              onChange={(e) => setMessageOrNeeds(e.target.value)}
              placeholder="Summary of needs or conversation..."
              className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-border px-4 py-2 text-xs hover:bg-cream transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-5 py-2 text-xs font-medium hover:bg-maroon/90 transition disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {kind === "lead" ? "Save Lead" : "Log Client Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
