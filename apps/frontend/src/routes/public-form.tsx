import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { IntakeFormRecord } from "@/components/admin/FormsManager";

export default function PublicFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const [respondentName, setRespondentName] = useState("");
  const [respondentEmail, setRespondentEmail] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const {
    data: form,
    isLoading,
    isError,
  } = useQuery<IntakeFormRecord>({
    queryKey: ["public-form", slug],
    queryFn: async () => (await api.get(`/crm/forms/public/${slug}`)).data,
    enabled: Boolean(slug),
  });

  const submitMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post(`/crm/forms/public/${slug}/submit`, {
          respondentName: respondentName.trim() || undefined,
          respondentEmail: respondentEmail.trim() || undefined,
          answers,
        })
      ).data,
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Thank you! Your response has been submitted.");
    },
    onError: () => toast.error("Failed to submit form. Please try again."),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center text-muted-foreground text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-maroon" />
        Loading form...
      </div>
    );
  }

  if (isError || !form) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 text-center">
          <h1 className="font-display text-2xl text-maroon">Form Not Found</h1>
          <p className="text-sm text-muted-foreground mt-2">
            This form link may have expired or been moved.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-5 py-2.5 text-xs font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Anchored Love
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 text-center shadow-soft">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
          <h1 className="font-display text-2xl text-maroon">
            Response Received
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Thank you for completing <strong>{form.title}</strong>. Our team
            will review your submission thoughtfully.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-5 py-2.5 text-xs font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Anchored Love
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-card border border-border/70 rounded-3xl shadow-soft overflow-hidden">
          <div className="bg-maroon text-cream px-6 sm:px-8 py-7">
            <p className="text-[11px] uppercase tracking-[0.2em] text-cream/75">
              Anchored Love
            </p>
            <h1 className="font-display text-2xl sm:text-3xl mt-1">
              {form.title}
            </h1>
            {form.description && (
              <p className="text-sm text-cream/85 mt-2 leading-relaxed">
                {form.description}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4 pb-4 border-b border-border/60">
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={respondentName}
                  onChange={(e) => setRespondentName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-input bg-cream/60 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">
                  Your Email *
                </label>
                <input
                  type="email"
                  required
                  value={respondentEmail}
                  onChange={(e) => setRespondentEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-input bg-cream/60 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                />
              </div>
            </div>

            {form.fields.map((field) => (
              <div key={field.id}>
                <label className="text-xs font-medium text-foreground block mb-1.5">
                  {field.label} {field.required ? "*" : ""}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    rows={4}
                    required={field.required}
                    value={answers[field.id] || ""}
                    onChange={(e) =>
                      setAnswers({ ...answers, [field.id]: e.target.value })
                    }
                    placeholder={field.placeholder || "Your answer..."}
                    className="w-full rounded-xl border border-input bg-cream/60 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                  />
                ) : field.type === "select" ? (
                  <select
                    required={field.required}
                    value={answers[field.id] || ""}
                    onChange={(e) =>
                      setAnswers({ ...answers, [field.id]: e.target.value })
                    }
                    className="w-full rounded-xl border border-input bg-cream/60 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                  >
                    <option value="">Select an option...</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "rating" ? (
                  <div className="flex items-center gap-2">
                    {["1", "2", "3", "4", "5"].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() =>
                          setAnswers({ ...answers, [field.id]: num })
                        }
                        className={`w-10 h-10 rounded-xl border text-sm font-semibold transition ${
                          answers[field.id] === num
                            ? "bg-maroon text-cream border-maroon"
                            : "bg-cream/60 border-input text-foreground hover:border-maroon/50"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type={field.type === "email" ? "email" : "text"}
                    required={field.required}
                    value={answers[field.id] || ""}
                    onChange={(e) =>
                      setAnswers({ ...answers, [field.id]: e.target.value })
                    }
                    placeholder={field.placeholder || "Your answer..."}
                    className="w-full rounded-xl border border-input bg-cream/60 px-3.5 py-2.5 text-sm focus:border-maroon focus:outline-none"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-maroon hover:bg-maroon/90 text-cream py-3 text-sm font-medium transition disabled:opacity-60"
            >
              {submitMutation.isPending && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {submitMutation.isPending ? "Submitting..." : "Submit Form"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
