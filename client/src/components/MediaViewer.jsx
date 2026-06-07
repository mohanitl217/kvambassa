import { useEffect, useCallback } from 'react';
import { fileRawUrl } from '../lib/api.js';
import { CloseIcon, ChevronRight, DownloadIcon } from './Icons.jsx';

export default function MediaViewer({ items, index, onClose, onIndexChange }) {
  const item = items[index];
  const isVideo = (item?.mimeType || '').startsWith('video/');

  const go = useCallback(
    (delta) => {
      const next = (index + delta + items.length) % items.length;
      onIndexChange(next);
    },
    [index, items.length, onIndexChange]
  );

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    }
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [go, onClose]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm animate-fade-in">
      {/* top bar */}
      <div className="flex items-center gap-3 px-4 py-3 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</p>
        <span className="hidden text-xs text-white/60 sm:block">
          {index + 1} / {items.length}
        </span>
        <a
          href={fileRawUrl(item.id)}
          download={item.name}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          title="Download"
          onClick={(e) => e.stopPropagation()}
        >
          <DownloadIcon className="h-5 w-5" />
        </a>
        <button
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          title="Close"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>

      {/* content */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-2 sm:p-6" onClick={onClose}>
        {items.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-4"
          >
            <ChevronRight className="h-6 w-6 rotate-180" />
          </button>
        )}

        <div className="max-h-full max-w-full" onClick={(e) => e.stopPropagation()}>
          {isVideo ? (
            <video
              key={item.id}
              src={fileRawUrl(item.id)}
              controls
              autoPlay
              className="max-h-[80vh] max-w-full rounded-lg"
            />
          ) : (
            <img
              key={item.id}
              src={fileRawUrl(item.id)}
              alt={item.name}
              className="max-h-[80vh] max-w-full rounded-lg object-contain"
            />
          )}
        </div>

        {items.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-4"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  );
}
