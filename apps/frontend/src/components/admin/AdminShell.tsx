import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  CheckSquare,
  ExternalLink,
  FileText,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Send,
  Settings,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

export type AdminSection =
  | "dashboard"
  | "approvals"
  | "pipeline"
  | "clients"
  | "leads"
  | "sessions"
  | "campaigns"
  | "forms"
  | "projects"
  | "subscribers"
  | "activities"
  | "finance"
  | "settings";

export const SECTION_LABELS: Record<AdminSection, string> = {
  dashboard: "Dashboard",
  approvals: "Approvals",
  pipeline: "Pipeline",
  clients: "Clients & Bookings",
  leads: "Leads & Inquiries",
  sessions: "Sessions",
  campaigns: "Email Campaigns",
  forms: "Intake Forms",
  projects: "Projects & Causes",
  subscribers: "Subscribers",
  activities: "Activity Log",
  finance: "Payments & Ledger",
  settings: "Settings",
};

interface AdminShellProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  counts: {
    approvals: number;
    clients: number;
    leads: number;
    sessions: number;
    subscribers: number;
    projects: number;
  };
  adminEmail?: string;
  paymentMode: "bank_transfer" | "paystack";
  onLogout: () => void;
  children: ReactNode;
}

export function AdminShell({
  activeSection,
  onSelectSection,
  counts,
  adminEmail,
  paymentMode,
  onLogout,
  children,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: {
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeTone?: "alert" | "neutral";
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "approvals",
      label: "Approvals",
      icon: CheckSquare,
      badge: counts.approvals,
      badgeTone: counts.approvals > 0 ? "alert" : "neutral",
    },
    { id: "pipeline", label: "Pipeline", icon: Kanban },
    {
      id: "clients",
      label: "Clients & Bookings",
      icon: UserCheck,
      badge: counts.clients,
    },
    {
      id: "leads",
      label: "Leads & Inquiries",
      icon: Users,
      badge: counts.leads,
    },
    {
      id: "sessions",
      label: "Sessions",
      icon: CalendarDays,
      badge: counts.sessions,
    },
    { id: "campaigns", label: "Email Campaigns", icon: Send },
    { id: "forms", label: "Intake Forms", icon: FileText },
    {
      id: "projects",
      label: "Projects & Causes",
      icon: FolderKanban,
      badge: counts.projects,
    },
    {
      id: "subscribers",
      label: "Subscribers",
      icon: Mail,
      badge: counts.subscribers,
    },
    { id: "activities", label: "Activity Log", icon: Activity },
    { id: "finance", label: "Payments & Ledger", icon: Wallet },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleSelect = (id: AdminSection) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row text-[#111]">
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#111] text-white border-b border-[#222] sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-md bg-maroon flex items-center justify-center shrink-0 text-[11px] font-bold text-white">
            AL
          </div>
          <span className="font-semibold text-sm tracking-tight truncate">
            Anchored Love
          </span>
          <span className="text-[11px] bg-[#222] text-slate-300 px-2 py-0.5 rounded-full font-medium shrink-0">
            {SECTION_LABELS[activeSection]}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-md hover:bg-[#222] text-slate-300 hover:text-white transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[270px] bg-[#111] text-[#8f8f8f] border-r border-[#222] flex flex-col shrink-0 transition-transform duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:w-[240px] ${
          mobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex items-start justify-between border-b border-[#222] lg:border-b-0">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => handleSelect("dashboard")}
              className="flex items-center gap-2.5 mb-1.5 text-left"
            >
              <div className="w-6 h-6 rounded-md bg-maroon flex items-center justify-center shrink-0 text-[11px] font-bold text-white">
                AL
              </div>
              <span className="font-semibold text-white tracking-tight text-base">
                Anchored Love
              </span>
            </button>
            <div className="text-[11px] font-mono text-zinc-400 truncate">
              {adminEmail || "admin@anchoredlovecounsel.com"}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#1b1b1b] border border-[#2a2a2a] text-[10px] font-medium text-zinc-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {paymentMode === "bank_transfer" ? "GTB Transfer" : "Paystack"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-md hover:bg-[#222] text-zinc-400 hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-[13px] font-medium transition-all ${
                  isActive
                    ? "bg-[#222] text-white shadow-sm font-semibold"
                    : "hover:text-white hover:bg-[#1a1a1a]"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className="w-4 h-4 shrink-0"
                    strokeWidth={isActive ? 2.25 : 1.9}
                  />
                  <span className="truncate">{tab.label}</span>
                </span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold leading-none shrink-0 ${
                      tab.badgeTone === "alert"
                        ? "bg-amber-500 text-black"
                        : isActive
                          ? "bg-white/15 text-white"
                          : "bg-[#222] text-zinc-400"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#222] space-y-1">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium hover:text-white hover:bg-[#1a1a1a] transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Live Site
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium hover:text-white hover:bg-[#1a1a1a] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto bg-[#FAFAFA]">
        <div className="max-w-[1240px] mx-auto p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
