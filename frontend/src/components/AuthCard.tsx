import { ReactNode } from 'react';

/** Shared shell for the login and register screens: a ticket-stub wordmark beside the form. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between border-r border-line bg-white p-10 text-ink md:flex">
        <p className="font-display text-2xl font-extrabold tracking-tight">showtime</p>
        <div>
          <p className="font-display text-6xl font-extrabold leading-[0.95] tracking-tight">
            Gigs, games, talks and plays.
          </p>
          <p className="mt-5 max-w-sm text-muted">
            Find what's on near you and book seats in a few taps.
          </p>
        </div>
        <p className="text-sm text-muted">Concerts, conferences, sports and theatre.</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <p className="mb-10 font-display text-2xl font-extrabold tracking-tight md:hidden">showtime</p>
          <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mb-8 mt-2 text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border-l-4 border-ink bg-white px-3 py-2 text-sm text-ink shadow-[0_1px_0_#E6E3EC]">
      {message}
    </p>
  );
}
