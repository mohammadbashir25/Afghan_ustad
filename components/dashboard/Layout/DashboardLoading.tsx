export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading dashboard page"
      className="space-y-6"
    >
      <span className="sr-only">Loading dashboard page…</span>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-6 w-44 rounded-md bg-[#E6ECE9] motion-safe:animate-pulse motion-reduce:animate-none" />
        <div className="h-4 w-72 max-w-full rounded-md bg-[#EDF1EF] motion-safe:animate-pulse motion-reduce:animate-none" />
      </div>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-28 rounded-xl border border-[#DCE7E2] bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-[#EDF1EF] motion-safe:animate-pulse motion-reduce:animate-none" />
            <div className="mt-4 h-7 w-16 rounded bg-[#E6ECE9] motion-safe:animate-pulse motion-reduce:animate-none" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="overflow-hidden rounded-xl border border-[#DCE7E2] bg-white">
        <div className="border-b border-[#DCE7E2] px-5 py-4">
          <div className="h-4 w-36 rounded bg-[#E6ECE9] motion-safe:animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="space-y-4 p-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex gap-4">
              <div className="h-4 flex-1 rounded bg-[#EDF1EF] motion-safe:animate-pulse motion-reduce:animate-none" />
              <div className="h-4 w-24 rounded bg-[#EDF1EF] motion-safe:animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
