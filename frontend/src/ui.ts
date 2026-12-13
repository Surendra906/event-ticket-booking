export const inputCls = 'w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';
export const btnPrimary = 'rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200/60 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500 hover:shadow-lg disabled:cursor-not-allowed disabled:translate-y-0 disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none';
export const btnGhost = 'rounded-xl border border-slate-200 bg-white/90 px-3 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50';
export const btnDanger = 'rounded-xl bg-rose-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-200/70 transition hover:-translate-y-0.5 hover:bg-rose-500 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-50';

export const categoryStyle: Record<string, string> = {
  CONCERT: 'bg-fuchsia-100 text-fuchsia-700',
  CONFERENCE: 'bg-sky-100 text-sky-700',
  SPORTS: 'bg-emerald-100 text-emerald-700',
  THEATRE: 'bg-amber-100 text-amber-700',
};

export const categoryAccent: Record<string, string> = {
  CONCERT: 'border-t-fuchsia-500 hover:shadow-fuchsia-100',
  CONFERENCE: 'border-t-sky-500 hover:shadow-sky-100',
  SPORTS: 'border-t-emerald-500 hover:shadow-emerald-100',
  THEATRE: 'border-t-amber-500 hover:shadow-amber-100',
};

export const money = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
