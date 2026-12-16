import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminApi,
  api,
  clearAdminToken,
  getAdminToken,
  setAdminToken,
} from "@/lib/api";
import {
  EmailComposerModal,
  type EmailTarget,
} from "@/components/admin/EmailComposerModal";
import { ProjectsManager } from "@/components/admin/ProjectsManager";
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
  paymentStatus?: "pending" | "approved" | "rejected";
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

interface ContactRecord {
  _id: string;
  name?: string;
  email: string;
  phone?: string;
  location?: string;
  status: "lead" | "client";
  isSubscriber: boolean;
  inquiries: Inquiry[];
  bookings: Booking[];
  emailLogs?: EmailLog[];
  clinicalNotes?: ClinicalNote[];
  createdAt?: string;
  updatedAt?: string;
}

interface AdminUserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
}

const COLORS = ["#691e2b", "#c25345", "#4a151f", "#8f293b", "#e67365", "#a3473a"];

type TabId = "clients" | "leads" | "subscribers" | "projects" | "settings";

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const [authStatus, setAuthStatus] = useState<
    "checking" | "authenticated" | "unauthenticated"
  >("checking");
  const [adminUser, setAdminUser] = useState<AdminUserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("clients");
  const [search, setSearch] = useState("");
  const [emailTarget, setEmailTarget] = useState<EmailTarget | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    null,
  );
  const [newNoteText, setNewNoteText] = useState("");

  // Verify existing session token on mount
  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setAuthStatus("unauthenticated");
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
        setAuthStatus("unauthenticated");
      });
  }, []);

  // Automatically sign out on 401 from any admin API request
  useEffect(() => {
    const interceptorId = adminApi.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error?.response?.status === 401) {
          clearAdminToken();
          setAuthStatus("unauthenticated");
          queryClient.clear();
          toast.error("Admin session expired. Please sign in again.");
        }
        return Promise.reject(error);
      },
    );
    return () => adminApi.interceptors.response.eject(interceptorId);
  }, [queryClient]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoggingIn(true);
    try {
      const res = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });
      setAdminToken(res.data.token);
      setAdminUser(res.data.user ?? null);
      setPassword("");
      setAuthStatus("authenticated");
      toast.success(`Welcome back, ${res.data.user?.name || "Admin"}`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || "Invalid email or password. Please try again.";
      toast.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    clearAdminToken();
    queryClient.clear();
    setAdminUser(null);
    setSelectedContactId(null);
    setEmailTarget(null);
    setAuthStatus("unauthenticated");
    toast.info("Signed out");
  };

  const isAuthed = authStatus === "authenticated";

  const {
    data: clients = [],
    isLoading: clientsLoading,
    refetch: refetchClients,
  } = useQuery<ContactRecord[]>({
    queryKey: ["admin", "clients"],
    queryFn: async () => (await adminApi.get("/crm/clients")).data,
    enabled: isAuthed,
  });

  const {
    data: leads = [],
    isLoading: leadsLoading,
    refetch: refetchLeads,
  } = useQuery<ContactRecord[]>({
    queryKey: ["admin", "leads"],
    queryFn: async () => (await adminApi.get("/crm/leads")).data,
    enabled: isAuthed,
  });

  const {
    data: subscribers = [],
    isLoading: subscribersLoading,
  } = useQuery<ContactRecord[]>({
    queryKey: ["admin", "subscribers"],
    queryFn: async () => (await adminApi.get("/crm/subscribers")).data,
    enabled: isAuthed,
  });

  const { data: projectsList = [] } = useQuery<any[]>({
    queryKey: ["admin", "projects"],
    queryFn: async () => (await adminApi.get("/projects")).data,
    enabled: isAuthed,
  });

  const selectedContact = useMemo(() => {
    if (!selectedContactId) return null;
    return (
      clients.find((c) => c._id === selectedContactId) ||
      leads.find((l) => l._id === selectedContactId) ||
      subscribers.find((s) => s._id === selectedContactId) ||
      null
    );
  }, [selectedContactId, clients, leads, subscribers]);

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
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(
        vars.paymentStatus === "approved"
          ? "Payment approved!"
          : `Payment marked as ${vars.paymentStatus}`,
      );
    },
    onError: () => toast.error("Failed to update payment status"),
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) =>
      (await adminApi.post(`/crm/contacts/${id}/notes`, { content })).data,
    onSuccess: () => {
      setNewNoteText("");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Clinical note saved");
    },
    onError: () => toast.error("Failed to save note"),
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
    onError: () => {
      toast.error("Failed to update contact status");
    },
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    toast.success("Dashboard refreshed");
  };

  // Compute analytics across ALL approved bookings (and track pending transfers separately)
  const {
    totalRevenue,
    totalBookings,
    pendingCount,
    pendingAmount,
    pieData,
    barData,
  } = useMemo(() => {
    const allBookings: Booking[] = clients.flatMap((c) => c.bookings || []);
    const approvedBookings = allBookings.filter(
      (b) => !b.paymentStatus || b.paymentStatus === "approved",
    );
    const pendingBookings = allBookings.filter(
      (b) => b.paymentStatus === "pending",
    );
    const rev = approvedBookings.reduce((sum, b) => sum + (b.amountPaid || 0), 0);
    const pAmt = pendingBookings.reduce((sum, b) => sum + (b.amountPaid || 0), 0);

    const byService: Record<string, number> = {};
    const byDay: Record<string, { label: string; revenue: number; sortKey: number }> = {};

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

    const pie = Object.entries(byService).map(([name, value]) => ({
      name,
      value,
    }));
    const bar = Object.values(byDay)
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ label, revenue }) => ({ date: label, revenue }));

    return {
      totalRevenue: rev,
      totalBookings: approvedBookings.length,
      pendingCount: pendingBookings.length,
      pendingAmount: pAmt,
      pieData: pie,
      barData: bar,
    };
  }, [clients]);

  const query = search.trim().toLowerCase();
  const filteredClients = useMemo(
    () =>
      clients.filter((c) => {
        if (!query) return true;
        const bookingText = (c.bookings || [])
          .map((b) => `${b.service || ""} ${b.paystackReference || ""}`)
          .join(" ");
        return `${c.name || ""} ${c.email} ${c.phone || ""} ${c.location || ""} ${bookingText}`
          .toLowerCase()
          .includes(query);
      }),
    [clients, query],
  );

  const filteredLeads = useMemo(
    () =>
      leads.filter((l) => {
        if (!query) return true;
        const inquiryText = (l.inquiries || [])
          .map((i) => `${i.service || ""} ${i.message || ""}`)
          .join(" ");
        return `${l.name || ""} ${l.email} ${l.phone || ""} ${inquiryText}`
          .toLowerCase()
          .includes(query);
      }),
    [leads, query],
  );

  const filteredSubscribers = useMemo(
    () =>
      subscribers.filter((s) => {
        if (!query) return true;
        return `${s.name || ""} ${s.email} ${s.status}`.toLowerCase().includes(query);
      }),
    [subscribers, query],
  );

  if (authStatus === "checking") {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-maroon" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  if (authStatus === "unauthenticated") {
    return (
      <div className="container-px mx-auto max-w-md py-24">
        <div className="rounded-3xl bg-card border border-border/60 p-8 sm:p-10 shadow-soft">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-maroon/10 text-maroon">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-center font-display text-3xl text-maroon">
            Admin Sign In
          </h1>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Sign in with your admin email and password to access the Anchored Love CRM.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <label className="block">
              <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-medium">
                Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@anchoredlovecounsel.com"
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-input bg-cream px-4 py-3 text-sm focus:border-maroon focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-medium">
                Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="mt-2 w-full rounded-xl border border-input bg-cream px-4 py-3 text-sm focus:border-maroon focus:outline-none"
                required
              />
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-maroon text-cream py-3 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              {loggingIn ? "Signing in..." : "Access Dashboard"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container-px mx-auto max-w-7xl pt-16 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ember font-medium">
            Confidential CRM{adminUser?.email ? ` · ${adminUser.email}` : ""}
          </div>
          <h1 className="text-4xl font-display text-maroon mt-1">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-2 text-sm text-foreground hover:bg-cream transition"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full bg-maroon/10 text-maroon px-4 py-2 text-sm font-medium hover:bg-maroon/20 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Cards + Charts */}
      <div className="mb-12 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-5">
          <div className="bg-maroon text-cream p-6 rounded-3xl shadow-soft">
            <div className="text-cream/70 text-xs uppercase tracking-wider mb-1">
              Total Verified Revenue
            </div>
            <div className="text-4xl font-display">
              ₦{totalRevenue.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-cream/75 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Across {totalBookings} approved booking{totalBookings === 1 ? "" : "s"}
            </div>
            {pendingCount > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 text-amber-200 px-3 py-1 text-[11px] font-medium">
                {pendingCount} pending transfer{pendingCount === 1 ? "" : "s"} · ₦
                {pendingAmount.toLocaleString()}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card border border-border/60 p-4 rounded-2xl text-center shadow-xs">
              <div className="text-2xl font-display text-maroon">
                {clients.length}
              </div>
              <div className="text-[11px] text-muted-foreground uppercase mt-1">
                Clients
              </div>
            </div>
            <div className="bg-card border border-border/60 p-4 rounded-2xl text-center shadow-xs">
              <div className="text-2xl font-display text-ember">
                {leads.length}
              </div>
              <div className="text-[11px] text-muted-foreground uppercase mt-1">
                Leads
              </div>
            </div>
            <div className="bg-card border border-border/60 p-4 rounded-2xl text-center shadow-xs">
              <div className="text-2xl font-display text-emerald-700">
                {subscribers.length}
              </div>
              <div className="text-[11px] text-muted-foreground uppercase mt-1">
                Subscribers
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 bg-card border border-border/60 p-6 rounded-3xl shadow-xs">
          <h3 className="font-display text-lg mb-4 text-center">
            Revenue Over Time
          </h3>
          <div className="h-48">
            {barData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No revenue data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <XAxis
                    dataKey="date"
                    fontSize={10}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: any) => [`₦${Number(val).toLocaleString()}`, "Revenue"]}
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "none",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="var(--color-maroon)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-1 bg-card border border-border/60 p-6 rounded-3xl shadow-xs">
          <h3 className="font-display text-lg mb-4 text-center">
            Service Breakdown
          </h3>
          <div className="h-48">
            {pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No bookings yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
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
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "none",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="inline-flex rounded-full bg-card border border-border/60 p-1">
          {(
            [
              { id: "clients", label: `Clients (${clients.length})` },
              { id: "leads", label: `Leads (${leads.length})` },
              { id: "subscribers", label: `Subscribers (${subscribers.length})` },
              { id: "projects", label: `Projects (${projectsList.length})` },
              { id: "settings", label: "Settings" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition inline-flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? "bg-maroon text-cream shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.id === "settings" && <Settings className="h-3.5 w-3.5" />}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, service, ref..."
            className="w-full rounded-full border border-border/80 bg-card pl-10 pr-4 py-2 text-sm focus:border-maroon focus:outline-none"
          />
        </div>
      </div>

      {/* Clients Table */}
      {activeTab === "clients" && (
        <div className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-soft">
          {clientsLoading ? (
            <p className="p-12 text-muted-foreground text-center">
              Loading clients...
            </p>
          ) : filteredClients.length === 0 ? (
            <p className="p-12 text-muted-foreground text-center">
              No matching clients found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-4 font-medium">Client</th>
                    <th className="px-6 py-4 font-medium">Latest Service</th>
                    <th className="px-6 py-4 font-medium">Schedule</th>
                    <th className="px-6 py-4 font-medium">Total Paid (₦)</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredClients.map((client) => {
                    const bookings = client.bookings || [];
                    const latest = bookings[bookings.length - 1] || {};
                    const clientTotal = bookings.reduce(
                      (sum, b) => sum + (b.amountPaid || 0),
                      0,
                    );
                    return (
                      <tr
                        key={client._id}
                        className="hover:bg-cream/30 transition"
                      >
                        <td className="px-6 py-5 min-w-56">
                          <p className="font-medium text-foreground text-base">
                            {client.name || "Unnamed"}
                          </p>
                          <p className="text-muted-foreground mt-0.5">
                            {client.email}
                          </p>
                          <p className="text-muted-foreground text-xs mt-0.5">
                            {[client.phone, client.location]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {bookings.length > 1 && (
                              <span className="bg-maroon/10 text-maroon px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                                {bookings.length} Bookings
                              </span>
                            )}
                            {client.isSubscriber && (
                              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                                Subscriber
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5 min-w-48 align-top">
                          <span className="inline-block bg-maroon/5 text-maroon px-2.5 py-1 rounded-md text-xs font-medium mb-1">
                            {latest.service || "N/A"}
                          </span>
                          <p className="text-muted-foreground text-xs">
                            {latest.sessionType || "—"}
                          </p>
                        </td>
                        <td className="px-6 py-5 min-w-40 align-top">
                          {latest.preferredDate ? (
                            <>
                              <p className="text-foreground font-medium">
                                {latest.preferredDate}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {latest.preferredTime || "Flexible time"}
                              </p>
                            </>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">
                              Not specified
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-5 align-top">
                          <p className="font-medium text-emerald-700">
                            ₦{clientTotal.toLocaleString()}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {latest.paymentStatus === "pending" ? (
                              <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                                Pending Approval
                              </span>
                            ) : latest.paymentStatus === "rejected" ? (
                              <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                                Rejected
                              </span>
                            ) : (
                              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                                Approved
                              </span>
                            )}
                          </div>
                          {latest.paystackReference && (
                            <p
                              className="text-[10px] text-muted-foreground font-mono mt-1"
                              title={latest.paystackReference}
                            >
                              {latest.paystackReference.slice(0, 14)}
                            </p>
                          )}
                          {latest.paymentStatus === "pending" && latest.paystackReference && (
                            <div className="mt-2 flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={updatePaymentStatusMutation.isPending}
                                onClick={() =>
                                  updatePaymentStatusMutation.mutate({
                                    contactId: client._id,
                                    reference: latest.paystackReference!,
                                    paymentStatus: "approved",
                                  })
                                }
                                className="rounded-full bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-medium hover:bg-emerald-800 transition"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={updatePaymentStatusMutation.isPending}
                                onClick={() =>
                                  updatePaymentStatusMutation.mutate({
                                    contactId: client._id,
                                    reference: latest.paystackReference!,
                                    paymentStatus: "rejected",
                                  })
                                }
                                className="rounded-full bg-red-100 text-red-700 px-2.5 py-1 text-[11px] font-medium hover:bg-red-200 transition"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-5 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedContactId(client._id)}
                              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-cream transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </button>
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
                              className="inline-flex items-center gap-1 rounded-full bg-maroon text-cream px-3 py-1.5 text-xs hover:bg-maroon/90 transition"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Email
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
      )}

      {/* Leads Table */}
      {activeTab === "leads" && (
        <div className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-soft">
          {leadsLoading ? (
            <p className="p-12 text-muted-foreground text-center">
              Loading leads...
            </p>
          ) : filteredLeads.length === 0 ? (
            <p className="p-12 text-muted-foreground text-center">
              No matching leads found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-4 font-medium">Lead Contact</th>
                    <th className="px-6 py-4 font-medium">Interest</th>
                    <th className="px-6 py-4 font-medium">Latest Message</th>
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredLeads.map((lead) => {
                    const inquiries = lead.inquiries || [];
                    const latest = inquiries[inquiries.length - 1] || {};
                    return (
                      <tr
                        key={lead._id}
                        className="hover:bg-cream/30 transition"
                      >
                        <td className="px-6 py-5 min-w-48 align-top">
                          <p className="font-medium text-foreground text-base">
                            {lead.name || "Unnamed"}
                          </p>
                          <p className="text-muted-foreground mt-0.5">
                            {lead.email}
                          </p>
                          {lead.phone && (
                            <p className="text-muted-foreground text-xs mt-0.5">
                              {lead.phone}
                            </p>
                          )}
                          {lead.isSubscriber && (
                            <span className="inline-block mt-2 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
                              Subscriber
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-5 align-top">
                          {latest.service ? (
                            <span className="inline-block bg-ember/10 text-ember px-2.5 py-1 rounded-md text-xs font-medium">
                              {latest.service}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">
                              General Inquiry
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-5 max-w-md align-top">
                          <p
                            className="line-clamp-3 text-muted-foreground text-xs leading-relaxed"
                            title={latest.message}
                          >
                            {latest.message || "No message provided."}
                          </p>
                        </td>
                        <td className="px-6 py-5 align-top whitespace-nowrap">
                          <p className="text-foreground font-medium text-xs">
                            {latest.createdAt
                              ? format(new Date(latest.createdAt), "MMM d, yyyy")
                              : "—"}
                          </p>
                        </td>
                        <td className="px-6 py-5 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedContactId(lead._id)}
                              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-cream transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: lead._id,
                                  status: "client",
                                })
                              }
                              disabled={updateStatusMutation.isPending}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 text-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs hover:bg-emerald-100 transition"
                              title="Mark as Client"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Convert
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEmailTarget({
                                  email: lead.email,
                                  name: lead.name,
                                  service: latest.service,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-maroon text-cream px-3 py-1.5 text-xs hover:bg-maroon/90 transition"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Email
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
      )}

      {/* Subscribers Table */}
      {activeTab === "subscribers" && (
        <div className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-soft">
          {subscribersLoading ? (
            <p className="p-12 text-muted-foreground text-center">
              Loading subscribers...
            </p>
          ) : filteredSubscribers.length === 0 ? (
            <p className="p-12 text-muted-foreground text-center">
              No newsletter subscribers yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-4 font-medium">Email</th>
                    <th className="px-6 py-4 font-medium">Name</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Joined</th>
                    <th className="px-6 py-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredSubscribers.map((sub) => (
                    <tr key={sub._id} className="hover:bg-cream/30 transition">
                      <td className="px-6 py-4 font-medium text-foreground">
                        {sub.email}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {sub.name || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                            sub.status === "client"
                              ? "bg-maroon/10 text-maroon"
                              : "bg-ember/10 text-ember"
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground text-xs">
                        {sub.createdAt
                          ? format(new Date(sub.createdAt), "MMM d, yyyy")
                          : "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setEmailTarget({
                              email: sub.email,
                              name: sub.name,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-maroon text-cream px-3 py-1.5 text-xs hover:bg-maroon/90 transition"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Email
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Projects Tab */}
      {activeTab === "projects" && <ProjectsManager search={search} />}

      {/* Settings Tab */}
      {activeTab === "settings" && <SettingsManager />}

      {/* Contact Details Modal */}
      {selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-card border border-border/60 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 bg-maroon text-cream">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5" />
                <div>
                  <h3 className="font-display text-xl">
                    {selectedContact.name || selectedContact.email}
                  </h3>
                  <p className="text-xs text-cream/80">
                    {selectedContact.email}
                    {selectedContact.phone ? ` · ${selectedContact.phone}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedContactId(null)}
                className="rounded-full p-1.5 hover:bg-cream/10 transition"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-sm">
              {/* Bookings */}
              {selectedContact.bookings?.length > 0 && (
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3">
                    Bookings ({selectedContact.bookings.length})
                  </h4>
                  <div className="space-y-3">
                    {[...selectedContact.bookings].reverse().map((b, idx) => (
                      <div
                        key={`${b.paystackReference || idx}`}
                        className="rounded-2xl bg-cream/60 border border-border/50 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-maroon">
                            {b.service}
                          </span>
                          <span className="font-medium text-emerald-700">
                            ₦{(b.amountPaid || 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {b.sessionType} · Preferred:{" "}
                          {b.preferredDate
                            ? `${b.preferredDate} ${b.preferredTime || ""}`
                            : "Not specified"}
                        </div>
                        {b.needs && (
                          <p className="text-xs text-foreground/80 mt-2 bg-card p-2.5 rounded-xl border border-border/40">
                            {b.needs}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                          <div className="text-[11px] text-muted-foreground font-mono">
                            Ref: {b.paystackReference || "—"}
                            {b.paymentMethod === "bank_transfer" ? " (Bank Transfer)" : ""}
                            {b.transferNote ? ` · ${b.transferNote}` : ""}
                          </div>
                          {b.paymentStatus === "pending" && b.paystackReference && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={updatePaymentStatusMutation.isPending}
                                onClick={() =>
                                  updatePaymentStatusMutation.mutate({
                                    contactId: selectedContact._id,
                                    reference: b.paystackReference!,
                                    paymentStatus: "approved",
                                  })
                                }
                                className="rounded-full bg-emerald-700 text-white px-3 py-1 text-[11px] font-medium hover:bg-emerald-800 transition"
                              >
                                Approve Payment
                              </button>
                              <button
                                type="button"
                                disabled={updatePaymentStatusMutation.isPending}
                                onClick={() =>
                                  updatePaymentStatusMutation.mutate({
                                    contactId: selectedContact._id,
                                    reference: b.paystackReference!,
                                    paymentStatus: "rejected",
                                  })
                                }
                                className="rounded-full bg-red-100 text-red-700 px-3 py-1 text-[11px] font-medium hover:bg-red-200 transition"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Inquiries */}
              {selectedContact.inquiries?.length > 0 && (
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3">
                    Inquiries ({selectedContact.inquiries.length})
                  </h4>
                  <div className="space-y-3">
                    {[...selectedContact.inquiries].reverse().map((inq, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-cream/60 border border-border/50 p-4"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ember">
                            {inq.service || "General Inquiry"}
                          </span>
                          <span className="text-muted-foreground">
                            {inq.createdAt
                              ? format(new Date(inq.createdAt), "MMM d, yyyy")
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-foreground/85 mt-2 whitespace-pre-wrap">
                          {inq.message || "No message."}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Confidential Clinical Notes */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-maroon" />
                  Confidential Clinical Notes ({selectedContact.clinicalNotes?.length || 0})
                </h4>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newNoteText.trim()) return;
                    addNoteMutation.mutate({
                      id: selectedContact._id,
                      content: newNoteText.trim(),
                    });
                  }}
                  className="mb-3 space-y-2"
                >
                  <textarea
                    rows={2}
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Add a private session summary, care plan note, or follow-up reminder..."
                    className="w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-xs focus:border-maroon focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addNoteMutation.isPending || !newNoteText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-maroon text-cream px-4 py-1.5 text-xs font-medium hover:bg-maroon/90 transition disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addNoteMutation.isPending ? "Saving..." : "Add Clinical Note"}
                  </button>
                </form>
                {!selectedContact.clinicalNotes?.length ? (
                  <p className="text-xs text-muted-foreground italic">
                    No clinical notes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {[...selectedContact.clinicalNotes].reverse().map((note, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-maroon/5 border border-maroon/15 p-3.5"
                      >
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="font-medium text-maroon">
                            {note.author || "Counselor"}
                          </span>
                          <span>
                            {note.createdAt
                              ? format(new Date(note.createdAt), "MMM d, yyyy h:mm a")
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-foreground mt-1.5 whitespace-pre-wrap">
                          {note.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sent Emails History */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3">
                  In-App Sent Emails ({selectedContact.emailLogs?.length || 0})
                </h4>
                {!selectedContact.emailLogs?.length ? (
                  <p className="text-xs text-muted-foreground italic">
                    No direct emails sent from the dashboard yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[...selectedContact.emailLogs].reverse().map((log, idx) => (
                      <div
                        key={log.resendId || idx}
                        className="rounded-2xl bg-cream/60 border border-border/50 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground text-xs">
                            {log.subject}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {log.sentAt
                              ? format(new Date(log.sentAt), "MMM d, yyyy h:mm a")
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 whitespace-pre-wrap">
                          {log.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border/60 flex justify-end gap-3 bg-cream/30">
              <button
                type="button"
                onClick={() => {
                  const target = selectedContact;
                  setSelectedContactId(null);
                  setEmailTarget({
                    email: target.email,
                    name: target.name,
                  });
                }}
                className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-5 py-2 text-xs font-medium hover:bg-maroon/90 transition"
              >
                <Mail className="h-3.5 w-3.5" />
                Send Email
              </button>
              <button
                type="button"
                onClick={() => setSelectedContactId(null)}
                className="rounded-full border border-border px-5 py-2 text-xs hover:bg-cream transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Email Composer Modal */}
      <EmailComposerModal
        target={emailTarget}
        onClose={() => setEmailTarget(null)}
        onSent={() => queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />
    </div>
  );
}
