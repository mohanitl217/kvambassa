import { useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { uploadFiles } from '../lib/api.js';
import { UploadIcon, ImageIcon, VideoIcon, CloseIcon, SpinnerIcon, PlusIcon } from './Icons.jsx';

function humanSize(bytes) {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

export default function UploadModal({ parentId, locationLabel, onClose, onDone }) {
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | uploading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function addFiles(list) {
    const incoming = Array.from(list).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => f.name + f.size));
      return [...prev, ...incoming.filter((f) => !seen.has(f.name + f.size))];
    });
  }

  function removeFile(idx) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  const totalSize = files.reduce((s, f) => s + f.size, 0);

  async function startUpload() {
    if (!files.length) return;
    setStatus('uploading');
    setProgress(0);
    setError('');
    try {
      const res = await uploadFiles({
        files,
        parentId,
        onProgress: setProgress,
      });
      setResult(res);
      setStatus('done');
      // Brief pause so the user sees 100% / success state
      setTimeout(() => onDone?.(), 1200);
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  const uploading = status === 'uploading';

  return (
    <Modal
      title="Upload photos & videos"
      subtitle={`Destination: ${locationLabel}`}
      onClose={uploading ? undefined : onClose}
      closeable={!uploading}
    >
      {status === 'done' ? (
        <SuccessView result={result} />
      ) : (
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            onClick={() => !uploading && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (!uploading) addFiles(e.dataTransfer.files);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
              dragOver ? 'border-brand-400 bg-brand-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
            } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-100 text-brand-600">
              <UploadIcon className="h-6 w-6" />
            </span>
            <p className="text-sm font-semibold text-slate-700">
              Tap to choose, or drag &amp; drop
            </p>
            <p className="text-xs text-slate-400">Images and videos &middot; up to 2 GB each</p>
            <input
              ref={inputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {/* Selected files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {files.length} file{files.length > 1 ? 's' : ''} &middot; {humanSize(totalSize)}
                </p>
                {!uploading && (
                  <button
                    className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    onClick={() => inputRef.current?.click()}
                  >
                    <PlusIcon className="h-3.5 w-3.5" /> Add more
                  </button>
                )}
              </div>
              <ul className="max-h-44 space-y-1.5 overflow-auto pr-1">
                {files.map((f, i) => (
                  <li
                    key={f.name + f.size}
                    className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-100"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand-500 ring-1 ring-slate-100">
                      {f.type.startsWith('video/') ? (
                        <VideoIcon className="h-4 w-4" />
                      ) : (
                        <ImageIcon className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-slate-700">{f.name}</span>
                      <span className="block text-[11px] text-slate-400">{humanSize(f.size)}</span>
                    </span>
                    {!uploading && (
                      <button
                        onClick={() => removeFile(i)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
                      >
                        <CloseIcon className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Progress */}
          {uploading && (
            <div className="space-y-2 rounded-2xl bg-brand-50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-brand-700">
                <span className="flex items-center gap-1.5">
                  <SpinnerIcon className="h-4 w-4" />
                  {progress < 100 ? 'Uploading…' : 'Finishing up on Drive…'}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-100">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(progress, 4)}%` }}
                >
                  <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{error}</div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={uploading}>
              Cancel
            </button>
            <button className="btn-primary" onClick={startUpload} disabled={uploading || files.length === 0}>
              {uploading ? <SpinnerIcon className="h-4 w-4" /> : <UploadIcon className="h-4 w-4" />}
              Upload {files.length > 0 ? `(${files.length})` : ''}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function SuccessView({ result }) {
  const ok = result?.uploaded?.length || 0;
  const failed = result?.failed?.length || 0;
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center animate-fade-in">
      <span className="relative grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div>
        <p className="text-base font-bold text-slate-900">Upload complete</p>
        <p className="mt-1 text-sm text-slate-500">
          {ok} file{ok !== 1 ? 's' : ''} added{failed ? `, ${failed} failed` : ''}.
        </p>
      </div>
    </div>
  );
}
