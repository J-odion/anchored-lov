import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { BellRing, Loader2, Mail, Plus, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

interface CampaignRecord {
  _id: string;
  subject: string;
  message: string;
  audienceType: "all" | "subscribers" | "clients" | "leads" | "tag";
  audienceTag?: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: "sent" | "partial" | "failed";
  createdBy: string;
  sentAt: string;
}

export function CampaignsManager({ availableTags }: { availableTags: string[] }) {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [showCompose, setShowCompose] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [audienceType, setAudienceType] = useState<
    "subscribers" | "clients" | "leads" | "all" | "tag"
  >("subscribers");
  const [audienceTag, setAudienceTag] = useState("");

  const { data: campaigns = [], isLoading } = useQuery<CampaignRecord[]>({
    queryKey: ["admin", "campaigns"],
    queryFn: async () => (await adminApi.get("/crm/campaigns")).data,
  });

  const sendMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post("/crm/campaigns/send", {
          subject: subject.trim(),
          message: message.trim(),
          audienceType,
          audienceTag: audienceType === "tag" ? audienceTag.trim() : undefined,
        })
      ).data,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaigns"] });
      toast.success(
        `Broadcast sent! Delivered: ${res.sentCount}, Failed: ${res.failedCount}`,
      );
      setSubject("");
      setMessage("");
      setAudienceTag("");
      setShowCompose(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || "Failed to send broadcast";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    },
  });

  const remindersMutation = useMutation({
    mutationFn: async () => (await adminApi.post("/crm/reminders/send")).data,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      if (res.sent === 0) {
        toast.info(
          "No unsent session reminders due for today or tomorrow.",
        );
      } else {
        toast.success(`Sent ${res.sent} upcoming session reminder(s)!`);
      }
    },
    onError: () => toast.error("Failed to trigger session reminders"),
  });

  const deleteCampaignMutation = useMutation({
    mutationFn: async (id: string) =>
      (await adminApi.delete(`/crm/campaigns/${id}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaigns"] });
      toast.success("Campaign deleted");
    },
    onError: () => toast.error("Failed to delete campaign"),
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error("Subject and message are required");
      return;
    }
    if (audienceType === "tag" && !audienceTag.trim()) {
      toast.error("Please select or enter a tag");
      return;
    }
    const ok = await confirm({
      title: "Send Broadcast Email",
      description: `Send "${subject.trim()}" to ${audienceType === "tag" ? `contacts tagged "${audienceTag.trim()}"` : `all ${audienceType}`} now?`,
      confirmLabel: "Send Broadcast",
      tone: "default",
    });
    if (!ok) return;
    sendMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
            Email Campaigns &amp; Reminders
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Send broadcast newsletters to subscribers, clients, leads, or tagged
            segments, and trigger 24-hour session reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={remindersMutation.isPending}
            onClick={() => remindersMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-medium transition disabled:opacity-50"
          >
            {remindersMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <BellRing className="w-3.5 h-3.5 text-amber-600" />
            )}
            Send 24h Reminders
          </button>
          <button
            type="button"
            onClick={() => setShowCompose(!showCompose)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-3.5 py-1.5 text-xs font-medium transition"
          >
            {showCompose ? (
              <>
                <X className="w-3.5 h-3.5" /> Cancel
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" /> New Broadcast
              </>
            )}
          </button>
        </div>
      </div>

      {showCompose && (
        <form
          onSubmit={handleSend}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 font-sans">
            Compose Broadcast Email
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                Target Audience
              </label>
              <select
                value={audienceType}
                onChange={(e) => setAudienceType(e.target.value as any)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-maroon focus:outline-none"
              >
                <option value="subscribers">Newsletter Subscribers</option>
                <option value="clients">All Clients</option>
                <option value="leads">All Leads</option>
                <option value="all">All Contacts</option>
                <option value="tag">Specific Tag</option>
              </select>
            </div>

            {audienceType === "tag" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">
                  Tag Name
                </label>
                <input
                  type="text"
                  list="available-crm-tags"
                  value={audienceTag}
                  onChange={(e) => setAudienceTag(e.target.value)}
                  placeholder="e.g. premarital, couples, vip"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-maroon focus:outline-none"
                />
                <datalist id="available-crm-tags">
                  {availableTags.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 block">
              Subject Line
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Monthly Encouragement from Anchored Love"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-maroon focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 block">
              Message Body (use{" "}
              <code className="bg-slate-100 px-1 rounded">{"{{name}}"}</code>{" "}
              for personalization)
            </label>
            <textarea
              rows={6}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your newsletter or announcement..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-maroon focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCompose(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-4 py-2 text-xs font-medium disabled:opacity-60"
            >
              {sendMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {sendMutation.isPending ? "Sending..." : "Send Broadcast"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center gap-2">
          <Mail className="w-4 h-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900 font-sans">
            Sent Campaigns ({campaigns.length})
          </h2>
        </div>

        {isLoading ? (
          <p className="p-10 text-center text-xs text-slate-400">
            Loading campaigns...
          </p>
        ) : campaigns.length === 0 ? (
          <p className="p-10 text-center text-xs text-slate-400">
            No broadcast campaigns sent yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4">Audience</th>
                  <th className="py-2.5 px-4">Delivery</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Sent At</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {campaigns.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900 max-w-xs truncate">
                      {c.subject}
                    </td>
                    <td className="py-3 px-4 capitalize">
                      {c.audienceType === "tag"
                        ? `Tag: ${c.audienceTag}`
                        : c.audienceType}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {c.sentCount}/{c.recipientCount} delivered
                      {c.failedCount > 0 ? ` (${c.failedCount} failed)` : ""}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          c.status === "sent"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : c.status === "partial"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {c.sentAt
                        ? format(new Date(c.sentAt), "MMM d, yyyy h:mm a")
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={deleteCampaignMutation.isPending}
                        onClick={async () => {
                          const ok = await confirm({
                            title: "Delete Campaign",
                            description: `Remove campaign "${c.subject}" from history?`,
                            confirmLabel: "Delete",
                            tone: "danger",
                          });
                          if (!ok) return;
                          deleteCampaignMutation.mutate(c._id);
                        }}
                        className="inline-flex items-center h-7 px-2 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        title="Delete campaign"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
