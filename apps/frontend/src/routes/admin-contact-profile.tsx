import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  FileText,
  Link2,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, clearAdminToken, getAdminToken } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import {
  EmailComposerModal,
  type EmailTarget,
} from "@/components/admin/EmailComposerModal";
import {
  RefundModal,
  type RefundTarget,
} from "@/components/admin/RefundModal";
import { ContactProfileSkeleton } from "@/components/admin/AdminSkeleton";
import type { PipelineStage } from "@/components/admin/PipelineBoard";

interface Inquiry {
  service?: string;
  message?: string;
  createdAt?: string;
}

interface Booking {
  service?: string;
  sessionType?: string;
  preferredDate?: string;
  preferredTime?: string;
  needs?: string;
  paystackReference?: string;
  paymentMethod?: "paystack" | "bank_transfer";
  paymentStatus?: "pending" | "approved" | "rejected" | "no_payment" | "refunded";
  refundAmount?: number;
  refundReason?: string;
  refundedAt?: string;
  sessionStatus?:
    | "scheduled"
    | "completed"
    | "no_show"
    | "rescheduled"
    | "canceled";
  meetingLink?: string;
  transferNote?: string;
  amountPaid?: number;
  createdAt?: string;
}

interface EmailLog {
  subject: string;
  message: string;
  resendId?: string;
  sentAt?: string;
}

interface ClinicalNote {
  content: string;
  author?: string;
  createdAt?: string;
}

interface ActivityEntry {
  type: string;
  subject: string;
  description?: string;
  author?: string;
  createdAt?: string;
}

interface ContactRecord {
  _id: string;
  name?: string;
  email: string;
  phone?: string;
  location?: string;
  status: "lead" | "client";
  pipelineStage?: PipelineStage;
  tags?: string[];
  isSubscriber: boolean;
  inquiries: Inquiry[];
  bookings: Booking[];
  emailLogs?: EmailLog[];
  clinicalNotes?: ClinicalNote[];
  activities?: ActivityEntry[];
  createdAt?: string;
  updatedAt?: string;
}

function buildWhatsappUrl(phone?: string): string | null {
  if (!phone) return null;
  const clean = phone.replace(/[^0-9]/g, "");
  if (!clean) return null;
  const intl = clean.startsWith("0") ? `234${clean.slice(1)}` : clean;
  return `https://wa.me/${intl}`;
}

