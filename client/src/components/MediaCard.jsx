import { useState } from 'react';
import { api, fileThumbUrl } from '../lib/api.js';
import { PlayIcon, VideoIcon, ImageIcon, TrashIcon, SpinnerIcon } from './Icons.jsx';

export default function MediaCard({ item, onOpen, canDelete, onDeleted }) {
  const isVideo = (item.mimeType || '').startsWith('video/');
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(e) {
    e.stopPropagation();
    if (!confirm(`Delete "${item.name}"? It will be moved to Drive trash.`)) return;
    setDeleting(true);
    try {
      await api.deleteFile(item.id);
      onDeleted?.();
    } catch (err) {
      alert(err.message);
      setDeleting(false);
    }
  }

  return (
    <div
      onClick={onOpen}
      className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200/60 transition hover:shadow-md"
      style={{ aspectRatio: '1/1' }}
    >
      {!errored ? (
        <img
          src={fileThumbUrl(item.id)}
          alt={item.name}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-300">
          {isVideo ? <VideoIcon className="h-10 w-10" /> : <ImageIcon className="h-10 w-10" />}
        </div>
      )}

      {!loaded && !errored && (
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      )}

      {/* gradient + name */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2.5 opacity-0 transition group-hover:opacity-100">
        <p className="truncate text-xs font-medium text-white">{item.name}</p>
      </div>

      {/* video play badge */}
      {isVideo && (
        <span className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm">
          <PlayIcon className="h-4 w-4" />
        </span>
      )}

      {/* delete (admin) */}
      {canDelete && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          title="Delete"
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/85 text-rose-600 opacity-0 shadow-sm backdrop-blur-sm transition hover:bg-white group-hover:opacity-100"
        >
          {deleting ? <SpinnerIcon className="h-4 w-4" /> : <TrashIcon className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
