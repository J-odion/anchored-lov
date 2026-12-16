import { Calendar, Clock, Eye, Mail, Video } from "lucide-react";
import type { EmailTarget } from "./EmailComposerModal";

export interface ScheduledSession {
  contactId: string;
  clientName: string;
  clientEmail: string;
  service: string;
  sessionType: string;
  preferredDate: string;
  preferredTime?: string;
  paymentStatus: "approved" | "pending" | "rejected";
  needs?: string;
  reference?: string;
}

interface SessionsViewProps {
  sessions: ScheduledSession[];
  onInspectClient: (contactId: string) => void;
  onEmailClient: (target: EmailTarget) => void;
}

export function SessionsView({
  sessions,
  onInspectClient,
  onEmailClient,
}: SessionsViewProps) {
  if (sessions.length === 0) {
    return (
      <div className="rounded-3xl bg-card border border-border/70 p-12 text-center">
        <Calendar className="h-10 w-10 text-maroon/35 mx-auto mb-3" />
        <h3 className="font-display text-xl text-foreground">
          No scheduled sessions yet
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          When clients book with a preferred date and time, their sessions appear here for easy scheduling and meeting-link follow-ups.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sessions.map((s, idx) => (
          <div
            key={`${s.contactId}-${s.reference || idx}`}
            className="rounded-2xl bg-card border border-border/70 p-5 flex flex-col justify-between gap-4 hover:border-maroon/30 transition"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon bg-maroon/8 px-2.5 py-1 rounded-lg">
                  <Calendar className="h-3.5 w-3.5" />
                  {s.preferredDate}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    s.paymentStatus === "pending"
                      ? "bg-amber-100 text-amber-800"
                      : s.paymentStatus === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {s.paymentStatus}
                </span>
              </div>

              <h4 className="font-display text-lg text-foreground">
                {s.clientName}
              </h4>
              <p className="text-xs text-maroon font-medium mt-0.5">
                {s.service}
              </p>

              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-ember" />
                  {s.preferredTime || "Flexible time"}
                </div>
                <div className="flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5 text-ember" />
                  {s.sessionType || "Online (Zoom/Google Meet)"}
                </div>
              </div>

              {s.needs && (
                <p className="mt-3 text-xs text-muted-foreground bg-cream/70 border border-border/50 rounded-xl p-2.5 line-clamp-2">
                  {s.needs}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={() =>
                  onEmailClient({
                    email: s.clientEmail,
                    name: s.clientName,
                    service: s.service,
                    preferredDate: s.preferredDate,
                    preferredTime: s.preferredTime,
                  })
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-maroon text-cream px-3 py-2 text-xs font-medium hover:bg-maroon/90 transition"
              >
                <Mail className="h-3.5 w-3.5" />
                Send Meeting Link
              </button>
              <button
                type="button"
                onClick={() => onInspectClient(s.contactId)}
                className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs hover:bg-cream transition"
              >
                <Eye className="h-3.5 w-3.5" />
                Case
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
