import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../api/client';
import { CATEGORIES, type Category, type EventItem } from '../api/types';
import { btnDanger, btnGhost, btnPrimary, errMsg, fmtDate, inputCls, money } from '../ui';

interface FormState {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: string;
  seatsAvailable: string;
}

const blank: FormState = { code: '', name: '', venue: '', category: 'CONCERT', startsAt: '', price: '', seatsAvailable: '' };

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-xs font-semibold text-slate-600">
    {label}
    <div className="mt-1">{children}</div>
  </label>
);

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let active = true;
    api<{ events: EventItem[] }>('/events')
      .then((res) => active && setEvents(res.events))
      .catch((e) => active && setError(errMsg(e)));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const field = (key: keyof FormState) => ({
    value: form?.[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => (f ? { ...f, [key]: e.target.value } : f)),
  });

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setForm({
      code: ev.code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      startsAt: toLocalInput(ev.startsAt),
      price: String(ev.price),
      seatsAvailable: String(ev.seatsAvailable),
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError('');
    setNotice('');
    try {
      const base = {
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
      };
      if (editingId) await api(`/events/${editingId}`, { method: 'PUT', body: base });
      else await api('/events', { method: 'POST', body: { ...base, seatsAvailable: Number(form.seatsAvailable) } });
      setNotice(editingId ? 'Event updated.' : 'Event created.');
      setForm(null);
      setEditingId(null);
      reload();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  async function remove(ev: EventItem) {
    if (!window.confirm(`Delete "${ev.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api(`/events/${ev.id}`, { method: 'DELETE' });
      setNotice('Event deleted.');
      reload();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  async function addSeats(ev: EventItem) {
    setError('');
    setNotice('');
    try {
      await api(`/events/${ev.id}/add-seats`, { method: 'POST', body: { seats: Number(seatInputs[ev.id]) } });
      setSeatInputs((s) => ({ ...s, [ev.id]: '' }));
      setNotice(`Seats added to ${ev.name}.`);
      reload();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 px-6 py-6 text-white shadow-xl shadow-indigo-200/50 sm:px-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-200">Workspace</span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Manage events</h1>
          <p className="mt-1 text-sm text-indigo-100/75">Create and keep your event listings up to date.</p>
        </div>
        <button className={btnPrimary} onClick={() => { setEditingId(null); setForm(blank); }}>
          + New event
        </button>
      </div>

      {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {form && (
        <form onSubmit={submit} className="mt-5 grid gap-4 rounded-2xl border border-white bg-white/90 p-5 shadow-lg shadow-slate-200/50 backdrop-blur sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Event code"><input className={inputCls} required {...field('code')} /></Field>
          <Field label="Name"><input className={inputCls} required {...field('name')} /></Field>
          <Field label="Venue"><input className={inputCls} required {...field('venue')} /></Field>
          <Field label="Category">
            <select className={inputCls} {...field('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Date and time"><input className={inputCls} type="datetime-local" required {...field('startsAt')} /></Field>
          <Field label="Ticket price"><input className={inputCls} type="number" min={0} step="0.01" required {...field('price')} /></Field>
          {!editingId && (
            <Field label="Seats available"><input className={inputCls} type="number" min={0} step={1} required {...field('seatsAvailable')} /></Field>
          )}
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button className={btnPrimary}>{editingId ? 'Save changes' : 'Create event'}</button>
            <button type="button" className={btnGhost} onClick={() => { setForm(null); setEditingId(null); }}>Cancel</button>
          </div>
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {events.map((ev) => (
          <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/40 transition hover:-translate-y-0.5 hover:shadow-xl">
            <div>
              <p className="font-semibold text-slate-900">{ev.name} <span className="text-xs font-normal text-slate-400">{ev.code}</span></p>
              <p className="text-sm text-slate-500">{ev.venue} · {fmtDate(ev.startsAt)} · {money(ev.price)}</p>
              <p className="text-sm text-slate-600">{ev.seatsAvailable} seats available</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input className="w-20 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="number" min={1} placeholder="Seats" value={seatInputs[ev.id] ?? ''} onChange={(e) => setSeatInputs((s) => ({ ...s, [ev.id]: e.target.value }))} />
              <button className={btnGhost} disabled={!seatInputs[ev.id]} onClick={() => addSeats(ev)}>Add seats</button>
              <button className={btnGhost} onClick={() => startEdit(ev)}>Edit</button>
              <button className={btnDanger} onClick={() => remove(ev)}>Delete</button>
            </div>
          </li>
        ))}
        {events.length === 0 && <p className="text-center text-slate-400">No upcoming events yet.</p>}
      </ul>
    </div>
  );
}
