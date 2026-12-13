import { ReactNode } from 'react';

/** Shared shell for the login and register screens. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_#78350f40,_transparent_60%)] px-4">
      <div className="w-full max-w-sm">
        <p className="mb-8 text-center font-display text-3xl font-bold tracking-tight text-amber-400">
          show<span className="text-slate-100">time</span>
        </p>
        <div className="card shadow-2xl shadow-black/40">
          <h1 className="font-display text-xl font-bold text-slate-100">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
      {message}
    </p>
  );
}
