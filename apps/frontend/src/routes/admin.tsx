import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, clearAdminToken, getAdminToken } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import {
  AdminShell,
  type AdminSection,
} from "@/components/admin/AdminShell";
import {
  DashboardSkeleton,
  TableSkeleton,
} from "@/components/admin/AdminSkeleton";
import { ActivityFeed } from "@/components/admin/ActivityFeed";
import { AddContactModal } from "@/components/admin/AddContactModal";
import {
  ApprovalsQueue,
  type ApprovalItem,
} from "@/components/admin/ApprovalsQueue";
import { CampaignsManager } from "@/components/admin/CampaignsManager";
import { CsvImportModal } from "@/components/admin/CsvImportModal";
import {
  EmailComposerModal,
  type EmailTarget,
} from "@/components/admin/EmailComposerModal";
import {
  RefundModal,
  type RefundTarget,
} from "@/components/admin/RefundModal";
import {
  exportCsv,
  FinanceLedger,
  type LedgerEntry,
} from "@/components/admin/FinanceLedger";
import { FormsManager } from "@/components/admin/FormsManager";
import {
  PipelineBoard,
  type PipelineStage,
} from "@/components/admin/PipelineBoard";
import {
  ProjectsManager,
  type ProjectRecord,
} from "@/components/admin/ProjectsManager";
import {
  SessionsView,
  type ScheduledSession,
  type SessionStatus,
} from "@/components/admin/SessionsView";
import { SettingsManager } from "@/components/admin/SettingsManager";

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
  sessionStatus?: SessionStatus;
  meetingLink?: string;
  transferNote?: string;
  amountPaid?: number;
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
  createdAt?: string;
  updatedAt?: string;
}

interface AdminUserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
}

const COLORS = [
  "#691e2b",
  "#c25345",
  "#4a151f",
  "#8f293b",
  "#e67365",
  "#a3473a",
];

