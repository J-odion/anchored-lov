import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Calendar,
  Edit3,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

interface GlobalActivity {
  id: string;
  contactId: string;
  activityIndex: number;
  contactName: string;
  contactEmail: string;
  type: string;
  subject: string;
  description?: string;
  author: string;
  createdAt: string;
}

interface SimpleContact {
  _id: string;
  name?: string;
  email: string;
}

export function ActivityFeed({ contacts }: { contacts: SimpleContact[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const [contactId, setContactId] = useState("");
  const [type, setType] = useState<"note" | "call" | "whatsapp" | "meeting">(
    "call",
  );
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const { data: activities = [], isLoading } = useQuery<GlobalActivity[]>({
    queryKey: ["admin", "activities"],
    queryFn: async () => (await adminApi.get("/crm/activities?limit=80")).data,
  });

  const logMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/crm/contacts/${contactId}/activities`, {
          type,
          subject: subject.trim(),
          description: description.trim(),
        })
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Activity logged!");
      setSubject("");
      setDescription("");
    },
    onError: () => toast.error("Failed to log activity"),
  });

  const deleteActivityMutation = useMutation({
    mutationFn: async ({
      contactId: cId,
      index,
    }: {
      contactId: string;
      index: number;
    }) => (await adminApi.delete(`/crm/contacts/${cId}/activities/${index}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Activity deleted");
    },
    onError: () => toast.error("Failed to delete activity"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !subject.trim()) {
      toast.error("Please select a contact and enter a subject.");
      return;
    }
    logMutation.mutate();
  };

  const getIcon = (t: string) => {
    switch (t) {
      case "call":
        return <Phone className="w-3.5 h-3.5 text-blue-600" />;
      case "whatsapp":
        return <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />;
      case "email":
        return <Mail className="w-3.5 h-3.5 text-purple-600" />;
      case "meeting":
      case "booking":
        return <Calendar className="w-3.5 h-3.5 text-maroon" />;
      case "form":
        return <FileText className="w-3.5 h-3.5 text-amber-600" />;
      default:
        return <Edit3 className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="pb-3 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
          Activity Log
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Chronological audit trail of calls, WhatsApp follow-ups, emails,
          bookings, form submissions, and status updates.
        </p>
      </div>

      {/* Log New Activity */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900 font-sans">
          Log New Activity
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="call">Phone Call</option>
              <option value="whatsapp">WhatsApp Follow-up</option>
              <option value="meeting">Meeting / Session</option>
              <option value="note">General Note</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              Contact
            </label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="">Select contact...</option>
              {contacts.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name ? `${c.name} (${c.email})` : c.email}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              Subject
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Discovery call follow-up"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add notes or next steps..."
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={logMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-4 py-2 text-xs font-medium disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          {logMutation.isPending ? "Logging..." : "Log Activity"}
        </button>
      </form>

      {/* Activity Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {isLoading ? (
          <p className="p-10 text-center text-xs text-slate-400">
            Loading activity feed...
          </p>
        ) : activities.length === 0 ? (
          <p className="p-10 text-center text-xs text-slate-400">
            No activities logged yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Contact</th>
                  <th className="py-2.5 px-4">Activity</th>
                  <th className="py-2.5 px-4">By</th>
                  <th className="py-2.5 px-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {activities.map((act) => (
                  <tr
                    key={act.id}
                    onClick={() => navigate(`/admin/contacts/${act.contactId}`)}
                    className="hover:bg-slate-50/80 cursor-pointer"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 capitalize font-medium text-slate-700">
                        {getIcon(act.type)}
                        {act.type.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {act.contactName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {act.contactEmail}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-slate-900">
                        {act.subject}
                      </div>
                      {act.description && (
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {act.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{act.author}</td>
                    <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span>
                          {act.createdAt
                            ? format(new Date(act.createdAt), "MMM d, h:mm a")
                            : "—"}
                        </span>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const ok = await confirm({
                              title: "Delete Activity",
                              description: `Remove "${act.subject}" from the activity log?`,
                              confirmLabel: "Delete",
                              tone: "danger",
                            });
                            if (!ok) return;
                            deleteActivityMutation.mutate({
                              contactId: act.contactId,
                              index: act.activityIndex,
                            });
                          }}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50"
                          title="Delete activity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
