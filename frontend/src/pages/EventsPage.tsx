import { useEffect, useState, type ChangeEvent } from 'react';
import { api } from '../api/client';
import { CATEGORIES, type EventItem } from '../api/types';
import BookDialog from '../components/BookDialog';
import { btnGhost, btnPrimary, categoryAccent, categoryStyle, errMsg, fmtDate, inputCls, money } from '../ui';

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
    <article className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 border-t-4 bg-white/90 p-5 shadow-md shadow-slate-200/50 backdrop-blur transition duration-200 hover:-translate-y-1 hover:shadow-xl ${categoryAccent[event.category]}`}>
      <div className="mb-3 flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryStyle[event.category]}`}>
          {event.category}
        </span>
        <span className="text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="text-lg font-bold tracking-tight text-slate-900">{event.name}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 text-slate-400"><path d="M10 17s5-4.2 5-9a5 5 0 1 0-10 0c0 4.8 5 9 5 9Z" stroke="currentColor" strokeWidth="1.5" /><circle cx="10" cy="8" r="1.7" stroke="currentColor" strokeWidth="1.5" /></svg>
        {event.venue}
      </p>
      <p className="flex items-center gap-1.5 text-sm text-slate-500">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 text-slate-400"><circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" /><path d="M10 6v4l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        {fmtDate(event.startsAt)}
      </p>
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500">Seat availability</span>
          <span className={soldOut ? 'font-semibold text-rose-600' : 'font-semibold text-emerald-700'}>
            {soldOut ? 'Sold out' : `${event.seatsAvailable} remaining`}
          </span>
        </div>
        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full transition-all ${soldOut ? 'w-0 bg-rose-400' : 'w-full bg-gradient-to-r from-emerald-400 to-teal-500'}`} />
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xl font-extrabold tracking-tight text-indigo-700">{money(event.price)}</p>
          <p className="text-xs text-slate-500">per ticket</p>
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
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 px-6 py-7 text-white shadow-xl shadow-indigo-200/60 sm:px-9 sm:py-8">
        <div aria-hidden="true" className="absolute -right-10 -top-20 size-64 rounded-full bg-indigo-400/20 blur-3xl" />
        <div aria-hidden="true" className="absolute bottom-0 right-1/4 size-36 rounded-full bg-fuchsia-400/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-100">
            <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_2px_rgba(110,231,183,0.5)]" />
            Make your next memory
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Discover &amp; Book Live Events</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">Find your next unforgettable night out, from live music to theatre and more.</p>
        </div>
      </section>

      <div className="mt-5 grid gap-3 rounded-2xl border border-white/80 bg-white/80 p-4 shadow-lg shadow-slate-200/60 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative block">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"><circle cx="8.8" cy="8.8" r="5.6" stroke="currentColor" strokeWidth="1.6" /><path d="m13 13 3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input className={`${inputCls} pl-9`} aria-label="Event name" placeholder="Search events" value={filters.name} onChange={set('name')} />
        </label>
        <label className="relative block">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"><path d="M10 17s5-4.2 5-9a5 5 0 1 0-10 0c0 4.8 5 9 5 9Z" stroke="currentColor" strokeWidth="1.5" /><circle cx="10" cy="8" r="1.7" stroke="currentColor" strokeWidth="1.5" /></svg>
          <input className={`${inputCls} pl-9`} aria-label="Venue" placeholder="Venue" value={filters.venue} onChange={set('venue')} />
        </label>
        <select className={inputCls} aria-label="Category" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className={btnGhost} onClick={() => setFilters(empty)}>Clear filters</button>
        <label className="text-xs font-semibold text-slate-500">From <input className={`${inputCls} mt-1`} type="date" value={filters.from} onChange={set('from')} /></label>
        <label className="text-xs font-semibold text-slate-500">To <input className={`${inputCls} mt-1`} type="date" value={filters.to} onChange={set('to')} /></label>
        <label className="text-xs font-semibold text-slate-500">Min price <input className={`${inputCls} mt-1`} type="number" min={0} value={filters.minPrice} onChange={set('minPrice')} /></label>
        <label className="text-xs font-semibold text-slate-500">Max price <input className={`${inputCls} mt-1`} type="number" min={0} value={filters.maxPrice} onChange={set('maxPrice')} /></label>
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
