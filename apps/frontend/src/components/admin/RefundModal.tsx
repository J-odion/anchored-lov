import { useEffect, useState } from "react";
import { Loader2, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";

export interface RefundTarget {
  contactId: string;
  clientName: string;
  service: string;
  reference: string;
  amountPaid: number;
}

export function RefundModal({
  target,
  onClose,
  onRefunded,
}: {
  target: RefundTarget | null;
  onClose: () => void;
  onRefunded: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (target) {
      setAmount(String(target.amountPaid || 0));
      setReason("");
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid refund amount");
      return;
    }
    setSubmitting(true);
    try {
      await adminApi.post(`/crm/contacts/${target.contactId}/bookings/refund`, {
        reference: target.reference,
        amount: numAmount,
        reason: reason.trim() || "Refund processed by admin",
      });
      toast.success(
        `Refund of ₦${numAmount.toLocaleString()} processed & client notified`,
      );
      onRefunded();
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to process refund";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-purple-700" />
            <h3 className="text-sm font-bold text-slate-900 font-sans">
              Issue Refund
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
            <div className="font-semibold text-slate-900">
              {target.clientName}
            </div>
            <div className="text-slate-600">{target.service}</div>
            <div className="font-mono text-[11px] text-slate-400">
              Ref: {target.reference} · Paid: ₦
              {target.amountPaid.toLocaleString()}
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">
              Refund Amount (NGN) *
            </label>
            <input
              type="number"
              min={1}
              max={target.amountPaid || undefined}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label className="font-medium text-slate-700 block mb-1">
              Reason for Refund *
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Client requested cancellation prior to session"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <p className="text-[11px] text-slate-500">
            This marks the booking as <strong>Refunded</strong>, cancels the
            session, removes it from Collected Revenue, and sends a refund
            confirmation email to the client.
          </p>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white px-4 py-2 font-medium disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? "Processing..." : "Confirm Refund"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
