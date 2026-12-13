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
      <h1 className="text-2xl font-bold text-slate-900">My bookings</h1>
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
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <p className="font-semibold text-slate-900">{b.event.name}</p>
                  <p className="text-sm text-slate-500">{b.event.venue} · {fmtDate(b.event.startsAt)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {b.tickets} × {money(b.unitPrice)} = <span className="font-semibold">{money(b.totalPrice)}</span>
                  </p>
                  <p className="text-xs text-slate-400">Booked {fmtDate(b.bookedAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {b.status}
                  </span>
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
