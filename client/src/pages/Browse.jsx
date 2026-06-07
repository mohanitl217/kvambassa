import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  FolderIcon,
  PlusIcon,
  UploadIcon,
  HomeIcon,
  ChevronRight,
  SpinnerIcon,
  ImageIcon,
} from '../components/Icons.jsx';
import MediaCard from '../components/MediaCard.jsx';
import MediaViewer from '../components/MediaViewer.jsx';
import UploadModal from '../components/UploadModal.jsx';
import NewFolderModal from '../components/NewFolderModal.jsx';

export default function Browse() {
  const { isAdmin } = useAuth();
  // Breadcrumb trail of folders, excluding the implicit root.
  const [trail, setTrail] = useState([]);
  const [data, setData] = useState({ folders: [], media: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewerIndex, setViewerIndex] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);

  const currentId = trail.length ? trail[trail.length - 1].id : 'root';

  const load = useCallback(async (folderId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listFolder(folderId);
      setData({ folders: res.folders || [], media: res.media || [] });
    } catch (err) {
      setError(err.message);
      setData({ folders: [], media: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(currentId);
  }, [currentId, load]);

  function openFolder(folder) {
    setTrail((t) => [...t, { id: folder.id, name: folder.name }]);
  }
  function goToCrumb(index) {
    // index -1 = root
    setTrail((t) => (index < 0 ? [] : t.slice(0, index + 1)));
  }

  const levelLabels = ['occasion', 'year', 'sub-folder', 'folder'];
  const nextLevelLabel = levelLabels[Math.min(trail.length, levelLabels.length - 1)];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Breadcrumb + actions */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          <button
            onClick={() => goToCrumb(-1)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition hover:bg-slate-100 ${
              trail.length === 0 ? 'text-brand-700' : 'text-slate-600'
            }`}
          >
            <HomeIcon className="h-4 w-4" />
            Home
          </button>
          {trail.map((f, i) => (
            <span key={f.id} className="flex items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              <button
                onClick={() => goToCrumb(i)}
                className={`max-w-[40vw] truncate rounded-lg px-2.5 py-1.5 font-semibold transition hover:bg-slate-100 ${
                  i === trail.length - 1 ? 'text-brand-700' : 'text-slate-600'
                }`}
              >
                {f.name}
              </button>
            </span>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button className="btn-ghost" onClick={() => setShowNewFolder(true)}>
            <PlusIcon className="h-4 w-4" />
            <span className="hidden sm:inline">New {nextLevelLabel}</span>
            <span className="sm:hidden">Folder</span>
          </button>
          <button className="btn-primary" onClick={() => setShowUpload(true)}>
            <UploadIcon className="h-4 w-4" />
            Upload
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonGrid />
      ) : (
        <>
          {/* Folders */}
          {data.folders.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                {trail.length === 0 ? 'Occasions' : 'Folders'}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {data.folders.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => openFolder(f)}
                    className="card group flex items-center gap-3 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-100">
                      <FolderIcon className="h-6 w-6" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-800">{f.name}</span>
                      <span className="block text-xs text-slate-400">Open</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Media */}
          {data.media.length > 0 && (
            <section>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Photos &amp; Videos ({data.media.length})
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {data.media.map((m, i) => (
                  <MediaCard
                    key={m.id}
                    item={m}
                    onOpen={() => setViewerIndex(i)}
                    canDelete={isAdmin}
                    onDeleted={() => load(currentId)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Empty state */}
          {data.folders.length === 0 && data.media.length === 0 && (
            <div className="card flex flex-col items-center justify-center gap-3 py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                <ImageIcon className="h-8 w-8" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-700">Nothing here yet</p>
                <p className="mt-1 text-sm text-slate-400">
                  Create a {nextLevelLabel} or upload photos and videos to get started.
                </p>
              </div>
              <div className="mt-2 flex gap-2">
                <button className="btn-ghost" onClick={() => setShowNewFolder(true)}>
                  <PlusIcon className="h-4 w-4" /> New {nextLevelLabel}
                </button>
                <button className="btn-primary" onClick={() => setShowUpload(true)}>
                  <UploadIcon className="h-4 w-4" /> Upload
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals / viewer */}
      {viewerIndex !== null && (
        <MediaViewer
          items={data.media}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onIndexChange={setViewerIndex}
        />
      )}
      {showUpload && (
        <UploadModal
          parentId={currentId}
          locationLabel={trail.map((t) => t.name).join(' / ') || 'Home'}
          onClose={() => setShowUpload(false)}
          onDone={() => {
            setShowUpload(false);
            load(currentId);
          }}
        />
      )}
      {showNewFolder && (
        <NewFolderModal
          parentId={currentId}
          levelLabel={nextLevelLabel}
          onClose={() => setShowNewFolder(false)}
          onCreated={() => {
            setShowNewFolder(false);
            load(currentId);
          }}
        />
      )}
    </main>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="relative overflow-hidden rounded-2xl bg-slate-100" style={{ aspectRatio: '1/1' }}>
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        </div>
      ))}
    </div>
  );
}
