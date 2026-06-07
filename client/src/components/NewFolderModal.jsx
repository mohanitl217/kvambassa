import { useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../lib/api.js';
import { SpinnerIcon, FolderIcon } from './Icons.jsx';

export default function NewFolderModal({ parentId, levelLabel, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isYear = levelLabel === 'year';

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api.createFolder(name.trim(), parentId);
      onCreated?.();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`New ${levelLabel}`}
      subtitle={`This creates a folder in Google Drive`}
      onClose={busy ? undefined : onClose}
      closeable={!busy}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-brand-700">
          <FolderIcon className="h-6 w-6 shrink-0" />
          <p className="text-xs">
            {levelLabel === 'occasion' && 'Create a new occasion (e.g. "Annual Day", "Sports Meet").'}
            {levelLabel === 'year' && 'Create a year folder inside this occasion (e.g. "2025").'}
            {levelLabel === 'sub-folder' && 'Create a sub-folder (e.g. "Cultural", "Prize Distribution").'}
            {levelLabel === 'folder' && 'Create a sub-folder here.'}
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            {levelLabel.charAt(0).toUpperCase() + levelLabel.slice(1)} name
          </label>
          <input
            autoFocus
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isYear ? '2025' : `Enter ${levelLabel} name`}
            inputMode={isYear ? 'numeric' : 'text'}
            required
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{error}</div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy || !name.trim()}>
            {busy && <SpinnerIcon className="h-4 w-4" />}
            Create
          </button>
        </div>
      </form>
    </Modal>
  );
}
