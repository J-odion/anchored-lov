import { CheckCircle2, Clock, Eye, HeartHandshake, XCircle } from "lucide-react";
import { format } from "date-fns";

export interface ApprovalItem {
  id: string;
  kind: "booking" | "donation";
  title: string;
  subtitle: string;
  amount: number;
  reference: string;
  transferNote?: string;
  createdAt?: string;
  contactId?: string;
  projectId?: string;
  donationId?: string;
}

interface ApprovalsQueueProps {
  items: ApprovalItem[];
  busy: boolean;
  onApprove: (item: ApprovalItem) => void;
  onReject: (item: ApprovalItem) => void;
  onInspect: (item: ApprovalItem) => void;
  compact?: boolean;
}

export function ApprovalsQueue({
  items,
  busy,
  onApprove,
  onReject,
  onInspect,
  compact = false,
}: ApprovalsQueueProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
        <CheckCircle2 className="h-8 w-8 text-emerald-600/70 mx-auto mb-2" />
        <p className="font-medium text-sm text-foreground">
          All caught up — no pending approvals
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Bank transfers for bookings and cause donations will appear here for 1-click verification.
        </p>
      </div>
    );
  }

  const displayed = compact ? items.slice(0, 4) : items;

  return (
    <div className="space-y-3">
      {displayed.map((item) => (
        <div
          key={item.id}
          className="rounded-2xl border border-amber-300/70 bg-amber-50/40 p-4 sm:p-5 transition hover:border-amber-400"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                {item.kind === "donation" ? (
                  <HeartHandshake className="h-3 w-3" />
                ) : (
                  <Clock className="h-3 w-3" />
                )}
                {item.kind === "booking"
                  ? "Booking · Needs Approval"
                  : "Cause Donation · Needs Approval"}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground whitespace-nowrap">
              {item.createdAt
                ? format(new Date(item.createdAt), "MMM d, h:mm a")
                : "Recent"}
            </span>
          </div>

          <div className="mt-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h4 className="font-semibold text-sm text-foreground">
              {item.title}
            </h4>
            <span className="font-display text-lg font-semibold text-maroon">
              ₦{item.amount.toLocaleString()}
            </span>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">{item.subtitle}</p>

          <div className="mt-2 text-[11px] text-muted-foreground font-mono">
            Ref: {item.reference}
            {item.transferNote ? ` · Note: ${item.transferNote}` : ""}
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onApprove(item)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-maroon text-cream px-3.5 py-1.5 text-xs font-medium hover:bg-maroon/90 transition disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve & Confirm
            </button>
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-cream transition"
            >
              <Eye className="h-3.5 w-3.5" />
              Inspect
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject(item)}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 px-2.5 py-1.5 rounded-xl hover:bg-red-50 transition disabled:opacity-60"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
