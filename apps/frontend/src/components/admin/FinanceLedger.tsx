import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Download } from "lucide-react";
import { format } from "date-fns";

export interface LedgerEntry {
  id: string;
  date: string;
  type: "booking" | "donation" | "expense";
  direction: "inflow" | "outflow";
  party: string;
  description: string;
  method: string;
  reference: string;
  status: "approved" | "pending" | "rejected" | "refunded";
  amount: number;
}

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (v: string | number) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function FinanceLedger({ entries }: { entries: LedgerEntry[] }) {
  const [filter, setFilter] = useState<"all" | "booking" | "donation" | "expense" | "pending">("all");

  const filtered = useMemo(
    () =>
      entries.filter((e) => {
        if (filter === "all") return true;
        if (filter === "pending") return e.status === "pending";
        return e.type === filter;
      }),
    [entries, filter],
  );

  const summary = useMemo(() => {
    const approvedIn = entries
      .filter((e) => e.direction === "inflow" && e.status === "approved")
      .reduce((s, e) => s + e.amount, 0);
    const pendingIn = entries
      .filter((e) => e.direction === "inflow" && e.status === "pending")
      .reduce((s, e) => s + e.amount, 0);
    const out = entries
      .filter((e) => e.direction === "outflow")
      .reduce((s, e) => s + e.amount, 0);
    return { approvedIn, pendingIn, out, net: approvedIn - out };
  }, [entries]);

  const handleExport = () => {
    exportCsv(
      `anchored-love-ledger-${format(new Date(), "yyyy-MM-dd")}.csv`,
      ["Date", "Type", "Direction", "Party", "Description", "Method", "Reference", "Status", "Amount (NGN)"],
      filtered.map((e) => [
        e.date,
        e.type,
        e.direction,
        e.party,
        e.description,
        e.method,
        e.reference,
        e.status,
        e.direction === "outflow" ? -e.amount : e.amount,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-card border border-border/70 p-5">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Approved Inflow
          </div>
          <div className="text-2xl font-display text-emerald-700 mt-1">
            ₦{summary.approvedIn.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-card border border-border/70 p-5">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Pending Transfers
          </div>
          <div className="text-2xl font-display text-amber-700 mt-1">
            ₦{summary.pendingIn.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-card border border-border/70 p-5">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Project Outflow
          </div>
          <div className="text-2xl font-display text-ember mt-1">
            ₦{summary.out.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-maroon text-cream p-5">
          <div className="text-[11px] uppercase tracking-wider text-cream/75">
            Net Verified Position
          </div>
          <div className="text-2xl font-display mt-1">
            ₦{summary.net.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "All Transactions" },
              { id: "pending", label: "Pending Approval" },
              { id: "booking", label: "Bookings" },
              { id: "donation", label: "Donations" },
              { id: "expense", label: "Expenses" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                filter === f.id
                  ? "bg-maroon text-cream"
                  : "bg-card border border-border/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium hover:bg-cream transition disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="rounded-2xl bg-card border border-border/70 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">
            No transactions match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Date</th>
                  <th className="px-5 py-3.5 font-medium">Type</th>
                  <th className="px-5 py-3.5 font-medium">Party & Description</th>
                  <th className="px-5 py-3.5 font-medium">Method / Ref</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-cream/30 transition">
                    <td className="px-5 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      {e.date}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs font-medium capitalize">
                        {e.direction === "inflow" ? (
                          <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5 text-ember" />
                        )}
                        {e.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-foreground text-xs">
                        {e.party}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {e.description}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      <div className="capitalize">{e.method.replace("_", " ")}</div>
                      <div className="font-mono text-[10px]">{e.reference}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          e.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : e.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-semibold whitespace-nowrap ${
                        e.direction === "outflow"
                          ? "text-ember"
                          : "text-emerald-700"
                      }`}
                    >
                      {e.direction === "outflow" ? "-" : "+"}₦
                      {e.amount.toLocaleString()}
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
