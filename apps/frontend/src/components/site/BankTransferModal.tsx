import { useState } from "react";
import { Building2, Check, Copy, Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";

export interface BankDetails {
  accountNumber: string;
  bankName: string;
  accountName: string;
}

export const FALLBACK_BANK_DETAILS: BankDetails = {
  accountNumber: "1029116942",
  bankName: "GTB",
  accountName: "Folashade Elizabeth Bamitale-Laizer",
};

interface BankTransferModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  amountNgn: number;
  bankDetails?: BankDetails;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (transferReference: string) => void;
}

export function BankTransferModal({
  open,
  title,
  subtitle,
  amountNgn,
  bankDetails = FALLBACK_BANK_DETAILS,
  submitting,
  onClose,
  onConfirm,
}: BankTransferModalProps) {
  const [transferRef, setTransferRef] = useState("");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(bankDetails.accountNumber);
      setCopied(true);
      toast.success("Account number copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Account Number: ${bankDetails.accountNumber}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-card border border-border/70 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream/15">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-xl">{title}</h3>
              {subtitle && <p className="text-xs text-cream/80">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-full p-1.5 hover:bg-cream/10 transition"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-2xl bg-maroon/5 border border-maroon/15 p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Amount to Transfer
            </div>
            <div className="mt-1 font-display text-3xl text-maroon">
              ₦{Math.round(amountNgn).toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl bg-cream border border-border/70 p-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Account Number
                </div>
                <div className="font-mono text-lg font-bold text-foreground tracking-wide">
                  {bankDetails.accountNumber}
                </div>
              </div>
              <button
                type="button"
                onClick={copyAccountNumber}
                className="inline-flex items-center gap-1.5 rounded-full border border-maroon/25 bg-card px-3.5 py-1.5 text-xs font-medium text-maroon hover:bg-maroon/5 transition"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-border/60">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Bank
                </div>
                <div className="font-medium text-foreground">
                  {bankDetails.bankName}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Account Name
                </div>
                <div className="font-medium text-foreground">
                  {bankDetails.accountName}
                </div>
              </div>
            </div>
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Transfer Reference / Sender Name (Optional)
            </span>
            <input
              type="text"
              value={transferRef}
              onChange={(e) => setTransferRef(e.target.value)}
              placeholder="e.g., GTB narration or sender account name"
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </label>

          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              After transferring, click below. Our admin team will verify your transfer and confirm your payment promptly.
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-border px-4 py-2.5 text-sm hover:bg-cream transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onConfirm(transferRef.trim())}
              className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-5 py-2.5 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Submitting..." : "I Have Made the Transfer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