export default function AdminContactProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const [authReady, setAuthReady] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");
  const [emailTarget, setEmailTarget] = useState<EmailTarget | null>(null);
  const [refundTarget, setRefundTarget] = useState<RefundTarget | null>(null);

  // Edit Contact Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    status: "lead" as "lead" | "client",
    pipelineStage: "new_inquiry" as PipelineStage,
    tagsText: "",
    isSubscriber: false,
  });

  // Activity form state
  const [actType, setActType] = useState<"call" | "whatsapp" | "meeting" | "note">("call");
  const [actSubject, setActSubject] = useState("");
  const [actDesc, setActDesc] = useState("");

  // Inline booking session editor
  const [editingRef, setEditingRef] = useState<string | null>(null);
  const [sessionForm, setSessionForm] = useState({
    sessionStatus: "scheduled" as NonNullable<Booking["sessionStatus"]>,
    preferredDate: "",
    preferredTime: "",
    meetingLink: "",
  });

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }
    adminApi
      .get("/auth/verify")
      .then(() => setAuthReady(true))
      .catch(() => {
        clearAdminToken();
        navigate("/admin/login", { replace: true });
      });
  }, [navigate]);

  const { data: contact, isLoading } = useQuery<ContactRecord>({
    queryKey: ["admin", "contact", id],
    queryFn: async () => (await adminApi.get(`/crm/contacts/${id}`)).data,
    enabled: authReady && Boolean(id),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };

  const updateContactMutation = useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      (await adminApi.patch(`/crm/contacts/${id}`, payload)).data,
    onSuccess: () => {
      invalidateAll();
      setShowEditModal(false);
      toast.success("Contact updated");
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || "Failed to update contact"),
  });

  const deleteContactMutation = useMutation({
    mutationFn: async () =>
      (await adminApi.delete(`/crm/contacts/${id}`)).data,
    onSuccess: () => {
      invalidateAll();
      toast.success("Contact deleted");
      navigate("/admin", { replace: true });
    },
    onError: () => toast.error("Failed to delete contact"),
  });

  const updatePaymentStatusMutation = useMutation({
    mutationFn: async ({
      reference,
      paymentStatus,
    }: {
      reference: string;
      paymentStatus: "approved" | "pending" | "rejected";
    }) =>
      (
        await adminApi.patch(`/crm/contacts/${id}/bookings/payment-status`, {
          reference,
          paymentStatus,
        })
      ).data,
    onSuccess: (_, vars) => {
      invalidateAll();
      toast.success(
        vars.paymentStatus === "approved"
          ? "Booking payment approved & confirmation sent!"
          : `Booking payment marked as ${vars.paymentStatus}`,
      );
    },
    onError: () => toast.error("Failed to update payment status"),
  });

  const updateSessionMutation = useMutation({
    mutationFn: async (payload: {
      reference: string;
      sessionStatus: Booking["sessionStatus"];
      preferredDate?: string;
      preferredTime?: string;
      meetingLink?: string;
    }) =>
      (await adminApi.patch(`/crm/contacts/${id}/bookings/session`, payload))
        .data,
    onSuccess: () => {
      invalidateAll();
      setEditingRef(null);
      toast.success("Session details updated");
    },
    onError: () => toast.error("Failed to update session"),
  });

  const addNoteMutation = useMutation({
    mutationFn: async (content: string) =>
      (await adminApi.post(`/crm/contacts/${id}/notes`, { content })).data,
    onSuccess: () => {
      setNewNoteText("");
      invalidateAll();
      toast.success("Clinical note saved");
    },
    onError: () => toast.error("Failed to save note"),
  });

  const addActivityMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post(`/crm/contacts/${id}/activities`, {
          type: actType,
          subject: actSubject.trim(),
          description: actDesc.trim(),
        })
      ).data,
    onSuccess: () => {
      setActSubject("");
      setActDesc("");
      invalidateAll();
      toast.success("Activity logged");
    },
    onError: () => toast.error("Failed to log activity"),
  });

  const deleteBookingMutation = useMutation({
    mutationFn: async (reference: string) =>
      (
        await adminApi.delete(
          `/crm/contacts/${id}/bookings/${encodeURIComponent(reference)}`,
        )
      ).data,
    onSuccess: () => {
      invalidateAll();
      toast.success("Booking deleted");
    },
    onError: () => toast.error("Failed to delete booking"),
  });

  const deleteSubitemMutation = useMutation({
    mutationFn: async ({
      segment,
      index,
    }: {
      segment: "notes" | "activities" | "inquiries" | "emails";
      index: number;
    }) => (await adminApi.delete(`/crm/contacts/${id}/${segment}/${index}`)).data,
    onSuccess: () => {
      invalidateAll();
      toast.success("Record deleted");
    },
    onError: () => toast.error("Failed to delete record"),
  });

  const openEditModal = () => {
    if (!contact) return;
    setEditForm({
      name: contact.name || "",
      email: contact.email,
      phone: contact.phone || "",
      location: contact.location || "",
      status: contact.status,
      pipelineStage:
        contact.pipelineStage ||
        (contact.status === "client" ? "active_client" : "new_inquiry"),
      tagsText: (contact.tags || []).join(", "),
      isSubscriber: Boolean(contact.isSubscriber),
    });
    setShowEditModal(true);
  };

  if (!authReady || isLoading) {
    return <ContactProfileSkeleton />;
  }

  if (!contact) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] p-6 sm:p-10">
        <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-slate-600 text-sm mb-4">Contact not found.</p>
          <button
            type="button"
            onClick={() => navigate("/admin")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-maroon text-white px-4 py-2 text-xs font-medium hover:bg-maroon/90 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const totalPaid = (contact.bookings || [])
    .filter((b) => !b.paymentStatus || b.paymentStatus === "approved")
    .reduce((sum, b) => sum + (b.amountPaid || 0), 0);

  const whatsappUrl = buildWhatsappUrl(contact.phone);
  const latestBooking = contact.bookings?.[contact.bookings.length - 1];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin")}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to CRM
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-medium transition"
            >
              <Edit2 className="h-3.5 w-3.5" />
              Edit
            </button>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-medium transition"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                setEmailTarget({
                  email: contact.email,
                  name: contact.name,
                  service: latestBooking?.service,
                  preferredDate: latestBooking?.preferredDate,
                  preferredTime: latestBooking?.preferredTime,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-3 py-1.5 text-xs font-medium transition"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Email
            </button>
            <button
              type="button"
              disabled={deleteContactMutation.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: "Delete Contact",
                  description: `Permanently delete ${contact.name || contact.email} and all their records? This cannot be undone.`,
                  confirmLabel: "Delete Contact",
                  tone: "danger",
                });
                if (!ok) return;
                deleteContactMutation.mutate();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 text-xs font-medium transition"
              title="Delete contact"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Contact Info */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 font-sans">
                    {contact.name || "Unnamed Contact"}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Added{" "}
                    {contact.createdAt
                      ? format(new Date(contact.createdAt), "MMM d, yyyy")
                      : "recently"}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                    contact.status === "client"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {contact.status}
                </span>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate font-mono">{contact.email}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{contact.phone || "—"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{contact.location || "—"}</span>
                </div>
              </div>

              {/* Pipeline Stage Selector */}
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 block">
                  Pipeline Stage
                </label>
                <select
                  value={
                    contact.pipelineStage ||
                    (contact.status === "client"
                      ? "active_client"
                      : "new_inquiry")
                  }
                  onChange={(e) =>
                    updateContactMutation.mutate({
                      pipelineStage: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value="new_inquiry">New Inquiry</option>
                  <option value="consultation_booked">
                    Consultation Booked
                  </option>
                  <option value="active_client">Active Client</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {/* Tags */}
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                    Tags
                  </span>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="text-[11px] text-maroon hover:underline"
                  >
                    Edit tags
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {contact.tags && contact.tags.length > 0 ? (
                    contact.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px]"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No tags</span>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Verified Paid
                  </div>
                  <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
                    ₦{totalPaid.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Bookings
                  </div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    {contact.bookings?.length || 0}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Newsletter:{" "}
                  <strong className="text-slate-700">
                    {contact.isSubscriber ? "Subscribed" : "No"}
                  </strong>
                </span>
                <button
                  type="button"
                  disabled={updateContactMutation.isPending}
                  onClick={() =>
                    updateContactMutation.mutate({
                      status: contact.status === "lead" ? "client" : "lead",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  {contact.status === "lead"
                    ? "Convert to Client"
                    : "Move to Lead"}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bookings & Session Lifecycle */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-semibold text-slate-900 font-sans flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-600" />
                  Bookings &amp; Sessions ({contact.bookings?.length || 0})
                </h2>
              </div>
              <div className="p-5">
                {!contact.bookings?.length ? (
                  <p className="text-xs text-slate-500">
                    No bookings linked to this contact yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...contact.bookings].reverse().map((b, idx) => {
                      const ref = b.paystackReference || "";
                      const isEditingThis = editingRef === ref && Boolean(ref);
                      return (
                        <div
                          key={ref || idx}
                          className="rounded-lg border border-slate-200 p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {b.service || "Counseling Session"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {b.sessionType || "Online"} · Scheduled:{" "}
                                {b.preferredDate
                                  ? `${b.preferredDate} ${b.preferredTime || ""}`
                                  : "Not specified"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold font-mono text-emerald-700">
                                ₦{(b.amountPaid || 0).toLocaleString()}
                              </p>
                              <div className="mt-1 flex items-center justify-end gap-1.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize bg-slate-100 text-slate-700">
                                  {b.sessionStatus || "scheduled"}
                                </span>
                                {b.paymentStatus === "pending" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                    <Clock className="w-3 h-3" /> Pending
                                  </span>
                                ) : b.paymentStatus === "refunded" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                    <RotateCcw className="w-3 h-3" /> Refunded
                                  </span>
                                ) : b.paymentStatus === "no_payment" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
                                    <Clock className="w-3 h-3" /> No payment
                                  </span>
                                ) : b.paymentStatus === "rejected" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                    <XCircle className="w-3 h-3" /> Rejected
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Approved
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {b.meetingLink && (
                            <div className="flex items-center gap-1.5 text-xs text-blue-700">
                              <Link2 className="w-3.5 h-3.5 shrink-0" />
                              <a
                                href={b.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                                className="hover:underline truncate"
                              >
                                {b.meetingLink}
                              </a>
                            </div>
                          )}

                          {b.needs && (
                            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-md p-2.5">
                              {b.needs}
                            </p>
                          )}

                          {isEditingThis && (
                            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2.5 text-xs">
                              <div className="grid sm:grid-cols-3 gap-2">
                                <div>
                                  <label className="text-[11px] font-medium text-slate-600 block mb-1">
                                    Session Status
                                  </label>
                                  <select
                                    value={sessionForm.sessionStatus}
                                    onChange={(e) =>
                                      setSessionForm({
                                        ...sessionForm,
                                        sessionStatus: e.target.value as any,
                                      })
                                    }
                                    className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                  >
                                    <option value="scheduled">Scheduled</option>
                                    <option value="completed">Completed</option>
                                    <option value="rescheduled">
                                      Rescheduled
                                    </option>
                                    <option value="no_show">No-Show</option>
                                    <option value="canceled">Canceled</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[11px] font-medium text-slate-600 block mb-1">
                                    Date
                                  </label>
                                  <input
                                    type="date"
                                    value={sessionForm.preferredDate}
                                    onChange={(e) =>
                                      setSessionForm({
                                        ...sessionForm,
                                        preferredDate: e.target.value,
                                      })
                                    }
                                    className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] font-medium text-slate-600 block mb-1">
                                    Time
                                  </label>
                                  <input
                                    type="text"
                                    value={sessionForm.preferredTime}
                                    onChange={(e) =>
                                      setSessionForm({
                                        ...sessionForm,
                                        preferredTime: e.target.value,
                                      })
                                    }
                                    placeholder="e.g. 2:00 PM WAT"
                                    className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                                  Meeting Link (Zoom / Google Meet)
                                </label>
                                <input
                                  type="url"
                                  value={sessionForm.meetingLink}
                                  onChange={(e) =>
                                    setSessionForm({
                                      ...sessionForm,
                                      meetingLink: e.target.value,
                                    })
                                  }
                                  placeholder="https://meet.google.com/..."
                                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingRef(null)}
                                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={updateSessionMutation.isPending}
                                  onClick={() =>
                                    updateSessionMutation.mutate({
                                      reference: ref,
                                      ...sessionForm,
                                    })
                                  }
                                  className="px-3 py-1 rounded bg-maroon text-white font-medium"
                                >
                                  Save Session
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] font-mono text-slate-400">
                              Ref: {ref || "—"}
                              {b.paymentMethod === "bank_transfer"
                                ? " · Bank Transfer"
                                : ""}
                              {b.transferNote ? ` · ${b.transferNote}` : ""}
                            </span>

                            <div className="flex items-center gap-1.5">
                              {ref && !isEditingThis && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRef(ref);
                                    setSessionForm({
                                      sessionStatus:
                                        b.sessionStatus || "scheduled",
                                      preferredDate: b.preferredDate || "",
                                      preferredTime: b.preferredTime || "",
                                      meetingLink: b.meetingLink || "",
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1 text-[11px] font-medium"
                                >
                                  Manage Session
                                </button>
                              )}
                              {ref &&
                                (!b.paymentStatus ||
                                  b.paymentStatus === "approved") && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRefundTarget({
                                        contactId: contact._id,
                                        clientName:
                                          contact.name || contact.email,
                                        service:
                                          b.service || "Counseling Session",
                                        reference: ref,
                                        amountPaid: b.amountPaid || 0,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 px-2.5 py-1 text-[11px] font-medium"
                                  >
                                    <RotateCcw className="w-3 h-3" /> Refund
                                  </button>
                                )}
                              {ref && (
                                <button
                                  type="button"
                                  disabled={deleteBookingMutation.isPending}
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: "Delete Booking",
                                      description: `Permanently delete booking "${b.service}"?`,
                                      confirmLabel: "Delete",
                                      tone: "danger",
                                    });
                                    if (!ok) return;
                                    deleteBookingMutation.mutate(ref);
                                  }}
                                  className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1 text-[11px]"
                                  title="Delete booking"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                              {b.paymentStatus === "pending" && ref && (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      updatePaymentStatusMutation.isPending
                                    }
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: "Approve Booking Payment",
                                        description: `Confirm ₦${(b.amountPaid || 0).toLocaleString()} payment for "${b.service}"?\nThis updates revenue and emails the client.`,
                                        confirmLabel: "Approve Payment",
                                        tone: "success",
                                      });
                                      if (!ok) return;
                                      updatePaymentStatusMutation.mutate({
                                        reference: ref,
                                        paymentStatus: "approved",
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-medium"
                                  >
                                    <Check className="w-3 h-3" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      updatePaymentStatusMutation.isPending
                                    }
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: "Reject Booking Payment",
                                        description: `Mark payment (${ref}) as rejected?`,
                                        confirmLabel: "Reject",
                                        tone: "danger",
                                      });
                                      if (!ok) return;
                                      updatePaymentStatusMutation.mutate({
                                        reference: ref,
                                        paymentStatus: "rejected",
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 text-[11px] font-medium"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Confidential Clinical Notes */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-semibold text-slate-900 font-sans flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-600" />
                  Confidential Clinical Notes (
                  {contact.clinicalNotes?.length || 0})
                </h2>
              </div>
              <div className="p-5 space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newNoteText.trim()) return;
                    addNoteMutation.mutate(newNoteText.trim());
                  }}
                  className="space-y-2.5"
                >
                  <textarea
                    rows={3}
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Add a private session summary, care plan note, or follow-up reminder..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-maroon focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addNoteMutation.isPending || !newNoteText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-3.5 py-2 text-xs font-medium transition disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addNoteMutation.isPending
                      ? "Saving..."
                      : "Add Clinical Note"}
                  </button>
                </form>

                {!contact.clinicalNotes?.length ? (
                  <p className="text-xs text-slate-500">
                    No clinical notes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...contact.clinicalNotes].reverse().map((note, rIdx) => {
                      const origIdx =
                        (contact.clinicalNotes?.length || 0) - 1 - rIdx;
                      return (
                        <div
                          key={rIdx}
                          className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="font-semibold text-maroon">
                              {note.author || "Counselor"}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono">
                                {note.createdAt
                                  ? format(
                                      new Date(note.createdAt),
                                      "MMM d, yyyy h:mm a",
                                    )
                                  : ""}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: "Delete Clinical Note",
                                    description:
                                      "Permanently remove this clinical note?",
                                    confirmLabel: "Delete",
                                    tone: "danger",
                                  });
                                  if (!ok) return;
                                  deleteSubitemMutation.mutate({
                                    segment: "notes",
                                    index: origIdx,
                                  });
                                }}
                                className="text-rose-600 hover:text-rose-800"
                                title="Delete note"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-slate-800 mt-1.5 whitespace-pre-wrap">
                            {note.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-semibold text-slate-900 font-sans">
                  Activity Timeline ({contact.activities?.length || 0})
                </h2>
              </div>
              <div className="p-5 space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!actSubject.trim()) return;
                    addActivityMutation.mutate();
                  }}
                  className="grid sm:grid-cols-12 gap-2"
                >
                  <select
                    value={actType}
                    onChange={(e) => setActType(e.target.value as any)}
                    className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="call">Phone Call</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="meeting">Meeting</option>
                    <option value="note">Note</option>
                  </select>
                  <input
                    type="text"
                    value={actSubject}
                    onChange={(e) => setActSubject(e.target.value)}
                    placeholder="Subject (e.g. Checked in via WhatsApp)"
                    className="sm:col-span-6 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={addActivityMutation.isPending || !actSubject.trim()}
                    className="sm:col-span-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-xs font-medium disabled:opacity-50"
                  >
                    Log Activity
                  </button>
                  <input
                    type="text"
                    value={actDesc}
                    onChange={(e) => setActDesc(e.target.value)}
                    placeholder="Optional details..."
                    className="sm:col-span-12 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </form>

                {!contact.activities?.length ? (
                  <p className="text-xs text-slate-500">
                    No activity logged yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {[...contact.activities].reverse().map((act, rIdx) => {
                      const origIdx =
                        (contact.activities?.length || 0) - 1 - rIdx;
                      return (
                        <div
                          key={rIdx}
                          className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 capitalize">
                              [{act.type.replace("_", " ")}] {act.subject}
                            </div>
                            {act.description && (
                              <p className="text-xs text-slate-600 mt-0.5">
                                {act.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-slate-400">
                              {act.createdAt
                                ? format(
                                    new Date(act.createdAt),
                                    "MMM d, h:mm a",
                                  )
                                : ""}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: "Delete Activity",
                                  description:
                                    "Permanently remove this activity entry?",
                                  confirmLabel: "Delete",
                                  tone: "danger",
                                });
                                if (!ok) return;
                                deleteSubitemMutation.mutate({
                                  segment: "activities",
                                  index: origIdx,
                                });
                              }}
                              className="text-rose-600 hover:text-rose-800"
                              title="Delete activity"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Inquiries */}
            {contact.inquiries?.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                  <h2 className="text-sm font-semibold text-slate-900 font-sans">
                    Inquiries ({contact.inquiries.length})
                  </h2>
                </div>
                <div className="p-5 space-y-3">
                  {[...contact.inquiries].reverse().map((inq, rIdx) => {
                    const origIdx = (contact.inquiries?.length || 0) - 1 - rIdx;
                    return (
                      <div
                        key={rIdx}
                        className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5"
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-slate-900">
                            {inq.service || "General Inquiry"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-slate-400">
                              {inq.createdAt
                                ? format(new Date(inq.createdAt), "MMM d, yyyy")
                                : ""}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: "Delete Inquiry",
                                  description:
                                    "Permanently remove this inquiry record?",
                                  confirmLabel: "Delete",
                                  tone: "danger",
                                });
                                if (!ok) return;
                                deleteSubitemMutation.mutate({
                                  segment: "inquiries",
                                  index: origIdx,
                                });
                              }}
                              className="text-rose-600 hover:text-rose-800"
                              title="Delete inquiry"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 whitespace-pre-wrap">
                          {inq.message || "No message provided."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sent Emails */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-semibold text-slate-900 font-sans">
                  Sent Emails ({contact.emailLogs?.length || 0})
                </h2>
              </div>
              <div className="p-5">
                {!contact.emailLogs?.length ? (
                  <p className="text-xs text-slate-500">
                    No direct emails sent from the dashboard yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...contact.emailLogs].reverse().map((log, rIdx) => {
                      const origIdx =
                        (contact.emailLogs?.length || 0) - 1 - rIdx;
                      return (
                        <div
                          key={log.resendId || rIdx}
                          className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs text-slate-900">
                              {log.subject}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono text-slate-400">
                                {log.sentAt
                                  ? format(
                                      new Date(log.sentAt),
                                      "MMM d, yyyy h:mm a",
                                    )
                                  : ""}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: "Delete Email Log",
                                    description:
                                      "Permanently remove this sent email log?",
                                    confirmLabel: "Delete",
                                    tone: "danger",
                                  });
                                  if (!ok) return;
                                  deleteSubitemMutation.mutate({
                                    segment: "emails",
                                    index: origIdx,
                                  });
                                }}
                                className="text-rose-600 hover:text-rose-800"
                                title="Delete email log"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 mt-1.5 whitespace-pre-wrap">
                            {log.message}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Edit Contact Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 font-sans">
                Edit Contact
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateContactMutation.mutate({
                  name: editForm.name,
                  email: editForm.email,
                  phone: editForm.phone,
                  location: editForm.location,
                  status: editForm.status,
                  pipelineStage: editForm.pipelineStage,
                  isSubscriber: editForm.isSubscriber,
                  tags: editForm.tagsText
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                });
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, phone: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) =>
                      setEditForm({ ...editForm, location: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={editForm.tagsText}
                  onChange={(e) =>
                    setEditForm({ ...editForm, tagsText: e.target.value })
                  }
                  placeholder="premarital, couples, vip"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.isSubscriber}
                  onChange={(e) =>
                    setEditForm({ ...editForm, isSubscriber: e.target.checked })
                  }
                />
                Subscribed to newsletter
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateContactMutation.isPending}
                  className="rounded-lg bg-maroon hover:bg-maroon/90 text-white px-4 py-2 font-medium disabled:opacity-60"
                >
                  {updateContactMutation.isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EmailComposerModal
        target={emailTarget}
        onClose={() => setEmailTarget(null)}
        onSent={invalidateAll}
      />

      <RefundModal
        target={refundTarget}
        onClose={() => setRefundTarget(null)}
        onRefunded={invalidateAll}
      />
    </div>
  );
}
