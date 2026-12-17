import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Copy,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

export interface FormFieldDef {
  id: string;
  label: string;
  type: "text" | "textarea" | "email" | "select" | "rating";
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface IntakeFormRecord {
  _id: string;
  slug: string;
  title: string;
  description?: string;
  isActive: boolean;
  isSystem?: boolean;
  fields: FormFieldDef[];
  submissionCount?: number;
  createdAt?: string;
}

interface FormSubmissionRecord {
  _id: string;
  formId: string;
  formTitle: string;
  respondentName?: string;
  respondentEmail?: string;
  answers: Record<string, string>;
  createdAt?: string;
}

export function FormsManager() {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Partial<IntakeFormRecord> | null>(
    null,
  );
  const [viewingSubsFor, setViewingSubsFor] =
    useState<IntakeFormRecord | null>(null);

  const { data: forms = [], isLoading } = useQuery<IntakeFormRecord[]>({
    queryKey: ["admin", "forms"],
    queryFn: async () => (await adminApi.get("/crm/forms")).data,
  });

  const { data: submissions = [], isLoading: subsLoading } = useQuery<
    FormSubmissionRecord[]
  >({
    queryKey: ["admin", "form-submissions", viewingSubsFor?._id],
    queryFn: async () =>
      (await adminApi.get(`/crm/forms/${viewingSubsFor!._id}/submissions`))
        .data,
    enabled: Boolean(viewingSubsFor?._id),
  });

  const saveMutation = useMutation({
    mutationFn: async (form: Partial<IntakeFormRecord>) => {
      const payload = {
        slug: form.slug,
        title: form.title,
        description: form.description || "",
        isActive: form.isActive ?? true,
        fields: form.fields || [],
      };
      if (form._id) {
        return (await adminApi.patch(`/crm/forms/${form._id}`, payload)).data;
      }
      return (await adminApi.post("/crm/forms", payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "forms"] });
      toast.success("Form saved!");
      setEditing(null);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || "Failed to save form";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      (await adminApi.delete(`/crm/forms/${id}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "forms"] });
      toast.success("Form deleted");
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || "Failed to delete form";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    },
  });

  const deleteSubmissionMutation = useMutation({
    mutationFn: async (submissionId: string) =>
      (await adminApi.delete(`/crm/forms/submissions/${submissionId}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "form-submissions"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "forms"] });
      toast.success("Response deleted");
    },
    onError: () => toast.error("Failed to delete response"),
  });

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/forms/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success(`Copied link: /forms/${slug}`);
  };

  const openNewForm = () => {
    setEditing({
      title: "",
      slug: "",
      description: "",
      isActive: true,
      fields: [
        {
          id: `q_${Date.now()}`,
          label: "How can we best support you?",
          type: "textarea",
          required: true,
          placeholder: "Your response...",
        },
      ],
    });
  };

  const addField = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      fields: [
        ...(editing.fields || []),
        {
          id: `q_${Date.now()}`,
          label: "New Question",
          type: "text",
          required: false,
          placeholder: "Your answer...",
        },
      ],
    });
  };

  const updateField = (idx: number, patch: Partial<FormFieldDef>) => {
    if (!editing) return;
    const next = [...(editing.fields || [])];
    next[idx] = { ...next[idx], ...patch };
    setEditing({ ...editing, fields: next });
  };

  const removeField = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      fields: (editing.fields || []).filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
            Intake &amp; Feedback Forms
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Share pre-counseling intake and post-session review forms with
            clients. Responses automatically link to their CRM profile.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-3.5 py-1.5 text-xs font-medium transition w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          New Form
        </button>
      </div>

      {/* Form Builder */}
      {editing && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 font-sans">
              {editing._id ? "Edit Form" : "Create New Form"}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Form Title
              </label>
              <input
                type="text"
                value={editing.title || ""}
                onChange={(e) => {
                  const title = e.target.value;
                  const slug = editing._id
                    ? editing.slug
                    : title
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)+/g, "");
                  setEditing({ ...editing, title, slug });
                }}
                placeholder="e.g. Premarital Readiness Questionnaire"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                URL Slug (/forms/...)
              </label>
              <input
                type="text"
                value={editing.slug || ""}
                onChange={(e) =>
                  setEditing({ ...editing, slug: e.target.value })
                }
                placeholder="premarital-readiness"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={editing.description || ""}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
              placeholder="Brief instructions shown at the top of the form..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Questions ({editing.fields?.length || 0})
              </span>
              <button
                type="button"
                onClick={addField}
                className="inline-flex items-center gap-1 text-xs font-medium text-maroon hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {(editing.fields || []).map((f, idx) => (
              <div
                key={f.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="grid sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) =>
                      updateField(idx, { label: e.target.value })
                    }
                    placeholder="Question label"
                    className="sm:col-span-6 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={f.type}
                    onChange={(e) =>
                      updateField(idx, { type: e.target.value as any })
                    }
                    className="sm:col-span-3 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="text">Short Text</option>
                    <option value="textarea">Long Text</option>
                    <option value="select">Dropdown</option>
                    <option value="rating">1–5 Rating</option>
                    <option value="email">Email</option>
                  </select>
                  <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={(e) =>
                        updateField(idx, { required: e.target.checked })
                      }
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="sm:col-span-1 text-rose-500 hover:text-rose-700 justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {f.type === "select" && (
                  <input
                    type="text"
                    value={(f.options || []).join(", ")}
                    onChange={(e) =>
                      updateField(idx, {
                        options: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Comma-separated options (e.g. Option A, Option B)"
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate(editing)}
              className="rounded-lg bg-maroon hover:bg-maroon/90 text-white px-4 py-1.5 text-xs font-medium disabled:opacity-60"
            >
              {saveMutation.isPending ? "Saving..." : "Save Form"}
            </button>
          </div>
        </div>
      )}

      {/* Forms Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {isLoading ? (
          <p className="p-10 text-center text-xs text-slate-400">
            Loading forms...
          </p>
        ) : forms.length === 0 ? (
          <p className="p-10 text-center text-xs text-slate-400">
            No forms yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[660px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Form</th>
                  <th className="py-2.5 px-4">Shareable Link</th>
                  <th className="py-2.5 px-4">Questions</th>
                  <th className="py-2.5 px-4">Responses</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {forms.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-maroon shrink-0" />
                        {f.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {f.description}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      /forms/{f.slug}
                    </td>
                    <td className="py-3 px-4 font-mono">{f.fields.length}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {f.submissionCount || 0}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyLink(f.slug)}
                          className="inline-flex items-center gap-1 h-7 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px]"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <a
                          href={`/forms/${f.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 h-7 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px]"
                        >
                          <ExternalLink className="w-3 h-3" /> Open
                        </a>
                        <button
                          type="button"
                          onClick={() => setViewingSubsFor(f)}
                          className="inline-flex items-center gap-1 h-7 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px]"
                        >
                          <Eye className="w-3 h-3" /> Responses
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(f)}
                          className="inline-flex items-center h-7 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700"
                          title="Edit"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: "Delete Form",
                              description: `Permanently delete form "${f.title}" and all its submitted responses?`,
                              confirmLabel: "Delete Form",
                              tone: "danger",
                            });
                            if (!ok) return;
                            deleteMutation.mutate(f._id);
                          }}
                          className="inline-flex items-center h-7 px-2 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                          title="Delete form"
                        >
                          <Trash2 className="w-3 h-3" />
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

      {/* Submissions Modal */}
      {viewingSubsFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-sans">
                  {viewingSubsFor.title} — Responses
                </h3>
                <p className="text-[11px] text-slate-500">
                  {submissions.length} submission(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingSubsFor(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {subsLoading ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Loading responses...
                </p>
              ) : submissions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No submissions received yet. Copy and share the form link with
                  your clients.
                </p>
              ) : (
                submissions.map((sub) => (
                  <div
                    key={sub._id}
                    className="rounded-lg border border-slate-200 p-4 space-y-2.5 bg-slate-50/40"
                  >
                    <div className="flex items-center justify-between text-xs border-b border-slate-200/70 pb-2">
                      <div>
                        <span className="font-semibold text-slate-900">
                          {sub.respondentName || "Anonymous"}
                        </span>
                        {sub.respondentEmail && (
                          <span className="ml-2 font-mono text-[11px] text-slate-500">
                            {sub.respondentEmail}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          {sub.createdAt
                            ? format(new Date(sub.createdAt), "MMM d, yyyy p")
                            : ""}
                        </span>
                        <button
                          type="button"
                          disabled={deleteSubmissionMutation.isPending}
                          onClick={async () => {
                            const ok = await confirm({
                              title: "Delete Form Response",
                              description:
                                "Permanently remove this submitted response?",
                              confirmLabel: "Delete",
                              tone: "danger",
                            });
                            if (!ok) return;
                            deleteSubmissionMutation.mutate(sub._id);
                          }}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50"
                          title="Delete response"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {Object.entries(sub.answers || {}).map(([k, v]) => {
                        const fieldLabel =
                          viewingSubsFor.fields.find((fl) => fl.id === k)
                            ?.label || k;
                        return (
                          <div key={k}>
                            <div className="text-[11px] font-semibold text-slate-500">
                              {fieldLabel}
                            </div>
                            <div className="text-slate-800 whitespace-pre-wrap">
                              {v || "—"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
