import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

export type PipelineStage =
  | "new_inquiry"
  | "consultation_booked"
  | "active_client"
  | "completed"
  | "archived";

export interface PipelineContact {
  _id: string;
  name?: string;
  email: string;
  phone?: string;
  status: "lead" | "client";
  pipelineStage?: PipelineStage;
  tags?: string[];
  bookings?: { service?: string; amountPaid?: number }[];
  inquiries?: { service?: string }[];
}

const STAGES: {
  id: PipelineStage;
  label: string;
  accent: string;
  next?: PipelineStage;
}[] = [
  {
    id: "new_inquiry",
    label: "New Inquiry",
    accent: "border-t-slate-400",
    next: "consultation_booked",
  },
  {
    id: "consultation_booked",
    label: "Consultation Booked",
    accent: "border-t-amber-500",
    next: "active_client",
  },
  {
    id: "active_client",
    label: "Active Client",
    accent: "border-t-emerald-600",
    next: "completed",
  },
  {
    id: "completed",
    label: "Completed",
    accent: "border-t-maroon",
  },
];

function inferStage(c: PipelineContact): PipelineStage {
  if (c.pipelineStage) return c.pipelineStage;
  return c.status === "client" ? "active_client" : "new_inquiry";
}

export function PipelineBoard({ contacts }: { contacts: PipelineContact[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const moveMutation = useMutation({
    mutationFn: async ({
      id,
      pipelineStage,
    }: {
      id: string;
      pipelineStage: PipelineStage;
    }) => {
      const payload: Record<string, string> = { pipelineStage };
      if (pipelineStage === "active_client" || pipelineStage === "completed") {
        payload.status = "client";
      }
      return (await adminApi.patch(`/crm/contacts/${id}`, payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Pipeline stage updated");
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update stage";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) =>
      (await adminApi.delete(`/crm/contacts/${id}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Contact deleted");
    },
    onError: () => toast.error("Failed to delete contact"),
  });

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
          Client Pipeline
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track contacts from initial inquiry through consultation to active
          counseling and completion.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {STAGES.map((stage) => {
          const items = contacts.filter((c) => inferStage(c) === stage.id);
          return (
            <div
              key={stage.id}
              className={`bg-slate-100/80 border border-slate-200 border-t-4 ${stage.accent} rounded-xl p-3 space-y-3`}
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-sans">
                  {stage.label}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-mono font-semibold text-slate-700">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-0.5">
                {items.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-white/50 p-4 text-center text-[11px] text-slate-400">
                    No contacts in this stage
                  </div>
                ) : (
                  items.map((c) => {
                    const latestService =
                      c.bookings?.[c.bookings.length - 1]?.service ||
                      c.inquiries?.[c.inquiries.length - 1]?.service ||
                      "General";
                    const totalPaid = (c.bookings || []).reduce(
                      (s, b) => s + (b.amountPaid || 0),
                      0,
                    );
                    return (
                      <div
                        key={c._id}
                        onClick={() => navigate(`/admin/contacts/${c._id}`)}
                        className="rounded-lg bg-white border border-slate-200 p-3 shadow-2xs hover:border-maroon/40 transition cursor-pointer space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {c.name || "Unnamed"}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 truncate">
                              {c.email}
                            </p>
                          </div>
                          {totalPaid > 0 && (
                            <span className="text-[11px] font-mono font-bold text-emerald-700 shrink-0">
                              ₦{totalPaid.toLocaleString()}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-600 truncate">
                          {latestService}
                        </div>

                        {c.tags && c.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.tags.slice(0, 3).map((t) => (
                              <span
                                key={t}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600"
                              >
                                <Tag className="w-2.5 h-2.5" />
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        <div
                          className="pt-1 border-t border-slate-100 flex items-center justify-between"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={deleteContactMutation.isPending}
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Delete Contact",
                                description: `Permanently delete ${c.name || c.email} and all associated records?`,
                                confirmLabel: "Delete Contact",
                                tone: "danger",
                              });
                              if (!ok) return;
                              deleteContactMutation.mutate(c._id);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-rose-600 hover:text-rose-800"
                            title="Delete contact"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          {stage.next && (
                            <button
                              type="button"
                              disabled={moveMutation.isPending}
                              onClick={() =>
                                moveMutation.mutate({
                                  id: c._id,
                                  pipelineStage: stage.next!,
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-maroon hover:underline"
                            >
                              Advance <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
