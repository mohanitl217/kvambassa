import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import { UsersIcon, PlusIcon, TrashIcon, SpinnerIcon } from '../components/Icons.jsx';

export default function Admin() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [pwUser, setPwUser] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const { users } = await api.listUsers();
      setUsers(users);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleActive(u) {
    try {
      await api.updateUser(u.id, { active: !u.active });
      load();
    } catch (err) {
      alert(err.message);
    }
  }
  async function toggleRole(u) {
    try {
      await api.updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' });
      load();
    } catch (err) {
      alert(err.message);
    }
  }
  async function remove(u) {
    if (!confirm(`Delete user "${u.name}"? This cannot be undone.`)) return;
    try {
      await api.deleteUser(u.id);
      load();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <UsersIcon className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">User management</h1>
            <p className="text-xs text-slate-500">Control who can access and upload to the gallery</p>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <PlusIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Add user</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
            <SpinnerIcon className="h-5 w-5" /> Loading users…
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {/* header (desktop) */}
            <div className="hidden grid-cols-12 gap-3 bg-slate-50 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 sm:grid">
              <div className="col-span-5">User</div>
              <div className="col-span-2">Role</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-3 text-right">Actions</div>
            </div>

            {users.map((u) => (
              <div key={u.id} className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-12 sm:items-center">
                <div className="flex items-center gap-3 sm:col-span-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {u.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {u.name} {u.id === me.id && <span className="text-xs font-normal text-slate-400">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-slate-400">{u.email}</p>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <button
                    onClick={() => toggleRole(u)}
                    disabled={u.id === me.id}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition disabled:opacity-50 ${
                      u.role === 'admin'
                        ? 'bg-saffron/20 text-amber-700 hover:bg-saffron/30'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                    title={u.id === me.id ? 'You cannot change your own role' : 'Toggle role'}
                  >
                    {u.role}
                  </button>
                </div>

                <div className="sm:col-span-2">
                  <button
                    onClick={() => toggleActive(u)}
                    disabled={u.id === me.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition disabled:opacity-50 ${
                      u.active
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${u.active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {u.active ? 'Active' : 'Disabled'}
                  </button>
                </div>

                <div className="flex items-center gap-2 sm:col-span-3 sm:justify-end">
                  <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => setPwUser(u)}>
                    Reset password
                  </button>
                  {u.id !== me.id && (
                    <button
                      onClick={() => remove(u)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 transition hover:bg-rose-50"
                      title="Delete user"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}
      {pwUser && (
        <ResetPasswordModal user={pwUser} onClose={() => setPwUser(null)} onDone={() => setPwUser(null)} />
      )}
    </main>
  );
}

function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.createUser(form);
      onCreated?.();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Add user" subtitle="Create a new account" onClose={busy ? undefined : onClose} closeable={!busy}>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Full name</label>
          <input className="input" value={form.name} onChange={update('name')} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
          <input className="input" type="email" value={form.email} onChange={update('email')} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
          <input className="input" type="text" value={form.password} onChange={update('password')} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Role</label>
          <select className="input" value={form.role} onChange={update('role')}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        {error && <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{error}</div>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy && <SpinnerIcon className="h-4 w-4" />}
            Create user
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose, onDone }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.resetPassword(user.id, password);
      onDone?.();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Reset password" subtitle={user.email} onClose={busy ? undefined : onClose} closeable={!busy}>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">New password</label>
          <input
            className="input"
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
        </div>
        {error && <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{error}</div>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy && <SpinnerIcon className="h-4 w-4" />}
            Update password
          </button>
        </div>
      </form>
    </Modal>
  );
}
