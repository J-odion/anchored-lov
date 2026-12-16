import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePaystackPayment } from "react-paystack";
import {
  Calendar,
  CheckCircle2,
  Circle,
  HeartHandshake,
  Loader2,
  Target,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { ProjectCashFlow, ProjectStatus } from "@/components/admin/ProjectsManager";
import {
  BankTransferModal,
  FALLBACK_BANK_DETAILS,
  type BankDetails,
} from "@/components/site/BankTransferModal";

interface PublicProject {
  _id: string;
  name: string;
  slug: string;
  proposedDate: string;
  description: string;
  status: ProjectStatus;
  budgetAmount: number;
  goals: { _id: string; title: string; description?: string; completed: boolean }[];
  coreTeam: { _id: string; name: string; role: string }[];
  donationsCount: number;
  recentDonations: {
    _id: string;
    donorName: string;
    amount: number;
    note?: string;
    createdAt?: string;
  }[];
  completionReview?: string;
  statusReason?: string;
  postponedToDate?: string;
  cashFlow: ProjectCashFlow;
}

export default function Projects() {
  const queryClient = useQueryClient();
  const [donatingTo, setDonatingTo] = useState<PublicProject | null>(null);

  const { data: projects = [], isLoading } = useQuery<PublicProject[]>({
    queryKey: ["public", "projects"],
    queryFn: async () => (await api.get("/projects/public")).data,
  });

  return (
    <>
      <section className="hero-glow border-b border-border/50">
        <div className="container-px mx-auto max-w-7xl pt-20 pb-14 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-card/80 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-maroon">
            Outreach & Initiatives
          </div>
          <h1 className="mt-5 font-display text-5xl sm:text-6xl text-balance">
            Community <em className="text-maroon">Projects</em>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-muted-foreground text-lg leading-relaxed">
            Partner with Anchored Love to strengthen families, sponsor counseling outreach, and bring faith-centered healing to communities.
          </p>
        </div>
      </section>

      <section className="container-px mx-auto max-w-7xl py-16 pb-24">
        {isLoading ? (
          <div className="py-16 flex items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-maroon" />
            Loading projects...
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-3xl bg-card border border-border/60 p-14 text-center max-w-2xl mx-auto">
            <HeartHandshake className="h-10 w-10 text-maroon/40 mx-auto mb-3" />
            <h2 className="font-display text-2xl text-foreground">
              New Initiatives Coming Soon
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We are preparing upcoming outreach projects. Check back soon or join our newsletter in the footer for announcements.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-8">
            {projects.map((project) => {
              const cf = project.cashFlow;
              const achieved = project.goals.filter((g) => g.completed).length;
              return (
                <article
                  key={project._id}
                  className="rounded-3xl bg-card border border-border/60 p-7 sm:p-8 shadow-soft flex flex-col justify-between gap-6"
                >
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${
                          project.status === "published"
                            ? "bg-emerald-100 text-emerald-800"
                            : project.status === "completed"
                              ? "bg-maroon/10 text-maroon"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {project.status === "published"
                          ? "Active Cause"
                          : project.status}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-ember" />
                        {project.proposedDate}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-3xl text-foreground">
                        {project.name}
                      </h2>
                      <p className="mt-3 text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                        {project.description}
                      </p>
                    </div>

                    {/* Funding Progress */}
                    {cf.budgetAmount > 0 && (
                      <div className="rounded-2xl bg-cream/70 border border-border/50 p-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-xl text-maroon">
                            ₦{cf.totalDonations.toLocaleString()}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            raised of ₦{cf.budgetAmount.toLocaleString()} goal (
                            {cf.fundingProgressPercent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-border/50 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-maroon transition-all"
                            style={{ width: `${cf.fundingProgressPercent}%` }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {project.donationsCount} supporter
                          {project.donationsCount === 1 ? "" : "s"}
                        </div>
                      </div>
                    )}

                    {/* Goals */}
                    {project.goals.length > 0 && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5 mb-2.5">
                          <Target className="h-3.5 w-3.5 text-maroon" />
                          Goals ({achieved}/{project.goals.length} achieved)
                        </h3>
                        <ul className="space-y-2">
                          {project.goals.map((g) => (
                            <li
                              key={g._id}
                              className="flex items-start gap-2.5 text-sm text-foreground/85"
                            >
                              {g.completed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                              )}
                              <span>{g.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Core Team */}
                    {project.coreTeam.length > 0 && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5 mb-2">
                          <Users className="h-3.5 w-3.5 text-maroon" />
                          Core Team
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {project.coreTeam.map((m) => (
                            <span
                              key={m._id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-cream border border-border/60 px-3 py-1 text-xs"
                            >
                              <span className="font-medium text-foreground">
                                {m.name}
                              </span>
                              <span className="text-muted-foreground">
                                · {m.role}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Completion Review or Postponement Notice */}
                    {project.status === "completed" && project.completionReview && (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                        <div className="text-xs uppercase tracking-wider font-semibold text-emerald-800">
                          Impact & Completion Review
                        </div>
                        <p className="mt-1.5 text-sm text-emerald-950 whitespace-pre-wrap">
                          {project.completionReview}
                        </p>
                      </div>
                    )}

                    {project.status === "postponed" && project.statusReason && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                        <div className="text-xs uppercase tracking-wider font-semibold text-amber-800">
                          Update · Postponed
                          {project.postponedToDate
                            ? ` to ${project.postponedToDate}`
                            : ""}
                        </div>
                        <p className="mt-1.5 text-sm text-amber-950">
                          {project.statusReason}
                        </p>
                      </div>
                    )}
                  </div>

                  {project.status === "published" && (
                    <div className="pt-4 border-t border-border/50">
                      <button
                        type="button"
                        onClick={() => setDonatingTo(project)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-maroon text-cream px-6 py-3 text-sm font-medium hover:bg-maroon/90 transition shadow-soft"
                      >
                        <HeartHandshake className="h-4 w-4" />
                        Donate to this Cause
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {donatingTo && (
        <DonateCauseModal
          project={donatingTo}
          onClose={() => setDonatingTo(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["public", "projects"] });
            setDonatingTo(null);
          }}
        />
      )}
    </>
  );
}

function DonateCauseModal({
  project,
  onClose,
  onSuccess,
}: {
  project: PublicProject;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [amount, setAmount] = useState("10000");
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [showTransferStep, setShowTransferStep] = useState(false);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  const { data: publicSettings } = useQuery<{
    paymentMode: "bank_transfer" | "paystack";
    bankDetails: BankDetails;
    paystackPublicKey: string;
    paystackConfigured: boolean;
  }>({
    queryKey: ["public", "settings"],
    queryFn: async () => (await api.get("/settings/public")).data,
    staleTime: 60_000,
  });

  const paymentMode = publicSettings?.paymentMode || "bank_transfer";
  const bankDetails = publicSettings?.bankDetails || FALLBACK_BANK_DETAILS;
  const activePaystackPublicKey =
    publicSettings?.paystackPublicKey ||
    import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ||
    "";

  const numericAmount = Math.max(100, Number(amount) || 0);

  const initializePayment = usePaystackPayment({
    reference: `cause_${Date.now()}`,
    email: donorEmail || "supporter@anchoredlovecounsel.com",
    amount: numericAmount * 100,
    currency: "NGN",
    publicKey: activePaystackPublicKey,
    metadata: {
      flow: "cause_donation",
      projectId: project._id,
      donorName: donorName.trim() || "Supporter",
      donorEmail: donorEmail.trim(),
      note: note.trim(),
      anonymous,
      custom_fields: [
        { display_name: "Cause", variable_name: "cause", value: project.name },
        { display_name: "Donor", variable_name: "donor", value: donorName || "Supporter" },
      ],
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorName.trim() || !donorEmail.trim() || numericAmount < 100) {
      toast.error("Please enter your name, email, and an amount of at least ₦100.");
      return;
    }

    if (paymentMode === "bank_transfer") {
      setShowTransferStep(true);
      return;
    }

    if (!activePaystackPublicKey) {
      toast.error(
        "Online donations are not configured yet. Please contact Anchored Love directly to support this cause.",
      );
      return;
    }

    initializePayment({
      onSuccess: async (reference: any) => {
        try {
          await api.post(`/projects/${project._id}/donations/public`, {
            donorName: donorName.trim(),
            donorEmail: donorEmail.trim(),
            amount: numericAmount,
            paymentMethod: "paystack",
            paystackReference: reference.reference,
            note: note.trim() || undefined,
            anonymous,
          });
          toast.success("Thank you for your generous donation!");
          onSuccess();
        } catch {
          toast.error(
            "Payment received, but we could not record the donation automatically. Please contact support.",
          );
        }
      },
      onClose: () => toast.info("Donation checkout closed"),
    });
  };

  const handleConfirmTransfer = async (transferRef: string) => {
    setSubmittingTransfer(true);
    try {
      const combinedNote = [note.trim(), transferRef ? `Transfer Ref: ${transferRef}` : ""]
        .filter(Boolean)
        .join(" · ");
      await api.post(`/projects/${project._id}/donations/public`, {
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        amount: numericAmount,
        paymentMethod: "bank_transfer",
        note: combinedNote || undefined,
        anonymous,
      });
      toast.success(
        "Thank you! Your transfer has been submitted and will be verified by our team.",
      );
      onSuccess();
    } catch {
      toast.error("Could not submit donation transfer. Please try again.");
    } finally {
      setSubmittingTransfer(false);
    }
  };

  if (showTransferStep) {
    return (
      <BankTransferModal
        open
        title="Donate via Bank Transfer"
        subtitle={project.name}
        amountNgn={numericAmount}
        bankDetails={bankDetails}
        submitting={submittingTransfer}
        onClose={() => setShowTransferStep(false)}
        onConfirm={handleConfirmTransfer}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-card border border-border/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
          <div>
            <h3 className="font-display text-xl">Support This Cause</h3>
            <p className="text-xs text-cream/80 mt-0.5">{project.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-cream/10 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[5000, 10000, 25000, 50000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  Number(amount) === preset
                    ? "bg-maroon text-cream border-maroon"
                    : "border-border bg-cream hover:border-maroon/40"
                }`}
              >
                ₦{preset.toLocaleString()}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Donation Amount (₦) *
            </span>
            <input
              type="number"
              min={100}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Your Name *
            </span>
            <input
              type="text"
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Full name"
              className="mt-1 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Email (for receipt) *
            </span>
            <input
              type="email"
              value={donorEmail}
              onChange={(e) => setDonorEmail(e.target.value)}
              placeholder="you@email.com"
              className="mt-1 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Encouragement Note (Optional)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="A brief note of support..."
              className="mt-1 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Donate anonymously
          </label>

          <button
            type="submit"
            className="w-full rounded-full bg-maroon text-cream py-3 text-sm font-medium hover:bg-maroon/90 transition"
          >
            {paymentMode === "bank_transfer"
              ? `Proceed to Transfer ₦${numericAmount.toLocaleString()}`
              : `Donate ₦${numericAmount.toLocaleString()} via Paystack`}
          </button>
        </form>
      </div>
    </div>
  );
}
