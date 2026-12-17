import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CreditCard,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE_URL, adminApi } from "@/lib/api";
import { useConfirm } from "@/components/ui/confirm-dialog";

interface AdminPaymentSettings {
  paymentMode: "bank_transfer" | "paystack";
  bankDetails: {
    accountNumber: string;
    bankName: string;
    accountName: string;
  };
  paystackPublicKey: string;
  paystackSecretKeyConfigured: boolean;
  paystackSecretKeyMasked: string | null;
  paystackMode: "live" | "test" | "unconfigured";
  source: "database" | "env" | "none";
  usdToNgnRate: number;
  updatedAt: string | null;
}

function getErr(err: any, fallback: string) {
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || fallback;
}

export function SettingsManager() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<AdminPaymentSettings>({
    queryKey: ["admin", "settings"],
    queryFn: async () => (await adminApi.get("/settings/admin")).data,
  });

  const [paymentMode, setPaymentMode] = useState<"bank_transfer" | "paystack">(
    "bank_transfer",
  );
  const [bankAccountNumber, setBankAccountNumber] = useState("1029116942");
  const [bankName, setBankName] = useState("GTB");
  const [bankAccountName, setBankAccountName] = useState(
    "Folashade Elizabeth Bamitale-Laizer",
  );
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [usdRate, setUsdRate] = useState("1500");

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (settings) {
      setPaymentMode(settings.paymentMode || "bank_transfer");
      if (settings.bankDetails) {
        setBankAccountNumber(settings.bankDetails.accountNumber || "1029116942");
        setBankName(settings.bankDetails.bankName || "GTB");
        setBankAccountName(
          settings.bankDetails.accountName ||
            "Folashade Elizabeth Bamitale-Laizer",
        );
      }
      setPublicKey(settings.paystackPublicKey || "");
      setUsdRate(String(settings.usdToNgnRate || 1500));
    }
  }, [settings]);

  const savePaymentMutation = useMutation({
    mutationFn: async (payload: {
      paymentMode?: "bank_transfer" | "paystack";
      bankAccountNumber?: string;
      bankName?: string;
      bankAccountName?: string;
      paystackPublicKey?: string;
      paystackSecretKey?: string;
      usdToNgnRate?: number;
      clearPaystackOverrides?: boolean;
    }) => (await adminApi.patch("/settings/payment", payload)).data,
    onSuccess: () => {
      setSecretKey("");
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      queryClient.invalidateQueries({ queryKey: ["public", "settings"] });
      toast.success("Payment settings saved securely");
    },
    onError: (err: any) =>
      toast.error(getErr(err, "Failed to save payment settings")),
  });

  const testPaystackMutation = useMutation({
    mutationFn: async () => (await adminApi.post("/settings/payment/test")).data,
    onSuccess: (res) => {
      toast.success(
        `${res.message} (${String(res.mode || "").toUpperCase()} mode)`,
      );
    },
    onError: (err: any) =>
      toast.error(getErr(err, "Paystack connection test failed")),
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post("/auth/change-password", {
          currentPassword,
          newPassword,
        })
      ).data,
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Admin password updated successfully");
    },
    onError: (err: any) =>
      toast.error(getErr(err, "Failed to update password")),
  });

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: {
      paymentMode: "bank_transfer" | "paystack";
      bankAccountNumber: string;
      bankName: string;
      bankAccountName: string;
      paystackPublicKey?: string;
      paystackSecretKey?: string;
      usdToNgnRate?: number;
    } = {
      paymentMode,
      bankAccountNumber: bankAccountNumber.trim(),
      bankName: bankName.trim(),
      bankAccountName: bankAccountName.trim(),
      usdToNgnRate: Number(usdRate) || 1500,
    };
    if (publicKey.trim()) payload.paystackPublicKey = publicKey.trim();
    if (secretKey.trim()) payload.paystackSecretKey = secretKey.trim();
    savePaymentMutation.mutate(payload);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    changePasswordMutation.mutate();
  };

  const webhookUrl = `${API_BASE_URL.replace(/\/$/, "")}/webhooks/paystack`;

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Paystack Configuration */}
      <div className="lg:col-span-7 rounded-3xl bg-card border border-border/60 p-6 sm:p-8 shadow-soft space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-maroon/10 text-maroon">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl text-maroon">
                Paystack Payment Configuration
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure your live or test Paystack keys internally. Secret keys are encrypted at rest with AES-256-GCM.
              </p>
            </div>
          </div>

          {settings && (
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide ${
                  settings.paystackMode === "live"
                    ? "bg-emerald-100 text-emerald-800"
                    : settings.paystackMode === "test"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {settings.paystackMode}
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-cream border border-border/60 text-muted-foreground uppercase">
                Source: {settings.source}
              </span>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSavePayment} className="space-y-4">
            <div className="rounded-2xl bg-cream/70 border border-border/60 p-4 space-y-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Active Checkout Method
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMode("bank_transfer")}
                  className={`rounded-xl border p-3 text-left transition ${
                    paymentMode === "bank_transfer"
                      ? "border-maroon bg-maroon/10 text-maroon"
                      : "border-border bg-card text-foreground hover:bg-cream"
                  }`}
                >
                  <div className="text-sm font-semibold">
                    Bank Transfer (Manual)
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Shows GTB account at checkout; approve payments manually in CRM.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode("paystack")}
                  className={`rounded-xl border p-3 text-left transition ${
                    paymentMode === "paystack"
                      ? "border-maroon bg-maroon/10 text-maroon"
                      : "border-border bg-card text-foreground hover:bg-cream"
                  }`}
                >
                  <div className="text-sm font-semibold">
                    Paystack (Automated)
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Instant card/transfer verification via Paystack.
                  </div>
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Account Number
                </span>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm font-mono focus:border-maroon focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Bank Name
                </span>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                />
              </label>
              <label className="block sm:col-span-3">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Account Name
                </span>
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-input bg-cream px-3.5 py-2 text-sm focus:border-maroon focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Paystack Public Key
              </span>
              <input
                type="text"
                value={publicKey}
                onChange={(e) => setPublicKey(e.target.value)}
                placeholder="pk_live_... or pk_test_..."
                className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm font-mono focus:border-maroon focus:outline-none"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Paystack Secret Key
                </span>
                {settings?.paystackSecretKeyConfigured && (
                  <span className="text-[11px] text-emerald-700 font-mono flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Active: {settings.paystackSecretKeyMasked}
                  </span>
                )}
              </div>
              <input
                type="password"
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                placeholder="Leave blank to keep existing key, or enter sk_live_... / sk_test_..."
                className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm font-mono focus:border-maroon focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                USD → NGN Exchange Rate (₦ per $1)
              </span>
              <input
                type="number"
                min={100}
                value={usdRate}
                onChange={(e) => setUsdRate(e.target.value)}
                className="mt-1.5 w-full sm:w-56 rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              />
              <span className="block text-xs text-muted-foreground mt-1">
                Used to convert USD counseling prices into NGN at Paystack checkout.
              </span>
            </label>

            <div className="rounded-2xl bg-cream/70 border border-border/50 p-4 text-xs space-y-1">
              <div className="font-semibold text-foreground">
                Paystack Webhook URL (for automatic backup recording)
              </div>
              <code className="block text-maroon break-all font-mono">
                {webhookUrl}
              </code>
              <p className="text-muted-foreground">
                Add this URL in your Paystack Dashboard → Settings → API Keys & Webhooks so bookings and cause donations are recorded even if a client closes their browser mid-checkout.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={savePaymentMutation.isPending}
                className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-6 py-2.5 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
              >
                {savePaymentMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Configuration
              </button>

              <button
                type="button"
                disabled={testPaystackMutation.isPending}
                onClick={() => testPaystackMutation.mutate()}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-700/30 bg-emerald-50 text-emerald-800 px-5 py-2.5 text-sm font-medium hover:bg-emerald-100 transition disabled:opacity-60"
              >
                {testPaystackMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                Test Connection
              </button>

              {settings?.source === "database" && (
                <button
                  type="button"
                  disabled={savePaymentMutation.isPending}
                  onClick={() =>
                    savePaymentMutation.mutate({ clearPaystackOverrides: true })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-cream transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Revert to .env
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Admin Security */}
      <div className="lg:col-span-5 rounded-3xl bg-card border border-border/60 p-6 sm:p-8 shadow-soft space-y-6 h-fit">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-maroon/10 text-maroon">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-maroon">Admin Security</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update your admin account password.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Current Password
            </span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              New Password (min 8 chars)
            </span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Confirm New Password
            </span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              className="mt-1.5 w-full rounded-xl border border-input bg-cream px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
              required
            />
          </label>

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="inline-flex items-center gap-2 rounded-full bg-maroon text-cream px-6 py-2.5 text-sm font-medium hover:bg-maroon/90 transition disabled:opacity-60"
          >
            {changePasswordMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Update Password
          </button>
        </form>
      </div>
      {/* Team & Counselor Accounts */}
      <TeamAccountsSection />
    </div>
  );
}

interface TeamUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "counselor";
  lastLoginAt?: string;
}

function TeamAccountsSection() {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"counselor" | "admin">("counselor");

  const { data: users = [], isLoading } = useQuery<TeamUser[]>({
    queryKey: ["admin", "team-users"],
    queryFn: async () => (await adminApi.get("/auth/users")).data,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (
        await adminApi.post("/auth/users", {
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        })
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "team-users"] });
      setName("");
      setEmail("");
      setPassword("");
      toast.success("Team account created!");
    },
    onError: (err: any) =>
      toast.error(getErr(err, "Failed to create team account")),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      (await adminApi.delete(`/auth/users/${id}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "team-users"] });
      toast.success("Team account removed");
    },
    onError: (err: any) =>
      toast.error(getErr(err, "Failed to remove team account")),
  });

  return (
    <div className="bg-card border border-border/60 rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-2xl bg-maroon/10 text-maroon shrink-0">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl text-maroon">
            Team &amp; Counselor Accounts
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Grant dashboard access to fellow counselors or administrators.
          </p>
        </div>
      </div>

      {/* Team Table */}
      <div className="border border-border/60 rounded-2xl overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-xs text-muted-foreground text-center">
            Loading team...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-cream/60 border-b border-border/50 text-muted-foreground font-medium">
                <tr>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-4 font-medium text-foreground">
                      {u.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-muted-foreground">
                      {u.email}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-maroon/10 text-maroon">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={async () => {
                          const ok = await confirm({
                            title: "Remove Team Account",
                            description: `Revoke dashboard access for ${u.name} (${u.email})?`,
                            confirmLabel: "Remove Account",
                            tone: "danger",
                          });
                          if (!ok) return;
                          deleteMutation.mutate(u.id);
                        }}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 text-[11px] font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Team Member Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
        className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-border/50"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="rounded-xl border border-input bg-cream px-3.5 py-2 text-xs"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="counselor@anchoredlovecounsel.com"
          className="rounded-xl border border-input bg-cream px-3.5 py-2 text-xs"
        />
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Temporary password (min 8 chars)"
          className="rounded-xl border border-input bg-cream px-3.5 py-2 text-xs"
        />
        <div className="flex gap-2">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as any)}
            className="rounded-xl border border-input bg-cream px-3 py-2 text-xs flex-1"
          >
            <option value="counselor">Counselor</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-maroon text-cream px-4 py-2 text-xs font-medium hover:bg-maroon/90 disabled:opacity-60"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Member
          </button>
        </div>
      </form>
    </div>
  );
}
