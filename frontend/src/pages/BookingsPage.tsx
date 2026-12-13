import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Booking } from '../api/types';
import { btnDanger, errMsg, fmtDate, money } from '../ui';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api<{ bookings: Booking[] }>('/bookings/me')
      .then((res) => active && setBookings(res.bookings))
      .catch((e) => active && setError(errMsg(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.event.name}?`)) return;
    setBusyId(b.id);
    setError('');
    try {
      await api(`/bookings/${b.id}/cancel`, { method: 'POST' });
      setNotice('Booking cancelled. Your seats were released.');
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Your plans, all in one place</span>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500">Your confirmed tickets and event details.</p>
      </div>
      {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="mt-8 text-center text-slate-400">Loading...</p>
      ) : bookings.length === 0 ? (
        <p className="mt-8 text-center text-slate-400">You have no bookings yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {bookings.map((b) => {
            const canCancel = b.status === 'CONFIRMED' && new Date(b.event.startsAt) > new Date();
            return (
              <li key={b.id} className="relative flex flex-wrap items-stretch justify-between gap-4 overflow-hidden rounded-2xl border border-white bg-white/90 shadow-lg shadow-slate-200/50 transition hover:-translate-y-0.5 hover:shadow-xl">
                <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-indigo-500 to-violet-500" />
                <div className="min-w-0 flex-1 p-5 pl-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold tracking-tight text-slate-900">{b.event.name}</p>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${b.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {b.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{b.event.venue} · {fmtDate(b.event.startsAt)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {b.tickets} × {money(b.unitPrice)} = <span className="font-semibold">{money(b.totalPrice)}</span>
                  </p>
                  <p className="text-xs text-slate-400">Booked {fmtDate(b.bookedAt)}</p>
                </div>
                <div className="flex items-center gap-3 border-l border-dashed border-slate-200 px-5 py-4 max-sm:w-full max-sm:border-l-0 max-sm:border-t">
                  {canCancel && (
                    <button className={btnDanger} disabled={busyId === b.id} onClick={() => cancel(b)}>
                      {busyId === b.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
