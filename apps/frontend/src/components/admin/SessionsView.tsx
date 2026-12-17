import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar, Link2, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import type { EmailTarget } from "./EmailComposerModal";

export type SessionStatus =
  | "scheduled"
  | "completed"
  | "no_show"
  | "rescheduled"
  | "canceled";

export interface ScheduledSession {
  contactId: string;
  clientName: string;
  clientEmail: string;
  service: string;
  sessionType: string;
  preferredDate: string;
  preferredTime?: string;
  paymentStatus: "approved" | "pending" | "rejected" | "refunded";
  sessionStatus?: SessionStatus;
  meetingLink?: string;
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
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const updateSessionMutation = useMutation({
    mutationFn: async (payload: {
      contactId: string;
      reference: string;
      sessionStatus?: SessionStatus;
      meetingLink?: string;
    }) =>
      (
        await adminApi.patch(
          `/crm/contacts/${payload.contactId}/bookings/session`,
          {
            reference: payload.reference,
            sessionStatus: payload.sessionStatus,
            meetingLink: payload.meetingLink,
          },
        )
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Session updated");
    },
    onError: () => toast.error("Failed to update session"),
  });

  const deleteBookingMutation = useMutation({
    mutationFn: async ({
      contactId,
      reference,
    }: {
      contactId: string;
      reference: string;
    }) =>
      (
        await adminApi.delete(
          `/crm/contacts/${contactId}/bookings/${encodeURIComponent(reference)}`,
        )
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Booking deleted");
    },
    onError: () => toast.error("Failed to delete booking"),
  });

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-12 text-center">
        <Calendar className="h-9 w-9 text-slate-300 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-slate-900 font-sans">
          No scheduled sessions yet
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          When clients book with a preferred date and time, their sessions
          appear here for scheduling, status tracking, and meeting-link
          follow-ups.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[760px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
            <tr>
              <th className="py-2.5 px-4">Date &amp; Time</th>
              <th className="py-2.5 px-4">Client</th>
              <th className="py-2.5 px-4">Service &amp; Format</th>
              <th className="py-2.5 px-4">Payment</th>
              <th className="py-2.5 px-4">Session Status</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {sessions.map((s, idx) => (
              <tr
                key={`${s.contactId}-${s.reference || idx}`}
                onClick={() => onInspectClient(s.contactId)}
                className="hover:bg-slate-50/80 transition cursor-pointer"
              >
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="font-mono font-semibold text-slate-900">
                    {s.preferredDate}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {s.preferredTime || "Flexible time"}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-semibold text-slate-900">
                    {s.clientName}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {s.clientEmail}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-800">{s.service}</div>
                  <div className="text-[11px] text-slate-400">
                    {s.sessionType || "Online"}
                  </div>
                  {s.meetingLink && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline mt-0.5"
                    >
                      <Link2 className="w-3 h-3" /> Join Link
                    </a>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      s.paymentStatus === "pending"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : s.paymentStatus === "rejected"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {s.paymentStatus}
                  </span>
                </td>
                <td
                  className="py-3 px-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  {s.reference ? (
                    <select
                      value={s.sessionStatus || "scheduled"}
                      disabled={updateSessionMutation.isPending}
                      onChange={(e) =>
                        updateSessionMutation.mutate({
                          contactId: s.contactId,
                          reference: s.reference!,
                          sessionStatus: e.target.value as SessionStatus,
                        })
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="rescheduled">Rescheduled</option>
                      <option value="no_show">No-Show</option>
                      <option value="canceled">Canceled</option>
                    </select>
                  ) : (
                    <span className="capitalize text-slate-500">
                      {s.sessionStatus || "scheduled"}
                    </span>
                  )}
                </td>
                <td
                  className="py-3 px-4 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1.5">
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
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium"
                    >
                      <Mail className="h-3 w-3" />
                      Send Link
                    </button>
                    {s.reference && (
                      <button
                        type="button"
                        disabled={deleteBookingMutation.isPending}
                        onClick={async () => {
                          const ok = await confirm({
                            title: "Delete Session Booking",
                            description: `Permanently delete the "${s.service}" booking for ${s.clientName}?`,
                            confirmLabel: "Delete",
                            tone: "danger",
                          });
                          if (!ok) return;
                          deleteBookingMutation.mutate({
                            contactId: s.contactId,
                            reference: s.reference!,
                          });
                        }}
                        className="inline-flex items-center h-7 px-2 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        title="Delete booking"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
