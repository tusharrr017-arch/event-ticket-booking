/**
 * Loading placeholders shaped exactly like the real ticket card and booking row
 * (same widths, paddings and line heights), so nothing shifts when data arrives.
 */

export function TicketSkeleton() {
  return (
    <div data-skeleton="ticket" className="flex overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)]">
      <div className="skeleton w-20 shrink-0 rounded-none" />
      <div className="perforation w-3 shrink-0 bg-white" />
      <div className="flex min-w-0 flex-1 flex-col px-4 py-4">
        <div className="flex h-5 items-center"><div className="skeleton h-3 w-16" /></div>
        <div className="mt-0.5 flex h-[22.5px] items-center"><div className="skeleton h-4 w-3/4" /></div>
        <div className="mt-0.5 flex h-5 items-center"><div className="skeleton h-3 w-1/2" /></div>
        <div className="mt-auto flex items-center gap-3 pt-4">
          <div className="flex h-7 items-center"><div className="skeleton h-4 w-14" /></div>
          <div className="ml-auto h-9 w-[70px]" />
        </div>
      </div>
    </div>
  );
}

export function BookingSkeleton() {
  return (
    <div data-skeleton="booking" className="flex overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)]">
      <div className="skeleton w-16 shrink-0 rounded-none" />
      <div className="perforation w-3 shrink-0 bg-white" />
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 md:flex-1">
          <div className="flex h-[22.5px] items-center"><div className="skeleton h-4 w-2/3" /></div>
          <div className="flex h-5 items-center"><div className="skeleton h-3 w-1/2" /></div>
        </div>
        <div>
          <div className="flex h-7 items-center"><div className="skeleton h-4 w-16" /></div>
          <div className="flex h-5 items-center"><div className="skeleton h-3 w-12" /></div>
        </div>
      </div>
    </div>
  );
}

export function AdminRowSkeleton() {
  return (
    <li data-skeleton="admin-row" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 px-5 py-4 md:flex md:items-center md:gap-x-6">
      <span className="skeleton h-10 w-1.5 shrink-0 rounded-full" />
      <div className="min-w-0 md:flex-1">
        <div className="flex h-[22.5px] items-center"><div className="skeleton h-4 w-1/2" /></div>
        <div className="flex h-5 items-center"><div className="skeleton h-3 w-3/4" /></div>
      </div>
      <div>
        <div className="flex h-5 items-center"><div className="skeleton h-3 w-14" /></div>
        <div className="flex h-5 items-center"><div className="skeleton h-3 w-16" /></div>
      </div>
      <div className="col-span-3 h-[34px] md:col-span-1 md:w-[230px]" />
    </li>
  );
}
