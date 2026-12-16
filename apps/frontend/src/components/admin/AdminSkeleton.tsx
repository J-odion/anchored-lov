export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row animate-pulse">
      {/* Mobile Header Skeleton */}
      <div className="lg:hidden h-12 bg-[#111] px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/15" />
          <div className="w-28 h-4 rounded bg-white/15" />
        </div>
        <div className="w-6 h-6 rounded bg-white/15" />
      </div>

      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden lg:flex w-[240px] bg-[#111] border-r border-[#222] flex-col shrink-0 p-5 gap-6">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-white/15" />
            <div className="w-28 h-4 rounded bg-white/20" />
          </div>
          <div className="w-36 h-3 rounded bg-white/10" />
          <div className="w-20 h-4 rounded bg-white/10" />
        </div>
        <div className="space-y-2 flex-1">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-8 rounded-md bg-white/8" />
          ))}
        </div>
        <div className="space-y-2 pt-3 border-t border-[#222]">
          <div className="h-8 rounded-md bg-white/8" />
          <div className="h-8 rounded-md bg-white/8" />
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 bg-[#FAFAFA] p-4 sm:p-6 lg:p-8">
        <div className="max-w-[1240px] mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="space-y-2">
              <div className="h-7 w-36 rounded-md bg-slate-200" />
              <div className="h-3.5 w-64 rounded bg-slate-200/80" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-24 rounded-lg bg-slate-200" />
              <div className="h-8 w-20 rounded-lg bg-slate-200" />
            </div>
          </div>

          {/* 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-3 w-24 rounded bg-slate-200" />
                  <div className="h-4 w-8 rounded bg-slate-100" />
                </div>
                <div className="h-7 w-32 rounded bg-slate-200" />
                <div className="h-3 w-40 rounded bg-slate-100" />
              </div>
            ))}
          </div>

          {/* Table Skeleton 1 */}
          <TableSkeleton rows={5} />

          {/* Table Skeleton 2 */}
          <TableSkeleton rows={4} />
        </div>
      </main>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
        <div className="h-4 w-44 rounded bg-slate-200" />
        <div className="h-4 w-24 rounded bg-slate-200/80" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-36 rounded bg-slate-200" />
              <div className="h-2.5 w-48 rounded bg-slate-100" />
            </div>
            <div className="hidden sm:block h-3.5 w-28 rounded bg-slate-100" />
            <div className="h-5 w-16 rounded-full bg-slate-200/80" />
            <div className="h-6 w-20 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] animate-pulse">
      <div className="bg-white border-b border-slate-200 h-14 px-6 flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-slate-200" />
        <div className="flex gap-2">
          <div className="h-7 w-16 rounded-lg bg-slate-200" />
          <div className="h-7 w-24 rounded-lg bg-slate-200" />
        </div>
      </div>
      <div className="max-w-[1240px] mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="h-3.5 w-48 rounded bg-slate-100" />
            <div className="h-3.5 w-36 rounded bg-slate-100" />
            <div className="h-3.5 w-32 rounded bg-slate-100" />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-14 rounded-lg bg-slate-100" />
            <div className="h-14 rounded-lg bg-slate-100" />
          </div>
        </div>
        <div className="lg:col-span-2 space-y-6">
          <TableSkeleton rows={3} />
          <TableSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
}
