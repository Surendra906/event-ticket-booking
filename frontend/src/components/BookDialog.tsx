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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl shadow-slate-950/30" onClick={(e) => e.stopPropagation()}>
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 px-6 py-6 text-white">
          <div aria-hidden="true" className="absolute -right-7 -top-12 size-40 rounded-full bg-indigo-400/20 blur-2xl" />
          <div className="relative">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200">Your event pass</span>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight">{event.name}</h2>
            <p className="mt-1 text-sm text-indigo-100/80">{event.venue} · {fmtDate(event.startsAt)}</p>
          </div>
        </div>
        <div className="relative px-6 py-5">
          <div aria-hidden="true" className="absolute -left-2 top-0 size-4 -translate-y-1/2 rounded-full bg-slate-100" />
          <div aria-hidden="true" className="absolute -right-2 top-0 size-4 -translate-y-1/2 rounded-full bg-slate-100" />
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-800">Tickets</p>
              <p className="mt-1 text-xs text-slate-500">{money(event.price)} each</p>
            </div>
            <div className="flex items-center gap-2">
              <button aria-label="Decrease ticket count" className={`${btnGhost} grid size-10 place-items-center p-0 text-lg`} onClick={() => setTickets(clamp(tickets - 1))} disabled={tickets <= 1}>−</button>
              <input aria-label="Ticket count" className="h-10 w-14 rounded-xl border border-slate-200 bg-slate-50 text-center text-sm font-bold text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="number" min={1} max={event.seatsAvailable} value={tickets} onChange={(e) => setTickets(clamp(Number(e.target.value)))} />
              <button aria-label="Increase ticket count" className={`${btnGhost} grid size-10 place-items-center p-0 text-lg`} onClick={() => setTickets(clamp(tickets + 1))} disabled={tickets >= event.seatsAvailable}>+</button>
            </div>
          </div>
          <p className="mt-2 text-right text-xs text-slate-400">{event.seatsAvailable} seats left</p>
          <div className="my-4 border-t border-dashed border-slate-200" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Ticket price</span>
            <span className="font-medium text-slate-700">{money(event.price)} × {tickets}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800">Total</span>
            <span className="text-xl font-extrabold tracking-tight text-indigo-700">{money(event.price * tickets)}</span>
          </div>
        </div>
        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={confirm} disabled={busy}>
            {busy ? 'Booking...' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
