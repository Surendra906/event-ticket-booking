import { useState } from 'react';
import { api } from '../api/client';
import type { EventItem } from '../api/types';
import { btnGhost, btnPrimary, errMsg, fmtDate, money } from '../ui';

interface Props {
  event: EventItem;
  onClose: () => void;
  onBooked: (message: string) => void;
}

export default function BookDialog({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const clamp = (n: number) => Math.max(1, Math.min(event.seatsAvailable, Math.floor(n) || 1));

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await api(`/events/${event.id}/book`, { method: 'POST', body: { tickets } });
      onBooked(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}`);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>
        <p className="text-sm text-slate-500">{event.venue} · {fmtDate(event.startsAt)}</p>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-medium">Tickets</span>
          <div className="flex items-center gap-2">
            <button className={btnGhost} onClick={() => setTickets(clamp(tickets - 1))} disabled={tickets <= 1}>-</button>
            <input className="w-14 rounded-lg border border-slate-300 py-2 text-center text-sm" type="number" min={1} max={event.seatsAvailable} value={tickets} onChange={(e) => setTickets(clamp(Number(e.target.value)))} />
            <button className={btnGhost} onClick={() => setTickets(clamp(tickets + 1))} disabled={tickets >= event.seatsAvailable}>+</button>
          </div>
        </div>
        <p className="mt-1 text-right text-xs text-slate-400">{event.seatsAvailable} seats left</p>
        <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="text-sm text-slate-500">Total</span>
          <span className="text-lg font-bold text-indigo-600">{money(event.price * tickets)}</span>
        </div>
        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={confirm} disabled={busy}>
            {busy ? 'Booking...' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
