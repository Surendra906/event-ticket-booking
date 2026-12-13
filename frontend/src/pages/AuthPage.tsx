import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { btnPrimary, errMsg, inputCls } from '../ui';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';
  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
      <p className="mt-1 text-sm text-slate-500">{isLogin ? 'Log in to book your next event.' : 'Register to start booking tickets.'}</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {!isLogin && (
          <input className={inputCls} placeholder="Full name" value={form.name} onChange={set('name')} required />
        )}
        <input className={inputCls} type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input className={inputCls} type="password" placeholder={isLogin ? 'Password' : 'Password (min 8 characters)'} value={form.password} onChange={set('password')} required />
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button className={`${btnPrimary} w-full`} disabled={busy}>
          {busy ? 'Please wait...' : isLogin ? 'Log in' : 'Register'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        {isLogin ? 'New here? ' : 'Already registered? '}
        <Link className="font-semibold text-indigo-600" to={isLogin ? '/register' : '/login'}>
          {isLogin ? 'Create an account' : 'Log in'}
        </Link>
      </p>
    </div>
  );
}
