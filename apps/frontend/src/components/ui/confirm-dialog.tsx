import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, X } from "lucide-react";

export type ConfirmTone = "danger" | "success" | "warning" | "default";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setOptions(opts);
    });
  }, []);

  const close = useCallback((result: boolean) => {
    setOptions(null);
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!options) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [options, close]);

  const tone = options?.tone || "default";

  const iconBoxCls =
    tone === "danger"
      ? "bg-rose-50 text-rose-600 border-rose-200"
      : tone === "success"
        ? "bg-emerald-50 text-emerald-600 border-emerald-200"
        : tone === "warning"
          ? "bg-amber-50 text-amber-600 border-amber-200"
          : "bg-maroon/10 text-maroon border-maroon/20";

  const confirmBtnCls =
    tone === "danger"
      ? "bg-rose-600 hover:bg-rose-700 text-white"
      : tone === "success"
        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
        : tone === "warning"
          ? "bg-amber-600 hover:bg-amber-700 text-white"
          : "bg-maroon hover:bg-maroon/90 text-white";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => close(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconBoxCls}`}
                >
                  {tone === "danger" || tone === "warning" ? (
                    <AlertTriangle className="h-5 w-5" />
                  ) : tone === "success" ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <HelpCircle className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      id="confirm-dialog-title"
                      className="text-base font-bold text-slate-900 font-sans leading-snug"
                    >
                      {options.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => close(false)}
                      className="rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition -mt-1 -mr-1"
                      aria-label="Close dialog"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {options.description && (
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {options.description}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => close(false)}
                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 px-4 py-2 text-xs font-medium transition"
              >
                {options.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => close(true)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition ${confirmBtnCls}`}
              >
                {options.confirmLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used inside ConfirmDialogProvider");
  }
  return ctx;
}
