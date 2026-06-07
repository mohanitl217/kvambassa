import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { SpinnerIcon } from '../components/Icons.jsx';

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-200/50 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-amber-200/40 blur-3xl" />
      </div>

      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-700 shadow-lg shadow-brand-900/20">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none">
              <path d="M4 17l5-6 3 3.5L15 11l5 6z" stroke="#ff9933" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="8" cy="8" r="2" fill="#fff" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Kendriya Vidyalaya Ambassa</h1>
          <p className="mt-1 text-sm text-slate-500">Photo &amp; Video Gallery</p>
        </div>

        <div className="card p-6 sm:p-7">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError('');
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === m ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={update('name')}
                  placeholder="Your name"
                  required
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
              <input
                className="input"
                type="password"
                value={form.password}
                onChange={update('password')}
                placeholder="••••••••"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-100">
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>
              {busy && <SpinnerIcon className="h-4 w-4" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          A space to preserve and share our school memories.
        </p>
      </div>
    </div>
  );
}
