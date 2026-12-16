import { useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";

interface ParsedRow {
  email: string;
  name?: string;
  phone?: string;
  location?: string;
}

function parseCsvText(text: string): ParsedRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line: string) => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, ""),
  );
  const emailIdx = headers.findIndex((h) => h.includes("email"));
  if (emailIdx === -1) return [];

  const nameIdx = headers.findIndex((h) => h === "name" || h === "fullname");
  const firstIdx = headers.findIndex((h) => h === "firstname");
  const lastIdx = headers.findIndex((h) => h === "lastname");
  const phoneIdx = headers.findIndex((h) => h.includes("phone"));
  const locIdx = headers.findIndex(
    (h) => h.includes("location") || h.includes("city"),
  );

  const rows: ParsedRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const email = cols[emailIdx]?.trim();
    if (!email || !email.includes("@")) continue;
    const name =
      nameIdx >= 0
        ? cols[nameIdx]
        : [firstIdx >= 0 ? cols[firstIdx] : "", lastIdx >= 0 ? cols[lastIdx] : ""]
            .filter(Boolean)
            .join(" ");
    rows.push({
      email,
      name: name || undefined,
      phone: phoneIdx >= 0 ? cols[phoneIdx] || undefined : undefined,
      location: locIdx >= 0 ? cols[locIdx] || undefined : undefined,
    });
  }
  return rows;
}

export function CsvImportModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [tag, setTag] = useState("");
  const [markAsSubscriber, setMarkAsSubscriber] = useState(true);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.length === 0) {
      toast.error(
        'Could not find valid rows. Ensure your CSV has an "email" header column.',
      );
      setRows([]);
      return;
    }
    setRows(parsed);
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    setImporting(true);
    try {
      const res = await adminApi.post("/crm/contacts/import", {
        contacts: rows,
        tag: tag.trim() || undefined,
        markAsSubscriber,
      });
      toast.success(
        `Import complete — Added: ${res.data.added}, Updated: ${res.data.updated}, Skipped: ${res.data.skipped}`,
      );
      setRows([]);
      setTag("");
      onImported();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to import contacts");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-maroon" />
            <h3 className="text-sm font-bold text-slate-900 font-sans">
              Import Contacts via CSV
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-500">
            Upload a <code>.csv</code> file with columns:{" "}
            <code>email, name, phone, location</code> (or{" "}
            <code>firstName, lastName</code>).
          </p>

          <div>
            <label className="font-medium text-slate-700 block mb-1">
              CSV File
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFile}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 block mb-1">
                Tag (optional)
              </label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="e.g. newsletter, workshop"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={markAsSubscriber}
                  onChange={(e) => setMarkAsSubscriber(e.target.checked)}
                />
                Subscribe to newsletter
              </label>
            </div>
          </div>

          {rows.length > 0 && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-800">
              Ready to import <strong>{rows.length}</strong> contact(s). Preview:{" "}
              <span className="font-mono">{rows[0].email}</span>
              {rows.length > 1 ? ` and ${rows.length - 1} more` : ""}.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={rows.length === 0 || importing}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-maroon hover:bg-maroon/90 text-white px-4 py-2 text-xs font-medium disabled:opacity-50"
            >
              {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {importing ? "Importing..." : `Import ${rows.length} Contact(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
