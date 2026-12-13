import { useEffect, useState, type ChangeEvent } from 'react';
import { api } from '../api/client';
import { CATEGORIES, type EventItem } from '../api/types';
import BookDialog from '../components/BookDialog';
import { btnGhost, btnPrimary, categoryStyle, errMsg, fmtDate, inputCls, money } from '../ui';

const empty = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

function toQuery(f: typeof empty): string {
  const p = new URLSearchParams();
  if (f.name.trim()) p.set('name', f.name.trim());
  if (f.venue.trim()) p.set('venue', f.venue.trim());
  if (f.category) p.set('category', f.category);
  if (f.from) p.set('from', new Date(`${f.from}T00:00:00`).toISOString());
  if (f.to) p.set('to', new Date(`${f.to}T23:59:59`).toISOString());
  if (f.minPrice) p.set('minPrice', f.minPrice);
  if (f.maxPrice) p.set('maxPrice', f.maxPrice);
  return p.toString();
}

function EventCard({ event, onBook }: { event: EventItem; onBook: () => void }) {
  const started = new Date(event.startsAt) <= new Date();
  const soldOut = event.seatsAvailable === 0;
  const label = started ? 'Started' : soldOut ? 'Sold out' : 'Book';

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="mb-3 flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryStyle[event.category]}`}>
          {event.category}
        </span>
        <span className="text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">Venue: {event.venue}</p>
      <p className="text-sm text-slate-500">Starts: {fmtDate(event.startsAt)}</p>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xl font-bold text-indigo-600">{money(event.price)}</p>
          <p className="text-xs text-slate-500">{soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}</p>
        </div>
        <button className={btnPrimary} disabled={started || soldOut} onClick={onBook}>{label}</button>
      </div>
    </article>
  );
}

export default function EventsPage() {
  const [filters, setFilters] = useState(empty);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [booking, setBooking] = useState<EventItem | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api<{ events: EventItem[] }>(`/events/search?${toQuery(filters)}`);
        if (active) setEvents(res.events);
      } catch (e) {
        if (active) setError(errMsg(e));
      } finally {
        if (active) setLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, reloadKey]);

  const set = (key: keyof typeof empty) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Upcoming events</h1>
      <p className="text-sm text-slate-500">Search, filter and book your seats.</p>

      <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <input className={inputCls} placeholder="Event name" value={filters.name} onChange={set('name')} />
        <input className={inputCls} placeholder="Venue" value={filters.venue} onChange={set('venue')} />
        <select className={inputCls} value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className={btnGhost} onClick={() => setFilters(empty)}>Clear filters</button>
        <label className="text-xs text-slate-500">From <input className={inputCls} type="date" value={filters.from} onChange={set('from')} /></label>
        <label className="text-xs text-slate-500">To <input className={inputCls} type="date" value={filters.to} onChange={set('to')} /></label>
        <label className="text-xs text-slate-500">Min price <input className={inputCls} type="number" min={0} value={filters.minPrice} onChange={set('minPrice')} /></label>
        <label className="text-xs text-slate-500">Max price <input className={inputCls} type="number" min={0} value={filters.maxPrice} onChange={set('maxPrice')} /></label>
      </div>

      {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {loading ? (
        <p className="mt-8 text-center text-slate-400">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="mt-8 text-center text-slate-400">No events match your filters.</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} onBook={() => setBooking(ev)} />
          ))}
        </div>
      )}

      {booking && (
        <BookDialog
          event={booking}
          onClose={() => setBooking(null)}
          onBooked={(message) => {
            setBooking(null);
            setNotice(message);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
