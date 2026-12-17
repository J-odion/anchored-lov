import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  FolderKanban,
  HeartHandshake,
  Loader2,
  PauseCircle,
  Plus,
  Receipt,
  Send,
  Target,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

export type ProjectStatus =
  | "draft"
  | "published"
  | "completed"
  | "postponed"
  | "canceled";

export interface ProjectGoal {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
}

export interface TeamMember {
  _id: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
}

export interface ProjectExpense {
  _id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface ProjectDonation {
  _id: string;
  donorName: string;
  donorEmail?: string;
  amount: number;
  paymentMethod: "paystack" | "bank_transfer" | "cash" | "other";
  paymentStatus?: "pending" | "approved" | "rejected";
  paystackReference?: string;
  note?: string;
  anonymous: boolean;
  createdAt?: string;
}

export interface ProjectCashFlow {
  budgetAmount: number;
  totalDonations: number;
  pendingDonationsAmount?: number;
  pendingDonationsCount?: number;
  totalSpent: number;
  netCashBalance: number;
  budgetRemaining: number;
  fundingGap: number;
  fundingProgressPercent: number;
  budgetUtilizationPercent: number;
  isOverBudget: boolean;
  isCashDeficit: boolean;
}

export interface ProjectRecord {
  _id: string;
  name: string;
  slug: string;
  proposedDate: string;
  description: string;
  status: ProjectStatus;
  budgetAmount: number;
  goals: ProjectGoal[];
  coreTeam: TeamMember[];
  expenses: ProjectExpense[];
  donations: ProjectDonation[];
  completionReview?: string;
  completedAt?: string;
  statusReason?: string;
  postponedToDate?: string;
  publishedAt?: string;
  createdAt?: string;
  cashFlow: ProjectCashFlow;
}

const STATUS_STYLES: Record<ProjectStatus, string> = {
  draft: "bg-stone-200/80 text-stone-700",
  published: "bg-emerald-100 text-emerald-800",
  completed: "bg-maroon/10 text-maroon",
  postponed: "bg-amber-100 text-amber-800",
  canceled: "bg-red-100 text-red-700",
};

function getApiError(err: any, fallback: string): string {
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || fallback;
}

export function ProjectsManager({ search }: { search: string }) {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: projects = [], isLoading } = useQuery<ProjectRecord[]>({
    queryKey: ["admin", "projects"],
    queryFn: async () => (await adminApi.get("/projects")).data,
  });

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === selectedId) || null,
    [projects, selectedId],
  );

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.description} ${p.status} ${p.proposedDate}`
        .toLowerCase()
        .includes(q);
    });
  }, [projects, statusFilter, search]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "projects"] });

  const deleteProjectMutation = useMutation({
    mutationFn: async (id: string) =>
      (await adminApi.delete(`/projects/${id}`)).data,
    onSuccess: () => {
      invalidate();
      toast.success("Project deleted");
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to delete project")),
  });

  if (selectedProject) {
    return (
      <ProjectDetailWorkspace
        project={selectedProject}
        onBack={() => setSelectedId(null)}
        onUpdated={invalidate}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(
            ["all", "draft", "published", "completed", "postponed", "canceled"] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? "bg-maroon text-cream"
                  : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-maroon text-cream px-5 py-2.5 text-sm font-medium hover:bg-maroon/90 transition shadow-xs"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border/60 rounded-3xl p-12 text-center text-muted-foreground">
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-card border border-border/60 rounded-3xl p-12 text-center">
          <FolderKanban className="h-10 w-10 text-maroon/40 mx-auto mb-3" />
          <h3 className="font-display text-xl text-foreground">No projects yet</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Create a community initiative or outreach project, save as draft, or publish to accept donations.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-5 py-2.5 text-sm font-medium hover:bg-maroon/90 transition"
          >
            <Plus className="h-4 w-4" />
            Create First Project
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[760px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="py-2.5 px-4">Project</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Target Date</th>
                  <th className="py-2.5 px-4">Funding Progress</th>
                  <th className="py-2.5 px-4">Spent</th>
                  <th className="py-2.5 px-4">Net Cash</th>
                  <th className="py-2.5 px-4">Goals / Team</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredProjects.map((project) => {
                  const completedGoals = project.goals.filter(
                    (g) => g.completed,
                  ).length;
                  const pct = Math.min(
                    100,
                    Math.max(0, project.cashFlow.fundingProgressPercent || 0),
                  );
                  return (
                    <tr
                      key={project._id}
                      onClick={() => setSelectedId(project._id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 truncate">
                          {project.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {project.description || "No description added yet."}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${STATUS_STYLES[project.status]}`}
                        >
                          {project.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {project.proposedDate}
                      </td>
                      <td className="py-3 px-4 min-w-[180px]">
                        <div className="flex items-center justify-between text-[11px] mb-1 font-mono">
                          <span className="font-semibold text-slate-900">
                            ₦{project.cashFlow.totalDonations.toLocaleString()}
                          </span>
                          <span className="text-slate-400">
                            / ₦{project.cashFlow.budgetAmount.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-maroon transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        ₦{project.cashFlow.totalSpent.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold whitespace-nowrap">
                        <span
                          className={
                            project.cashFlow.netCashBalance < 0
                              ? "text-rose-600"
                              : "text-emerald-700"
                          }
                        >
                          ₦{project.cashFlow.netCashBalance.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">
                          {completedGoals}/{project.goals.length}
                        </span>{" "}
                        goals ·{" "}
                        <span className="font-semibold text-slate-800">
                          {project.coreTeam.length}
                        </span>{" "}
                        team
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedId(project._id)}
                            className="inline-flex items-center h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition"
                          >
                            Manage →
                          </button>
                          <button
                            type="button"
                            disabled={deleteProjectMutation.isPending}
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Delete Project",
                                description: `Permanently delete project "${project.name}" and all its goals, expenses, and donations?`,
                                confirmLabel: "Delete Project",
                                tone: "danger",
                              });
                              if (!ok) return;
                              deleteProjectMutation.mutate(project._id);
                            }}
                            className="inline-flex items-center h-7 px-2 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition"
                            title="Delete project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateModal && (
        <CreateProjectModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(created) => {
            invalidate();
            setShowCreateModal(false);
            setSelectedId(created._id);
          }}
        />
      )}
    </div>
  );
}

function CreateProjectModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (project: ProjectRecord) => void;
}) {
  const [name, setName] = useState("");
  const [proposedDate, setProposedDate] = useState("");
  const [description, setDescription] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("0");
  const [submitting, setSubmitting] = useState<"draft" | "published" | null>(
    null,
  );

  const submit = async (status: "draft" | "published") => {
    if (!name.trim() || !proposedDate) {
      toast.error("Project name and proposed date are required.");
      return;
    }
    if (status === "published" && !description.trim()) {
      toast.error("Please add a project description before publishing.");
      return;
    }

    setSubmitting(status);
    try {
      const res = await adminApi.post("/projects", {
        name: name.trim(),
        proposedDate,
        description: description.trim(),
        budgetAmount: Number(budgetAmount) || 0,
        status,
      });
      toast.success(
        status === "published"
          ? "Project published!"
          : "Project saved as draft.",
      );
      onCreated(res.data);
    } catch (err: any) {
      toast.error(getApiError(err, "Failed to create project."));
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-3xl bg-card border border-border/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
          <h3 className="font-display text-xl">Create New Project</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-cream/10 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Project Name *
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Lagos Marriage Restoration Retreat"
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Proposed Date *
              </span>
              <input
                type="date"
                value={proposedDate}
                onChange={(e) => setProposedDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Planned Budget (₦)
              </span>
              <input
                type="number"
                min={0}
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Description {submitting === "published" ? "*" : ""}
            </span>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the purpose, target audience, and expected impact..."
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm border border-border hover:bg-cream transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submit("draft")}
              className="inline-flex items-center gap-2 rounded-full border border-maroon/30 bg-maroon/5 text-maroon px-5 py-2 text-sm font-medium hover:bg-maroon/10 transition disabled:opacity-60"
            >
              {submitting === "draft" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Save as Draft
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submit("published")}
              className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-5 py-2 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
            >
              {submitting === "published" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              <Send className="h-3.5 w-3.5" />
              Publish Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectDetailWorkspace({
  project,
  onBack,
  onUpdated,
}: {
  project: ProjectRecord;
  onBack: () => void;
  onUpdated: () => void;
}) {
  // Editable overview fields (synced when project updates from backend)
  const [name, setName] = useState(project.name);
  const [proposedDate, setProposedDate] = useState(project.proposedDate);
  const [description, setDescription] = useState(project.description);
  const [budgetAmount, setBudgetAmount] = useState(String(project.budgetAmount));

  useEffect(() => {
    setName(project.name);
    setProposedDate(project.proposedDate);
    setDescription(project.description);
    setBudgetAmount(String(project.budgetAmount));
    setReviewText(project.completionReview || "");
    setReasonText(project.statusReason || "");
    setNewProposedDate(project.postponedToDate || "");
  }, [project]);

  // Single-goal creation state
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDesc, setGoalDesc] = useState("");

  // Team member creation state
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState("");
  const [memberEmail, setMemberEmail] = useState("");

  // Expense creation state
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Operations");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [expNotes, setExpNotes] = useState("");

  // Donation recording state
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [donationAmount, setDonationAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "bank_transfer" | "cash" | "paystack" | "other"
  >("bank_transfer");
  const [donationRef, setDonationRef] = useState("");
  const [donationNote, setDonationNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  const confirm = useConfirm();

  // Enforced status modal state
  const [statusModal, setStatusModal] = useState<
    "completed" | "postponed" | "canceled" | null
  >(null);
  const [reviewText, setReviewText] = useState(project.completionReview || "");
  const [reasonText, setReasonText] = useState(project.statusReason || "");
  const [newProposedDate, setNewProposedDate] = useState(
    project.postponedToDate || "",
  );

  const saveOverviewMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.patch(`/projects/${project._id}`, {
          name: name.trim(),
          proposedDate,
          description: description.trim(),
          budgetAmount: Number(budgetAmount) || 0,
        })
      ).data,
    onSuccess: () => {
      onUpdated();
      toast.success("Project details saved");
    },
    onError: (err: any) => toast.error(getApiError(err, "Save failed")),
  });

  const statusMutation = useMutation({
    mutationFn: async (payload: {
      status: ProjectStatus;
      completionReview?: string;
      statusReason?: string;
      postponedToDate?: string;
    }) => (await adminApi.patch(`/projects/${project._id}/status`, payload)).data,
    onSuccess: (_, vars) => {
      onUpdated();
      setStatusModal(null);
      toast.success(`Project marked as ${vars.status}`);
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to update project status")),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async () =>
      (await adminApi.delete(`/projects/${project._id}`)).data,
    onSuccess: () => {
      onUpdated();
      toast.success("Project deleted");
      onBack();
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to delete project")),
  });

  const addGoalMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/projects/${project._id}/goals`, {
          title: goalTitle.trim(),
          description: goalDesc.trim() || undefined,
        })
      ).data,
    onSuccess: () => {
      setGoalTitle("");
      setGoalDesc("");
      onUpdated();
      toast.success("Goal added");
    },
    onError: (err: any) => toast.error(getApiError(err, "Failed to add goal")),
  });

  const toggleGoalMutation = useMutation({
    mutationFn: async ({
      goalId,
      completed,
    }: {
      goalId: string;
      completed: boolean;
    }) =>
      (
        await adminApi.patch(`/projects/${project._id}/goals/${goalId}`, {
          completed,
        })
      ).data,
    onSuccess: onUpdated,
  });

  const removeGoalMutation = useMutation({
    mutationFn: async (goalId: string) =>
      (await adminApi.delete(`/projects/${project._id}/goals/${goalId}`)).data,
    onSuccess: () => {
      onUpdated();
      toast.info("Goal removed");
    },
  });

  const addTeamMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/projects/${project._id}/team`, {
          name: memberName.trim(),
          role: memberRole.trim(),
          email: memberEmail.trim() || undefined,
        })
      ).data,
    onSuccess: () => {
      setMemberName("");
      setMemberRole("");
      setMemberEmail("");
      onUpdated();
      toast.success("Team member added");
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to add team member")),
  });

  const removeTeamMutation = useMutation({
    mutationFn: async (memberId: string) =>
      (await adminApi.delete(`/projects/${project._id}/team/${memberId}`)).data,
    onSuccess: () => {
      onUpdated();
      toast.info("Team member removed");
    },
  });

  const addExpenseMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/projects/${project._id}/expenses`, {
          title: expTitle.trim(),
          category: expCategory.trim(),
          amount: Number(expAmount),
          date: expDate,
          notes: expNotes.trim() || undefined,
        })
      ).data,
    onSuccess: () => {
      setExpTitle("");
      setExpAmount("");
      setExpNotes("");
      onUpdated();
      toast.success("Expense recorded");
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to record expense")),
  });

  const removeExpenseMutation = useMutation({
    mutationFn: async (expenseId: string) =>
      (await adminApi.delete(`/projects/${project._id}/expenses/${expenseId}`))
        .data,
    onSuccess: () => {
      onUpdated();
      toast.info("Expense deleted");
    },
  });

  const addDonationMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/projects/${project._id}/donations`, {
          donorName: donorName.trim(),
          donorEmail: donorEmail.trim() || undefined,
          amount: Number(donationAmount),
          paymentMethod,
          paystackReference: donationRef.trim() || undefined,
          note: donationNote.trim() || undefined,
          anonymous,
        })
      ).data,
    onSuccess: () => {
      setDonorName("");
      setDonorEmail("");
      setDonationAmount("");
      setDonationRef("");
      setDonationNote("");
      setAnonymous(false);
      onUpdated();
      toast.success("Donation recorded");
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to record donation")),
  });

  const updateDonationStatusMutation = useMutation({
    mutationFn: async ({
      donationId,
      paymentStatus,
    }: {
      donationId: string;
      paymentStatus: "approved" | "pending" | "rejected";
    }) =>
      (
        await adminApi.patch(
          `/projects/${project._id}/donations/${donationId}/status`,
          { paymentStatus },
        )
      ).data,
    onSuccess: (_, vars) => {
      onUpdated();
      toast.success(
        vars.paymentStatus === "approved"
          ? "Donation approved!"
          : `Donation marked as ${vars.paymentStatus}`,
      );
    },
    onError: (err: any) =>
      toast.error(getApiError(err, "Failed to update donation status")),
  });

  const removeDonationMutation = useMutation({
    mutationFn: async (donationId: string) =>
      (
        await adminApi.delete(
          `/projects/${project._id}/donations/${donationId}`,
        )
      ).data,
    onSuccess: () => {
      onUpdated();
      toast.info("Donation removed");
    },
  });

  const cf = project.cashFlow;
  const completedGoals = project.goals.filter((g) => g.completed).length;

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-cream transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </button>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${STATUS_STYLES[project.status]}`}
          >
            {project.status}
          </span>
        </div>

        {/* Enforced Lifecycle Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {project.status !== "published" && project.status !== "completed" && (
            <button
              type="button"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: "published" })}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 text-white px-4 py-2 text-xs font-medium hover:bg-emerald-800 transition"
            >
              <Send className="h-3.5 w-3.5" />
              Publish
            </button>
          )}
          {project.status !== "draft" && project.status !== "completed" && (
            <button
              type="button"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: "draft" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-cream transition"
            >
              Save as Draft
            </button>
          )}
          {project.status !== "completed" && (
            <button
              type="button"
              onClick={() => setStatusModal("completed")}
              className="inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-4 py-2 text-xs font-medium hover:bg-maroon/90 transition"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Complete & Review
            </button>
          )}
          {project.status !== "postponed" && project.status !== "completed" && (
            <button
              type="button"
              onClick={() => setStatusModal("postponed")}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-900 px-4 py-2 text-xs font-medium hover:bg-amber-200 transition"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Postpone
            </button>
          )}
          {project.status !== "canceled" && project.status !== "completed" && (
            <button
              type="button"
              onClick={() => setStatusModal("canceled")}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-100 text-red-700 px-4 py-2 text-xs font-medium hover:bg-red-200 transition"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Project
            </button>
          )}
          {(project.status === "draft" || project.status === "canceled") && (
            <button
              type="button"
              disabled={deleteProjectMutation.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: "Delete Project",
                  description: `Permanently delete "${project.name}"? This cannot be undone.`,
                  confirmLabel: "Delete Project",
                  tone: "danger",
                });
                if (!ok) return;
                deleteProjectMutation.mutate();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-card text-red-600 px-4 py-2 text-xs font-medium hover:bg-red-50 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Status Review / Reason Banners */}
      {project.status === "completed" && project.completionReview && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
          <div className="text-xs uppercase tracking-wider font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Project Completion Review
          </div>
          <p className="mt-2 text-sm text-emerald-950 whitespace-pre-wrap">
            {project.completionReview}
          </p>
        </div>
      )}

      {(project.status === "postponed" || project.status === "canceled") &&
        project.statusReason && (
          <div
            className={`rounded-2xl border p-5 ${
              project.status === "canceled"
                ? "bg-red-50 border-red-200 text-red-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div className="text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Reason for {project.status === "canceled" ? "Cancellation" : "Postponement"}
              {project.postponedToDate && ` · Rescheduled to ${project.postponedToDate}`}
            </div>
            <p className="mt-2 text-sm whitespace-pre-wrap">
              {project.statusReason}
            </p>
          </div>
        )}

      {/* Cash & Spending Flow KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-card border border-border/60 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5 text-maroon" />
            Planned Budget
          </div>
          <div className="text-2xl font-display text-foreground mt-1.5">
            ₦{cf.budgetAmount.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Remaining headroom: ₦{cf.budgetRemaining.toLocaleString()}
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border/60 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <HeartHandshake className="h-3.5 w-3.5 text-emerald-700" />
            Donations (Inflow)
          </div>
          <div className="text-2xl font-display text-emerald-700 mt-1.5">
            ₦{cf.totalDonations.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {cf.fundingProgressPercent}% of budget · Gap: ₦
            {cf.fundingGap.toLocaleString()}
            {(cf.pendingDonationsCount || 0) > 0 && (
              <span className="block text-amber-700 font-medium mt-0.5">
                {cf.pendingDonationsCount} pending transfer (₦
                {(cf.pendingDonationsAmount || 0).toLocaleString()})
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border/60 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5 text-ember" />
            Spending (Outflow)
          </div>
          <div className="text-2xl font-display text-ember mt-1.5">
            ₦{cf.totalSpent.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {cf.budgetUtilizationPercent}% of budget used
            {cf.isOverBudget && (
              <span className="ml-1.5 text-red-600 font-semibold">
                · Over budget
              </span>
            )}
          </div>
        </div>

        <div
          className={`rounded-2xl p-5 border ${
            cf.isCashDeficit
              ? "bg-red-50 border-red-200"
              : "bg-maroon text-cream border-maroon"
          }`}
        >
          <div
            className={`text-xs uppercase tracking-wider ${
              cf.isCashDeficit ? "text-red-700" : "text-cream/75"
            }`}
          >
            Net Cash Balance
          </div>
          <div
            className={`text-2xl font-display mt-1.5 ${
              cf.isCashDeficit ? "text-red-700" : "text-cream"
            }`}
          >
            ₦{cf.netCashBalance.toLocaleString()}
          </div>
          <div
            className={`text-xs mt-1 ${
              cf.isCashDeficit ? "text-red-600 font-medium" : "text-cream/75"
            }`}
          >
            {cf.isCashDeficit
              ? "Cash deficit (spending exceeds donations)"
              : "Available cash on hand"}
          </div>
        </div>
      </div>

      {/* Overview Edit + Goals + Team Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Project Details */}
        <div className="lg:col-span-5 rounded-3xl bg-card border border-border/60 p-6 space-y-4">
          <h3 className="font-display text-xl text-maroon">Project Overview</h3>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              Project Name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                Proposed Date
              </span>
              <input
                type="date"
                value={proposedDate}
                onChange={(e) => setProposedDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                Budget (₦)
              </span>
              <input
                type="number"
                min={0}
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              Description
            </span>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
            />
          </label>
          <button
            type="button"
            disabled={saveOverviewMutation.isPending}
            onClick={() => saveOverviewMutation.mutate()}
            className="rounded-full bg-maroon text-cream px-5 py-2 text-xs font-medium hover:bg-maroon/90 transition disabled:opacity-60"
          >
            {saveOverviewMutation.isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {/* Goals (Single-goal creation) */}
        <div className="lg:col-span-7 rounded-3xl bg-card border border-border/60 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl text-maroon flex items-center gap-2">
                <Target className="h-5 w-5" />
                Project Goals
              </h3>
              <span className="text-xs text-muted-foreground bg-cream px-3 py-1 rounded-full">
                {completedGoals} / {project.goals.length} achieved
              </span>
            </div>

            {project.goals.length === 0 ? (
              <p className="text-sm text-muted-foreground italic py-4">
                No goals added yet. Add goals one at a time below.
              </p>
            ) : (
              <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {project.goals.map((goal) => (
                  <li
                    key={goal._id}
                    className="flex items-start justify-between gap-3 rounded-2xl bg-cream/60 border border-border/50 px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        toggleGoalMutation.mutate({
                          goalId: goal._id,
                          completed: !goal.completed,
                        })
                      }
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      {goal.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            goal.completed
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {goal.title}
                        </p>
                        {goal.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {goal.description}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGoalMutation.mutate(goal._id)}
                      className="text-muted-foreground hover:text-red-600 p-1"
                      aria-label="Remove goal"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!goalTitle.trim()) return;
              addGoalMutation.mutate();
            }}
            className="pt-4 border-t border-border/50 space-y-2.5"
          >
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Add a Goal (1 per entry)
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Goal title (e.g., Host 50 couples)"
                className="rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
              <input
                type="text"
                value={goalDesc}
                onChange={(e) => setGoalDesc(e.target.value)}
                placeholder="Optional measurable detail..."
                className="rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={addGoalMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-4 py-2 text-xs font-medium hover:bg-maroon/90 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Goal
            </button>
          </form>
        </div>
      </div>

      {/* Core Team */}
      <div className="rounded-3xl bg-card border border-border/60 p-6 space-y-5">
        <h3 className="font-display text-xl text-maroon flex items-center gap-2">
          <Users className="h-5 w-5" />
          Core Team ({project.coreTeam.length})
        </h3>

        {project.coreTeam.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {project.coreTeam.map((m) => (
              <div
                key={m._id}
                className="flex items-start justify-between rounded-2xl bg-cream/60 border border-border/50 p-4"
              >
                <div>
                  <p className="font-medium text-sm text-foreground">{m.name}</p>
                  <p className="text-xs text-maroon font-medium">{m.role}</p>
                  {m.email && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {m.email}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeTeamMutation.mutate(m._id)}
                  className="text-muted-foreground hover:text-red-600 p-1"
                  aria-label="Remove team member"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!memberName.trim() || !memberRole.trim()) return;
            addTeamMutation.mutate();
          }}
          className="grid sm:grid-cols-4 gap-3 pt-2"
        >
          <input
            type="text"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="Member name *"
            className="rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
            required
          />
          <input
            type="text"
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
            placeholder="Role (e.g., Lead Coordinator) *"
            className="rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
            required
          />
          <input
            type="email"
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            placeholder="Email (optional)"
            className="rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
          />
          <button
            type="submit"
            disabled={addTeamMutation.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-maroon text-cream px-4 py-2 text-xs font-medium hover:bg-maroon/90 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Member
          </button>
        </form>
      </div>

      {/* Cash Flow Ledgers: Donations & Expenses */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Donations */}
        <div className="rounded-3xl bg-card border border-border/60 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-emerald-800 flex items-center gap-2">
              <HeartHandshake className="h-5 w-5" />
              Donations ({project.donations.length})
            </h3>
            <span className="text-sm font-semibold text-emerald-700">
              ₦{cf.totalDonations.toLocaleString()}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!donorName.trim() || !Number(donationAmount)) return;
              addDonationMutation.mutate();
            }}
            className="space-y-3 rounded-2xl bg-cream/60 border border-border/50 p-4"
          >
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Record Cause Donation
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Donor name *"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
              <input
                type="email"
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder="Donor email (for receipt)"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
              />
              <input
                type="number"
                min={1}
                value={donationAmount}
                onChange={(e) => setDonationAmount(e.target.value)}
                placeholder="Amount (₦) *"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="paystack">Paystack</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                value={donationRef}
                onChange={(e) => setDonationRef(e.target.value)}
                placeholder="Reference (optional)"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
              />
              <input
                type="text"
                value={donationNote}
                onChange={(e) => setDonationNote(e.target.value)}
                placeholder="Note (optional)"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                />
                Hide donor name publicly
              </label>
              <button
                type="submit"
                disabled={addDonationMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 text-white px-4 py-2 text-xs font-medium hover:bg-emerald-800 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Record Donation
              </button>
            </div>
          </form>

          {project.donations.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              No donations recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border/50 max-h-72 overflow-y-auto">
              {[...project.donations].reverse().map((d) => (
                <div
                  key={d._id}
                  className="py-3 flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground flex flex-wrap items-center gap-1.5">
                      {d.donorName}
                      {d.anonymous && (
                        <span className="text-[10px] uppercase bg-stone-200 text-stone-700 px-1.5 py-0.5 rounded">
                          Anonymous
                        </span>
                      )}
                      {d.paymentStatus === "pending" && (
                        <span className="text-[10px] uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                          Pending Approval
                        </span>
                      )}
                      {d.paymentStatus === "rejected" && (
                        <span className="text-[10px] uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">
                          Rejected
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {d.paymentMethod.replace("_", " ")}
                      {d.paystackReference ? ` · ${d.paystackReference}` : ""}
                    </p>
                    {d.note && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {d.note}
                      </p>
                    )}
                    {d.paymentStatus === "pending" && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={updateDonationStatusMutation.isPending}
                          onClick={async () => {
                            const ok = await confirm({
                              title: "Approve Cause Donation",
                              description: `Confirm donation of ₦${d.amount.toLocaleString()} from ${d.donorName}?`,
                              confirmLabel: "Approve Donation",
                              tone: "success",
                            });
                            if (!ok) return;
                            updateDonationStatusMutation.mutate({
                              donationId: d._id,
                              paymentStatus: "approved",
                            });
                          }}
                          className="rounded-full bg-emerald-700 text-white px-2.5 py-0.5 text-[11px] font-medium hover:bg-emerald-800 transition"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={updateDonationStatusMutation.isPending}
                          onClick={async () => {
                            const ok = await confirm({
                              title: "Reject Cause Donation",
                              description: `Mark donation of ₦${d.amount.toLocaleString()} from ${d.donorName} as rejected?`,
                              confirmLabel: "Reject",
                              tone: "danger",
                            });
                            if (!ok) return;
                            updateDonationStatusMutation.mutate({
                              donationId: d._id,
                              paymentStatus: "rejected",
                            });
                          }}
                          className="rounded-full bg-red-100 text-red-700 px-2.5 py-0.5 text-[11px] font-medium hover:bg-red-200 transition"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-emerald-700">
                      +₦{d.amount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Delete Donation Record",
                          description: `Remove donation of ₦${d.amount.toLocaleString()} from ${d.donorName}?`,
                          confirmLabel: "Delete",
                          tone: "danger",
                        });
                        if (!ok) return;
                        removeDonationMutation.mutate(d._id);
                      }}
                      className="text-muted-foreground hover:text-red-600 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expenses */}
        <div className="rounded-3xl bg-card border border-border/60 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-ember flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Spending / Expenses ({project.expenses.length})
            </h3>
            <span className="text-sm font-semibold text-ember">
              ₦{cf.totalSpent.toLocaleString()}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!expTitle.trim() || !Number(expAmount)) return;
              addExpenseMutation.mutate();
            }}
            className="space-y-3 rounded-2xl bg-cream/60 border border-border/50 p-4"
          >
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Record Spending Entry
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Expense item *"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
              >
                <option value="Venue">Venue</option>
                <option value="Materials">Materials & Print</option>
                <option value="Logistics">Logistics & Transport</option>
                <option value="Refreshments">Refreshments</option>
                <option value="Media">Media & Publicity</option>
                <option value="Operations">Operations</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="number"
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Amount (₦) *"
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
                required
              />
            </div>
            <input
              type="text"
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Notes / vendor (optional)"
              className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm focus:border-maroon focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={addExpenseMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-full bg-ember text-white px-4 py-2 text-xs font-medium hover:bg-ember/90 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Expense
              </button>
            </div>
          </form>

          {project.expenses.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              No expenses recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border/50 max-h-72 overflow-y-auto">
              {[...project.expenses].reverse().map((exp) => (
                <div
                  key={exp._id}
                  className="py-3 flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{exp.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {exp.category} · {exp.date}
                    </p>
                    {exp.notes && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {exp.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-ember">
                      -₦{exp.amount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeExpenseMutation.mutate(exp._id)}
                      className="text-muted-foreground hover:text-red-600 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Enforced Completion Review / Cancel / Postpone Modal */}
      {statusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-card border border-border/60 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
              <h3 className="font-display text-xl capitalize">
                {statusModal === "completed"
                  ? "Complete Project & Add Review"
                  : statusModal === "postponed"
                    ? "Postpone Project"
                    : "Cancel Project"}
              </h3>
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                className="rounded-full p-1.5 hover:bg-cream/10 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (statusModal === "completed") {
                  if (reviewText.trim().length < 10) {
                    toast.error(
                      "Please enter a completion review (at least 10 characters).",
                    );
                    return;
                  }
                  statusMutation.mutate({
                    status: "completed",
                    completionReview: reviewText.trim(),
                  });
                } else {
                  if (reasonText.trim().length < 5) {
                    toast.error(
                      `Please provide a clear reason for ${statusModal === "canceled" ? "canceling" : "postponing"} this project.`,
                    );
                    return;
                  }
                  statusMutation.mutate({
                    status: statusModal,
                    statusReason: reasonText.trim(),
                    ...(statusModal === "postponed" && newProposedDate
                      ? { postponedToDate: newProposedDate }
                      : {}),
                  });
                }
              }}
              className="p-6 space-y-4"
            >
              {statusModal === "completed" ? (
                <label className="block">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                    Completion Review & Impact Summary *
                  </span>
                  <textarea
                    rows={5}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Summarize outcomes, goals achieved, impact on participants, and lessons learned..."
                    className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-3 text-sm focus:border-maroon focus:outline-none"
                    required
                  />
                </label>
              ) : (
                <>
                  <label className="block">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                      Reason for{" "}
                      {statusModal === "canceled"
                        ? "Cancellation"
                        : "Postponement"}{" "}
                      *
                    </span>
                    <textarea
                      rows={4}
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      placeholder="Explain clearly why this project is being postponed or canceled..."
                      className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-3 text-sm focus:border-maroon focus:outline-none"
                      required
                    />
                  </label>
                  {statusModal === "postponed" && (
                    <label className="block">
                      <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                        New Proposed Date (Optional)
                      </span>
                      <input
                        type="date"
                        value={newProposedDate}
                        onChange={(e) => setNewProposedDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
                      />
                    </label>
                  )}
                </>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModal(null)}
                  className="rounded-full border border-border px-4 py-2 text-sm hover:bg-cream transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={statusMutation.isPending}
                  className="rounded-full bg-maroon text-cream px-5 py-2 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
                >
                  {statusMutation.isPending ? "Saving..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