function buildWhatsappUrl(phone?: string): string | null {
  if (!phone) return null;
  const clean = phone.replace(/[^0-9]/g, "");
  if (!clean) return null;
  const intl = clean.startsWith("0") ? `234${clean.slice(1)}` : clean;
  return `https://wa.me/${intl}`;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const [authStatus, setAuthStatus] = useState<"checking" | "authenticated">(
    "checking",
  );
  const [adminUser, setAdminUser] = useState<AdminUserProfile | null>(null);

  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");
  const [search, setSearch] = useState("");
  const [txFilter, setTxFilter] = useState<
    "all" | "approved" | "pending" | "no_payment" | "refunded" | "rejected"
  >("all");
  const [emailTarget, setEmailTarget] = useState<EmailTarget | null>(null);
  const [refundTarget, setRefundTarget] = useState<RefundTarget | null>(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    adminApi
      .get("/auth/verify")
      .then((res) => {
        setAdminUser(res.data?.user ?? null);
        setAuthStatus("authenticated");
      })
      .catch(() => {
        clearAdminToken();
        setAdminUser(null);
        navigate("/admin/login", { replace: true });
      });
  }, [navigate]);

  useEffect(() => {
    const interceptorId = adminApi.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error?.response?.status === 401) {
          clearAdminToken();
          queryClient.clear();
          toast.error("Admin session expired. Please sign in again.");
          navigate("/admin/login", { replace: true });
        }
        return Promise.reject(error);
      },
    );
    return () => adminApi.interceptors.response.eject(interceptorId);
  }, [queryClient, navigate]);

  const handleLogout = () => {
    clearAdminToken();
    queryClient.clear();
    setAdminUser(null);
    toast.info("Signed out");
    navigate("/admin/login", { replace: true });
  };

  const isAuthed = authStatus === "authenticated";

  const {
    data: clients = [],
    isLoading: clientsLoading,
    isFetching: clientsFetching,
  } = useQuery<ContactRecord[]>({
    queryKey: ["admin", "clients"],
    queryFn: async () => (await adminApi.get("/crm/clients")).data,
    enabled: isAuthed,
  });

  const { data: leads = [], isLoading: leadsLoading } = useQuery<
    ContactRecord[]
  >({
    queryKey: ["admin", "leads"],
    queryFn: async () => (await adminApi.get("/crm/leads")).data,
    enabled: isAuthed,
  });

  const { data: subscribers = [], isLoading: subscribersLoading } = useQuery<
    ContactRecord[]
  >({
    queryKey: ["admin", "subscribers"],
    queryFn: async () => (await adminApi.get("/crm/subscribers")).data,
    enabled: isAuthed,
  });

  const { data: projects = [] } = useQuery<ProjectRecord[]>({
    queryKey: ["admin", "projects"],
    queryFn: async () => (await adminApi.get("/projects")).data,
    enabled: isAuthed,
  });

  const { data: adminSettings } = useQuery<{
    paymentMode: "bank_transfer" | "paystack";
  }>({
    queryKey: ["admin", "settings"],
    queryFn: async () => (await adminApi.get("/settings/admin")).data,
    enabled: isAuthed,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "lead" | "client";
    }) => (await adminApi.patch(`/crm/contacts/${id}/status`, { status })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Contact status updated");
    },
    onError: () => toast.error("Failed to update contact status"),
  });

  const updatePaymentStatusMutation = useMutation({
    mutationFn: async ({
      contactId,
      reference,
      paymentStatus,
    }: {
      contactId: string;
      reference: string;
      paymentStatus: "approved" | "pending" | "rejected";
    }) =>
      (
        await adminApi.patch(
          `/crm/contacts/${contactId}/bookings/payment-status`,
          { reference, paymentStatus },
        )
      ).data,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "clients"] });
      const prevClients = queryClient.getQueryData<ContactRecord[]>([
        "admin",
        "clients",
      ]);
      if (prevClients) {
        queryClient.setQueryData<ContactRecord[]>(
          ["admin", "clients"],
          prevClients.map((c) =>
            c._id !== vars.contactId
              ? c
              : {
                  ...c,
                  bookings: (c.bookings || []).map((b) =>
                    b.paystackReference === vars.reference
                      ? { ...b, paymentStatus: vars.paymentStatus }
                      : b,
                  ),
                },
          ),
        );
      }
      return { prevClients };
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(
        vars.paymentStatus === "approved"
          ? "Booking payment approved!"
          : `Booking payment marked as ${vars.paymentStatus}`,
      );
    },
    onError: (_, __, context) => {
      if (context?.prevClients) {
        queryClient.setQueryData(["admin", "clients"], context.prevClients);
      }
      toast.error("Failed to update payment status");
    },
  });

  const updateDonationStatusMutation = useMutation({
    mutationFn: async ({
      projectId,
      donationId,
      paymentStatus,
    }: {
      projectId: string;
      donationId: string;
      paymentStatus: "approved" | "pending" | "rejected";
    }) =>
      (
        await adminApi.patch(
          `/projects/${projectId}/donations/${donationId}/status`,
          { paymentStatus },
        )
      ).data,
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(
        vars.paymentStatus === "approved"
          ? "Cause donation approved!"
          : `Cause donation marked as ${vars.paymentStatus}`,
      );
    },
    onError: () => toast.error("Failed to update donation status"),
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

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    toast.success("Dashboard refreshed");
  };

  // Unified Approvals Queue
  const approvalItems: ApprovalItem[] = useMemo(() => {
    const items: ApprovalItem[] = [];

    for (const c of clients) {
      for (const b of c.bookings || []) {
        if (b.paymentStatus === "pending" && b.paystackReference) {
          items.push({
            id: `booking-${c._id}-${b.paystackReference}`,
            kind: "booking",
            title: `Confirm ${b.service || "Session"} for ${c.name || c.email}`,
            subtitle: `${c.email} · ${b.sessionType || "Online"}${b.preferredDate ? ` · Preferred: ${b.preferredDate}` : ""}`,
            amount: b.amountPaid || 0,
            reference: b.paystackReference,
            transferNote: b.transferNote,
            createdAt: b.createdAt,
            contactId: c._id,
          });
        }
      }
    }

    for (const p of projects) {
      for (const d of p.donations || []) {
        if (d.paymentStatus === "pending") {
          items.push({
            id: `donation-${p._id}-${d._id}`,
            kind: "donation",
            title: `Verify Cause Donation from ${d.donorName}`,
            subtitle: `Project: ${p.name}${d.donorEmail ? ` · ${d.donorEmail}` : ""}`,
            amount: d.amount || 0,
            reference: d.paystackReference || d._id.slice(-8),
            transferNote: d.note,
            createdAt: d.createdAt,
            projectId: p._id,
            donationId: d._id,
          });
        }
      }
    }

    return items.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );
  }, [clients, projects]);

  const handleApproveItem = async (item: ApprovalItem) => {
    const ok = await confirm({
      title:
        item.kind === "booking"
          ? "Approve Booking Payment"
          : "Approve Cause Donation",
      description: `Confirm payment of ₦${item.amount.toLocaleString()} for "${item.title}"?\nRef: ${item.reference}\n\nThis updates Collected Revenue${item.kind === "booking" ? " and sends a confirmation email to the client." : "."}`,
      confirmLabel: "Approve Payment",
      tone: "success",
    });
    if (!ok) return;

    if (item.kind === "booking" && item.contactId) {
      updatePaymentStatusMutation.mutate({
        contactId: item.contactId,
        reference: item.reference,
        paymentStatus: "approved",
      });
    } else if (item.kind === "donation" && item.projectId && item.donationId) {
      updateDonationStatusMutation.mutate({
        projectId: item.projectId,
        donationId: item.donationId,
        paymentStatus: "approved",
      });
    }
  };

  const handleRejectItem = async (item: ApprovalItem) => {
    const ok = await confirm({
      title:
        item.kind === "booking"
          ? "Reject Booking Payment"
          : "Reject Cause Donation",
      description: `Mark ₦${item.amount.toLocaleString()} (${item.reference}) as rejected?`,
      confirmLabel: "Reject",
      tone: "danger",
    });
    if (!ok) return;

    if (item.kind === "booking" && item.contactId) {
      updatePaymentStatusMutation.mutate({
        contactId: item.contactId,
        reference: item.reference,
        paymentStatus: "rejected",
      });
    } else if (item.kind === "donation" && item.projectId && item.donationId) {
      updateDonationStatusMutation.mutate({
        projectId: item.projectId,
        donationId: item.donationId,
        paymentStatus: "rejected",
      });
    }
  };

  const handleInspectItem = (item: ApprovalItem) => {
    if (item.kind === "booking" && item.contactId) {
      navigate(`/admin/contacts/${item.contactId}`);
    } else if (item.kind === "donation") {
      setActiveSection("projects");
    }
  };

  // Recent Bookings flattened for Dashboard Table (includes clients + leads with no_payment intents)
  const recentBookings = useMemo(() => {
    const rows: {
      id: string;
      contactId: string;
      name: string;
      email: string;
      phone?: string;
      service: string;
      sessionType?: string;
      preferredDate?: string;
      preferredTime?: string;
      amount: number;
      status: "approved" | "pending" | "rejected" | "no_payment" | "refunded";
      reference?: string;
      createdAt?: string;
    }[] = [];

    const seenContacts = new Set<string>();
    for (const c of [...clients, ...leads]) {
      if (seenContacts.has(c._id)) continue;
      seenContacts.add(c._id);
      for (const b of c.bookings || []) {
        rows.push({
          id: `${c._id}-${b.paystackReference || b.createdAt || Math.random()}`,
          contactId: c._id,
          name: c.name || "Unnamed",
          email: c.email,
          phone: c.phone,
          service: b.service || "Counseling Session",
          sessionType: b.sessionType,
          preferredDate: b.preferredDate,
          preferredTime: b.preferredTime,
          amount: b.amountPaid || 0,
          status: b.paymentStatus || "approved",
          reference: b.paystackReference,
          createdAt: b.createdAt || c.createdAt,
        });
      }
    }

    return rows.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );
  }, [clients, leads]);

  // Scheduled Sessions
  const scheduledSessions: ScheduledSession[] = useMemo(() => {
    const list: ScheduledSession[] = [];
    for (const c of clients) {
      for (const b of c.bookings || []) {
        if (b.preferredDate && b.paymentStatus !== "no_payment") {
          list.push({
            contactId: c._id,
            clientName: c.name || c.email,
            clientEmail: c.email,
            service: b.service || "Counseling Session",
            sessionType: b.sessionType || "Online (Zoom/Google Meet)",
            preferredDate: b.preferredDate,
            preferredTime: b.preferredTime,
            paymentStatus: b.paymentStatus || "approved",
            sessionStatus: b.sessionStatus || "scheduled",
            meetingLink: b.meetingLink,
            needs: b.needs,
            reference: b.paystackReference,
          });
        }
      }
    }
    return list.sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));
  }, [clients]);

  // Unified Payment Transactions (inflows + no_payment intents) & Full Financial Ledger
  const { ledgerEntries, paymentTransactions, txCounts } = useMemo(() => {
    const rows: LedgerEntry[] = [];
    const txList: {
      id: string;
      createdAt?: string;
      party: string;
      email: string;
      purpose: string;
      amount: number;
      status: "approved" | "pending" | "rejected" | "no_payment" | "refunded";
      reference: string;
      contactId?: string;
    }[] = [];

    const seenTxContacts = new Set<string>();
    for (const c of [...clients, ...leads]) {
      if (seenTxContacts.has(c._id)) continue;
      seenTxContacts.add(c._id);
      for (const b of c.bookings || []) {
        const status = b.paymentStatus || "approved";
        if (status !== "no_payment") {
          rows.push({
            id: `b-${c._id}-${b.paystackReference || Math.random()}`,
            date: b.createdAt
              ? format(new Date(b.createdAt), "MMM d, yyyy")
              : "—",
            type: "booking",
            direction: "inflow",
            party: c.name || c.email,
            description: b.service || "Counseling Session",
            method: b.paymentMethod || "paystack",
            reference: b.paystackReference || "—",
            status,
            amount: b.amountPaid || 0,
          });
        }

        txList.push({
          id: `tx-b-${c._id}-${b.paystackReference || Math.random()}`,
          createdAt: b.createdAt,
          party: c.name || "Unnamed",
          email: c.email,
          purpose: b.service || "Counseling Session",
          amount: b.amountPaid || 0,
          status,
          reference: b.paystackReference || "—",
          contactId: c._id,
        });
      }
    }

    for (const p of projects) {
      for (const d of p.donations || []) {
        const status = d.paymentStatus || "approved";
        rows.push({
          id: `d-${p._id}-${d._id}`,
          date: d.createdAt
            ? format(new Date(d.createdAt), "MMM d, yyyy")
            : "—",
          type: "donation",
          direction: "inflow",
          party: d.donorName,
          description: `Cause: ${p.name}`,
          method: d.paymentMethod || "bank_transfer",
          reference: d.paystackReference || "—",
          status,
          amount: d.amount || 0,
        });

        txList.push({
          id: `tx-d-${p._id}-${d._id}`,
          createdAt: d.createdAt,
          party: d.donorName,
          email: d.donorEmail || "Cause Donor",
          purpose: `Cause: ${p.name}`,
          amount: d.amount || 0,
          status,
          reference: d.paystackReference || d._id.slice(-8),
        });
      }

      for (const exp of p.expenses || []) {
        rows.push({
          id: `e-${p._id}-${exp._id}`,
          date: exp.date || "—",
          type: "expense",
          direction: "outflow",
          party: exp.category,
          description: `${exp.title} (${p.name})`,
          method: "expense",
          reference: exp.notes || "—",
          status: "approved",
          amount: exp.amount || 0,
        });
      }
    }

    txList.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );

    const counts = {
      approved: txList.filter((t) => t.status === "approved").length,
      pending: txList.filter((t) => t.status === "pending").length,
      no_payment: txList.filter((t) => t.status === "no_payment").length,
      refunded: txList.filter((t) => t.status === "refunded").length,
      rejected: txList.filter((t) => t.status === "rejected").length,
    };

    return { ledgerEntries: rows, paymentTransactions: txList, txCounts: counts };
  }, [clients, leads, projects]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === "all") return paymentTransactions;
    return paymentTransactions.filter((t) => t.status === txFilter);
  }, [paymentTransactions, txFilter]);

  // Analytics & KPIs
  const {
    counselingRevenue,
    causeRevenue,
    collectedRevenue,
    pendingAmount,
    pieData,
    barData,
  } = useMemo(() => {
    const allBookings: Booking[] = clients.flatMap((c) => c.bookings || []);
    const approvedBookings = allBookings.filter(
      (b) => !b.paymentStatus || b.paymentStatus === "approved",
    );
    const cRev = approvedBookings.reduce((s, b) => s + (b.amountPaid || 0), 0);

    const dRev = projects.reduce((sum, p) => {
      const approvedDonations = (p.donations || []).filter(
        (d) => !d.paymentStatus || d.paymentStatus === "approved",
      );
      return sum + approvedDonations.reduce((s, d) => s + (d.amount || 0), 0);
    }, 0);

    const pAmt = approvalItems.reduce((s, i) => s + i.amount, 0);

    const byService: Record<string, number> = {};
    const byDay: Record<
      string,
      { label: string; revenue: number; sortKey: number }
    > = {};

    for (const b of approvedBookings) {
      const svc = b.service || "Unknown";
      byService[svc] = (byService[svc] || 0) + 1;

      if (b.createdAt) {
        const d = new Date(b.createdAt);
        if (!Number.isNaN(d.getTime())) {
          const dayKey = format(d, "yyyy-MM-dd");
          if (!byDay[dayKey]) {
            byDay[dayKey] = {
              label: format(d, "MMM dd"),
              revenue: 0,
              sortKey: d.getTime(),
            };
          }
          byDay[dayKey].revenue += b.amountPaid || 0;
        }
      }
    }

    return {
      counselingRevenue: cRev,
      causeRevenue: dRev,
      collectedRevenue: cRev + dRev,
      pendingAmount: pAmt,
      pieData: Object.entries(byService).map(([name, value]) => ({
        name,
        value,
      })),
      barData: Object.values(byDay)
        .sort((a, b) => a.sortKey - b.sortKey)
        .map(({ label, revenue }) => ({ date: label, revenue })),
    };
  }, [clients, projects, approvalItems]);

  // Combined unique contacts & tags for Pipeline, Activity Log, and Campaigns
  const { allContacts, availableTags } = useMemo(() => {
    const map = new Map<string, ContactRecord>();
    for (const c of [...clients, ...leads, ...subscribers]) {
      map.set(c._id, c);
    }
    const list = Array.from(map.values());
    const tagSet = new Set<string>();
    for (const c of list) {
      for (const t of c.tags || []) tagSet.add(t);
    }
    return { allContacts: list, availableTags: Array.from(tagSet).sort() };
  }, [clients, leads, subscribers]);

  // Filtered Lists
  const query = search.trim().toLowerCase();
  const filteredClients = useMemo(
    () =>
      clients.filter((c) => {
        if (!query) return true;
        const bText = (c.bookings || [])
          .map((b) => `${b.service || ""} ${b.paystackReference || ""}`)
          .join(" ");
        return `${c.name || ""} ${c.email} ${c.phone || ""} ${c.location || ""} ${bText}`
          .toLowerCase()
          .includes(query);
      }),
    [clients, query],
  );

  const filteredLeads = useMemo(
    () =>
      leads.filter((l) => {
        if (!query) return true;
        const iText = (l.inquiries || [])
          .map((i) => `${i.service || ""} ${i.message || ""}`)
          .join(" ");
        return `${l.name || ""} ${l.email} ${l.phone || ""} ${iText}`
          .toLowerCase()
          .includes(query);
      }),
    [leads, query],
  );

  const filteredSubscribers = useMemo(
    () =>
      subscribers.filter((s) =>
        !query
          ? true
          : `${s.name || ""} ${s.email} ${s.status}`
              .toLowerCase()
              .includes(query),
      ),
    [subscribers, query],
  );

  const exportClientsCsv = () => {
    exportCsv(
      `anchored-love-clients-${format(new Date(), "yyyy-MM-dd")}.csv`,
      [
        "Name",
        "Email",
        "Phone",
        "Location",
        "Bookings",
        "Latest Service",
        "Payment Status",
      ],
      clients.map((c) => {
        const latest = c.bookings?.[c.bookings.length - 1];
        return [
          c.name || "",
          c.email,
          c.phone || "",
          c.location || "",
          c.bookings?.length || 0,
          latest?.service || "",
          latest?.paymentStatus || "approved",
        ];
      }),
    );
  };

  const exportSubscribersCsv = () => {
    exportCsv(
      `anchored-love-subscribers-${format(new Date(), "yyyy-MM-dd")}.csv`,
      ["Email", "Name", "Status", "Joined"],
      subscribers.map((s) => [
        s.email,
        s.name || "",
        s.status,
        s.createdAt ? format(new Date(s.createdAt), "yyyy-MM-dd") : "",
      ]),
    );
  };

  const renderStatusBadge = (
    status: "approved" | "pending" | "rejected" | "no_payment" | "refunded",
  ) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Approved
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" /> Pending
          </span>
        );
      case "no_payment":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Clock className="w-3 h-3 text-slate-500" /> No payment
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <RotateCcw className="w-3 h-3 text-purple-600" /> Refunded
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Rejected
          </span>
        );
    }
  };

  if (authStatus === "checking" || (clientsLoading && clients.length === 0)) {
    return <DashboardSkeleton />;
  }

  return (
    <AdminShell
      activeSection={activeSection}
      onSelectSection={(section) => {
        setActiveSection(section);
        setSearch("");
      }}
      counts={{
        approvals: approvalItems.length,
        clients: clients.length,
        leads: leads.length,
        sessions: scheduledSessions.length,
        subscribers: subscribers.length,
        projects: projects.length,
      }}
      adminEmail={adminUser?.email}
      paymentMode={adminSettings?.paymentMode || "bank_transfer"}
      onLogout={handleLogout}
    >
      {/* TAB: DASHBOARD (Eyelight-style Overview) */}
      {activeSection === "dashboard" && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Dashboard
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time revenue, client bookings, pending transfers, and
                payment transactions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddContact(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-3 py-1.5 text-xs font-medium shadow-xs transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Contact
              </button>
              <button
                type="button"
                onClick={refreshAll}
                disabled={clientsFetching}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-medium shadow-xs transition"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${clientsFetching ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* 4 Core Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Collected Revenue */}
            <div className="rounded-xl border border-emerald-200/80 bg-white shadow-xs p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">
                <span>Collected Revenue</span>
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200/60">
                  NGN
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                ₦{collectedRevenue.toLocaleString()}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 flex flex-wrap gap-1.5">
                <span>Counseling: ₦{counselingRevenue.toLocaleString()}</span>
                <span>·</span>
                <span>Causes: ₦{causeRevenue.toLocaleString()}</span>
              </div>
            </div>

            {/* Pending Approvals */}
            <button
              type="button"
              onClick={() => setActiveSection("approvals")}
              className="text-left rounded-xl border border-amber-200/80 bg-white hover:border-amber-300 shadow-xs p-4 transition"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-amber-800 uppercase tracking-wider mb-2">
                <span>Pending Transfers</span>
                <TrendingUp className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                ₦{pendingAmount.toLocaleString()}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {approvalItems.length} item
                {approvalItems.length === 1 ? "" : "s"} awaiting approval
              </div>
            </button>

            {/* Clients & Sessions */}
            <button
              type="button"
              onClick={() => setActiveSection("clients")}
              className="text-left rounded-xl border border-blue-200/80 bg-white hover:border-blue-300 shadow-xs p-4 transition"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-blue-800 uppercase tracking-wider mb-2">
                <span>Clients &amp; Sessions</span>
                <CalendarCheck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                {clients.length}{" "}
                <span className="text-sm font-semibold text-slate-500 font-sans">
                  Clients
                </span>
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {scheduledSessions.length} scheduled session(s)
              </div>
            </button>

            {/* Leads & Subscribers */}
            <button
              type="button"
              onClick={() => setActiveSection("leads")}
              className="text-left rounded-xl border border-purple-200/80 bg-white hover:border-purple-300 shadow-xs p-4 transition"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-purple-800 uppercase tracking-wider mb-2">
                <span>Leads &amp; Audience</span>
                <Users className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                {leads.length}{" "}
                <span className="text-sm font-semibold text-slate-500 font-sans">
                  Leads
                </span>
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {subscribers.length} newsletter subscriber(s)
              </div>
            </button>
          </div>

          {/* Recent Bookings Table (Eyelight-style Summary Table) */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900 font-sans">
                  Recent Counseling Bookings
                </h2>
                <span className="text-xs text-slate-500 font-mono">
                  ({recentBookings.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection("clients")}
                className="text-xs font-medium text-maroon hover:underline"
              >
                View all clients →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[640px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <tr>
                    <th className="py-2.5 px-3">Client</th>
                    <th className="py-2.5 px-3">Contact</th>
                    <th className="py-2.5 px-3">Service &amp; Schedule</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentBookings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-slate-400"
                      >
                        No bookings recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentBookings.slice(0, 8).map((row) => {
                      const waLink = buildWhatsappUrl(row.phone);
                      return (
                        <tr
                          key={row.id}
                          onClick={() =>
                            navigate(`/admin/contacts/${row.contactId}`)
                          }
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-medium text-slate-900">
                            {row.name}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            <div>{row.email}</div>
                            {row.phone && (
                              <div className="text-slate-400">{row.phone}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-800">
                              {row.service}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {row.preferredDate
                                ? `${row.preferredDate}${row.preferredTime ? ` · ${row.preferredTime}` : ""}`
                                : row.createdAt
                                  ? format(
                                      new Date(row.createdAt),
                                      "MMM d, h:mm a",
                                    )
                                  : "—"}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            {renderStatusBadge(row.status)}
                          </td>
                          <td
                            className="py-2.5 px-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              {row.status === "pending" && row.reference && (
                                <button
                                  type="button"
                                  disabled={
                                    updatePaymentStatusMutation.isPending
                                  }
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: "Approve Booking Payment",
                                      description: `Confirm ₦${row.amount.toLocaleString()} payment from ${row.name} for "${row.service}"?\nThis updates Collected Revenue and sends a confirmation email.`,
                                      confirmLabel: "Approve Payment",
                                      tone: "success",
                                    });
                                    if (!ok) return;
                                    updatePaymentStatusMutation.mutate({
                                      contactId: row.contactId,
                                      reference: row.reference!,
                                      paymentStatus: "approved",
                                    });
                                  }}
                                  className="inline-flex items-center h-6 px-2 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-medium transition"
                                >
                                  <Check className="w-3 h-3 mr-1" /> Approve
                                </button>
                              )}
                              {row.status === "approved" && row.reference && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRefundTarget({
                                      contactId: row.contactId,
                                      clientName: row.name,
                                      service: row.service,
                                      reference: row.reference!,
                                      amountPaid: row.amount,
                                    })
                                  }
                                  className="inline-flex items-center h-6 px-2 rounded border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-medium transition"
                                >
                                  <RotateCcw className="w-3 h-3 mr-1" /> Refund
                                </button>
                              )}
                              {waLink && (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center h-6 px-2 rounded bg-green-600 hover:bg-green-700 text-white text-[11px] font-medium transition"
                                >
                                  WhatsApp
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setEmailTarget({
                                    email: row.email,
                                    name: row.name,
                                    service: row.service,
                                    preferredDate: row.preferredDate,
                                    preferredTime: row.preferredTime,
                                  })
                                }
                                className="inline-flex items-center h-6 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition"
                              >
                                Email
                              </button>
                              {row.reference && (
                                <button
                                  type="button"
                                  disabled={deleteBookingMutation.isPending}
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: "Delete Booking",
                                      description: `Permanently delete "${row.service}" booking for ${row.name}? This action cannot be undone.`,
                                      confirmLabel: "Delete",
                                      tone: "danger",
                                    });
                                    if (!ok) return;
                                    deleteBookingMutation.mutate({
                                      contactId: row.contactId,
                                      reference: row.reference!,
                                    });
                                  }}
                                  className="inline-flex items-center h-6 px-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition"
                                  title="Delete booking"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Transactions Stream (Eyelight-style Filter Pills) */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900 font-sans">
                  Payment Attempts
                </h2>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium overflow-x-auto max-w-full">
                {(
                  [
                    {
                      id: "all",
                      label: `All (${paymentTransactions.length})`,
                      activeCls: "text-slate-900",
                    },
                    {
                      id: "approved",
                      label: `Approved (${txCounts.approved})`,
                      activeCls: "text-emerald-700",
                    },
                    {
                      id: "pending",
                      label: `Pending (${txCounts.pending})`,
                      activeCls: "text-amber-700",
                    },
                    {
                      id: "no_payment",
                      label: `No payment (${txCounts.no_payment})`,
                      activeCls: "text-slate-800",
                    },
                    {
                      id: "refunded",
                      label: `Refunded (${txCounts.refunded})`,
                      activeCls: "text-purple-700",
                    },
                    {
                      id: "rejected",
                      label: `Rejected (${txCounts.rejected})`,
                      activeCls: "text-rose-700",
                    },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setTxFilter(pill.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-md transition-all ${
                      txFilter === pill.id
                        ? `bg-white shadow-xs font-semibold ${pill.activeCls}`
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[640px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Client / Donor</th>
                    <th className="py-2.5 px-3">Purpose</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 font-mono">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-400"
                      >
                        No transactions matching &ldquo;{txFilter}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.slice(0, 15).map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => {
                          if (tx.contactId) {
                            navigate(`/admin/contacts/${tx.contactId}`);
                          }
                        }}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          tx.contactId ? "cursor-pointer" : ""
                        }`}
                      >
                        <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                          {tx.createdAt
                            ? format(new Date(tx.createdAt), "MMM d, h:mm a")
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {tx.party}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {tx.email}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 max-w-xs truncate text-slate-600">
                          {tx.purpose}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          ₦{tx.amount.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3">
                          {renderStatusBadge(tx.status)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">
                          {tx.reference}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: APPROVALS */}
      {activeSection === "approvals" && (
        <div className="max-w-4xl space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
              Payment Approvals
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify incoming GTB bank transfers to confirm bookings, send
              confirmation emails, and update collected revenue.
            </p>
          </div>
          <ApprovalsQueue
            items={approvalItems}
            busy={
              updatePaymentStatusMutation.isPending ||
              updateDonationStatusMutation.isPending
            }
            onApprove={handleApproveItem}
            onReject={handleRejectItem}
            onInspect={handleInspectItem}
          />
        </div>
      )}

      {/* TAB: CLIENTS & BOOKINGS */}
      {activeSection === "clients" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Clients &amp; Bookings
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredClients.length} client
                {filteredClients.length === 1 ? "" : "s"} · Click any row to
                open full case file
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCsvImport(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Upload className="h-3.5 w-3.5" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={exportClientsCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setShowAddContact(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-maroon text-white px-3.5 py-1.5 text-xs font-medium hover:bg-maroon/90 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Client
              </button>
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients, services, references..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-maroon focus:outline-none"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {clientsLoading ? (
              <TableSkeleton rows={5} />
            ) : filteredClients.length === 0 ? (
              <p className="p-10 text-slate-400 text-xs text-center">
                No matching clients found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left min-w-[700px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Client</th>
                      <th className="py-2.5 px-4">Latest Service</th>
                      <th className="py-2.5 px-4">Schedule</th>
                      <th className="py-2.5 px-4">Total Paid</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClients.map((client) => {
                      const bookings = client.bookings || [];
                      const latest = bookings[bookings.length - 1] || {};
                      const clientTotal = bookings.reduce(
                        (sum, b) => sum + (b.amountPaid || 0),
                        0,
                      );
                      const waLink = buildWhatsappUrl(client.phone);
                      return (
                        <tr
                          key={client._id}
                          onClick={() =>
                            navigate(`/admin/contacts/${client._id}`)
                          }
                          className="hover:bg-slate-50/80 transition cursor-pointer"
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">
                              {client.name || "Unnamed"}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {client.email}
                            </p>
                            {client.phone && (
                              <p className="text-[11px] text-slate-400">
                                {client.phone}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">
                              {latest.service || "N/A"}
                            </span>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {latest.sessionType || "—"}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {latest.preferredDate ? (
                              <>
                                <p className="font-medium text-slate-800">
                                  {latest.preferredDate}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {latest.preferredTime || "Flexible"}
                                </p>
                              </>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            ₦{clientTotal.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            {renderStatusBadge(
                              latest.paymentStatus || "approved",
                            )}
                          </td>
                          <td
                            className="py-3 px-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              {latest.paymentStatus === "pending" &&
                                latest.paystackReference && (
                                  <button
                                    type="button"
                                    disabled={
                                      updatePaymentStatusMutation.isPending
                                    }
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: "Approve Booking Payment",
                                        description: `Confirm ₦${(latest.amountPaid || 0).toLocaleString()} payment from ${client.name || client.email}?`,
                                        confirmLabel: "Approve Payment",
                                        tone: "success",
                                      });
                                      if (!ok) return;
                                      updatePaymentStatusMutation.mutate({
                                        contactId: client._id,
                                        reference: latest.paystackReference!,
                                        paymentStatus: "approved",
                                      });
                                    }}
                                    className="inline-flex items-center h-6 px-2 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-medium"
                                  >
                                    <Check className="w-3 h-3 mr-1" /> Approve
                                  </button>
                                )}
                              {waLink && (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center h-6 px-2 rounded bg-green-600 hover:bg-green-700 text-white text-[11px] font-medium"
                                >
                                  WhatsApp
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setEmailTarget({
                                    email: client.email,
                                    name: client.name,
                                    service: latest.service,
                                    preferredDate: latest.preferredDate,
                                    preferredTime: latest.preferredTime,
                                  })
                                }
                                className="inline-flex items-center gap-1 h-6 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium"
                              >
                                <Mail className="h-3 w-3" />
                                Email
                              </button>
                              <button
                                type="button"
                                disabled={deleteContactMutation.isPending}
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: "Delete Client",
                                    description: `Permanently delete client "${client.name || client.email}" and all associated records?`,
                                    confirmLabel: "Delete Client",
                                    tone: "danger",
                                  });
                                  if (!ok) return;
                                  deleteContactMutation.mutate(client._id);
                                }}
                                className="inline-flex items-center h-6 px-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                                title="Delete client"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LEADS & INQUIRIES */}
      {activeSection === "leads" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Leads &amp; Inquiries
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredLeads.length} prospective contact
                {filteredLeads.length === 1 ? "" : "s"} · Click any row to view
                profile
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddContact(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-maroon text-white px-3.5 py-1.5 text-xs font-medium hover:bg-maroon/90 transition w-fit"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Lead
            </button>
          </div>

          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by name, email, or message..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-maroon focus:outline-none"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {leadsLoading ? (
              <TableSkeleton rows={5} />
            ) : filteredLeads.length === 0 ? (
              <p className="p-10 text-slate-400 text-xs text-center">
                No matching leads found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left min-w-[680px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Lead Contact</th>
                      <th className="py-2.5 px-4">Interest</th>
                      <th className="py-2.5 px-4">Message</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLeads.map((lead) => {
                      const latest =
                        lead.inquiries?.[lead.inquiries.length - 1] || {};
                      const waLink = buildWhatsappUrl(lead.phone);
                      return (
                        <tr
                          key={lead._id}
                          onClick={() =>
                            navigate(`/admin/contacts/${lead._id}`)
                          }
                          className="hover:bg-slate-50/80 transition cursor-pointer"
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">
                              {lead.name || "Unnamed"}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {lead.email}
                            </p>
                            {lead.phone && (
                              <p className="text-[11px] text-slate-400">
                                {lead.phone}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block bg-amber-50 text-amber-800 border border-amber-200/70 px-2 py-0.5 rounded font-medium">
                              {latest.service || "General Inquiry"}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-md">
                            <p className="line-clamp-2 text-slate-600">
                              {latest.message || "No message provided."}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {latest.createdAt
                              ? format(new Date(latest.createdAt), "MMM d, yyyy")
                              : "—"}
                          </td>
                          <td
                            className="py-3 px-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: lead._id,
                                    status: "client",
                                  })
                                }
                                className="inline-flex items-center gap-1 h-6 px-2 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-medium"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Convert
                              </button>
                              {waLink && (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center h-6 px-2 rounded bg-green-600 hover:bg-green-700 text-white text-[11px] font-medium"
                                >
                                  WhatsApp
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setEmailTarget({
                                    email: lead.email,
                                    name: lead.name,
                                    service: latest.service,
                                  })
                                }
                                className="inline-flex items-center gap-1 h-6 px-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium"
                              >
                                <Mail className="h-3 w-3" />
                                Email
                              </button>
                              <button
                                type="button"
                                disabled={deleteContactMutation.isPending}
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: "Delete Lead",
                                    description: `Permanently delete lead "${lead.name || lead.email}"?`,
                                    confirmLabel: "Delete Lead",
                                    tone: "danger",
                                  });
                                  if (!ok) return;
                                  deleteContactMutation.mutate(lead._id);
                                }}
                                className="inline-flex items-center h-6 px-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                                title="Delete lead"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SESSIONS */}
      {activeSection === "sessions" && (
        <div className="space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
              Sessions &amp; Schedule
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Upcoming preferred client counseling dates with 1-click meeting
              link dispatch.
            </p>
          </div>
          <SessionsView
            sessions={scheduledSessions}
            onInspectClient={(contactId) =>
              navigate(`/admin/contacts/${contactId}`)
            }
            onEmailClient={(target) => setEmailTarget(target)}
          />
        </div>
      )}

      {/* TAB: PROJECTS & CAUSES */}
      {activeSection === "projects" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Projects &amp; Causes
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Track outreach initiatives, donor inflows, and project expenses.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter projects..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-maroon focus:outline-none"
              />
            </div>
          </div>
          <ProjectsManager search={search} />
        </div>
      )}

      {/* TAB: SUBSCRIBERS */}
      {activeSection === "subscribers" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
                Newsletter Subscribers
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredSubscribers.length} active subscriber
                {filteredSubscribers.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCsvImport(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Upload className="h-3.5 w-3.5" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={exportSubscribersCsv}
                disabled={subscribers.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscribers..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-maroon focus:outline-none"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {subscribersLoading ? (
              <TableSkeleton rows={5} />
            ) : filteredSubscribers.length === 0 ? (
              <p className="p-10 text-slate-400 text-xs text-center">
                No newsletter subscribers yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left min-w-[560px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Email</th>
                      <th className="py-2.5 px-4">Name</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Joined</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubscribers.map((sub) => (
                      <tr
                        key={sub._id}
                        onClick={() => navigate(`/admin/contacts/${sub._id}`)}
                        className="hover:bg-slate-50/80 transition cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono font-medium text-slate-900">
                          {sub.email}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {sub.name || "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                              sub.status === "client"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                          {sub.createdAt
                            ? format(new Date(sub.createdAt), "MMM d, yyyy")
                            : "—"}
                        </td>
                        <td
                          className="py-3 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setEmailTarget({
                                  email: sub.email,
                                  name: sub.name,
                                })
                              }
                              className="inline-flex items-center gap-1 h-6 px-2.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium"
                            >
                              <Mail className="h-3 w-3" />
                              Email
                            </button>
                            <button
                              type="button"
                              disabled={deleteContactMutation.isPending}
                              onClick={async () => {
                                const ok = await confirm({
                                  title: "Delete Subscriber",
                                  description: `Permanently delete subscriber "${sub.email}"?`,
                                  confirmLabel: "Delete Subscriber",
                                  tone: "danger",
                                });
                                if (!ok) return;
                                deleteContactMutation.mutate(sub._id);
                              }}
                              className="inline-flex items-center h-6 px-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                              title="Delete subscriber"
                            >
                              <Trash2 className="h-3 w-3" />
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
      )}

      {/* TAB: PAYMENTS & LEDGER */}
      {activeSection === "finance" && (
        <div className="space-y-6">
          <div className="pb-3 border-b border-slate-200">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
              Payments &amp; Financial Ledger
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Unified view of all counseling bookings, cause donations, project
              spending, and revenue trends.
            </p>
          </div>

          <FinanceLedger entries={ledgerEntries} />

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 font-sans mb-4">
                Approved Revenue Over Time
              </h3>
              <div className="h-60">
                {barData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No approved revenue data yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <XAxis
                        dataKey="date"
                        fontSize={11}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val: any) => [
                          `₦${Number(val).toLocaleString()}`,
                          "Revenue",
                        ]}
                        cursor={{ fill: "transparent" }}
                      />
                      <Bar
                        dataKey="revenue"
                        fill="var(--color-maroon)"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900 font-sans mb-4">
                Service Breakdown
              </h3>
              <div className="h-60">
                {pieData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No approved bookings yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.name}-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PIPELINE */}
      {activeSection === "pipeline" && (
        <PipelineBoard contacts={allContacts} />
      )}

      {/* TAB: EMAIL CAMPAIGNS */}
      {activeSection === "campaigns" && (
        <CampaignsManager availableTags={availableTags} />
      )}

      {/* TAB: INTAKE & FEEDBACK FORMS */}
      {activeSection === "forms" && <FormsManager />}

      {/* TAB: ACTIVITY LOG */}
      {activeSection === "activities" && (
        <ActivityFeed contacts={allContacts} />
      )}

      {/* TAB: SETTINGS */}
      {activeSection === "settings" && <SettingsManager />}

      {/* Add Contact Modal */}
      <AddContactModal
        open={showAddContact}
        onClose={() => setShowAddContact(false)}
        onCreated={() => queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />

      {/* Bulk CSV Import Modal */}
      <CsvImportModal
        open={showCsvImport}
        onClose={() => setShowCsvImport(false)}
        onImported={() => queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />

      {/* In-App Email Composer Modal */}
      <EmailComposerModal
        target={emailTarget}
        onClose={() => setEmailTarget(null)}
        onSent={() => queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />

      {/* Refund Modal */}
      <RefundModal
        target={refundTarget}
        onClose={() => setRefundTarget(null)}
        onRefunded={() => queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />
    </AdminShell>
  );
}
