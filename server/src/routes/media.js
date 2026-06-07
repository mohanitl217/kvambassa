import express from 'express';
import multer from 'multer';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { requireAuth, requireAdmin } from '../auth.js';
import { config, isDriveConfigured } from '../config.js';
import {
  listFolders,
  listMedia,
  findOrCreateFolder,
  uploadFile,
  getFileStream,
  getThumbnail,
  trashFile,
} from '../drive.js';

const router = express.Router();

// Temp dir for incoming uploads before they are streamed to Drive
const uploadTmp = path.join(os.tmpdir(), 'kvambassa-uploads');
fs.mkdirSync(uploadTmp, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadTmp),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 GB per file
});

// Guard: ensure Drive is configured before hitting the API
function requireDrive(req, res, next) {
  if (!isDriveConfigured()) {
    return res.status(503).json({
      error: 'Google Drive is not configured yet. Set DRIVE_ROOT_FOLDER_ID and add the service account key.',
    });
  }
  next();
}

const rootId = () => config.drive.rootFolderId;

// Resolve a parent id, defaulting to the configured root folder
function resolveParent(id) {
  return !id || id === 'root' ? rootId() : id;
}

/**
 * Combined listing for a folder: subfolders + media.
 * GET /api/media/folder/:id?  (omit id or use 'root' for the top level)
 */
router.get(['/folder', '/folder/:id'], requireAuth, requireDrive, async (req, res) => {
  try {
    const parentId = resolveParent(req.params.id);
    const [folders, media] = await Promise.all([listFolders(parentId), listMedia(parentId)]);
    res.json({ parentId, folders, media });
  } catch (err) {
    console.error('List folder error:', err.message);
    res.status(500).json({ error: 'Failed to load folder contents', detail: err.message });
  }
});

/**
 * Create a folder (occasion / year / subfolder).
 * POST /api/media/folder  { name, parentId? }
 */
router.post('/folder', requireAuth, requireDrive, async (req, res) => {
  const { name, parentId } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Folder name is required' });
  }
  try {
    const parent = resolveParent(parentId);
    const folder = await findOrCreateFolder(String(name).trim(), parent);
    res.status(folder.created ? 201 : 200).json({ folder });
  } catch (err) {
    console.error('Create folder error:', err.message);
    res.status(500).json({ error: 'Failed to create folder', detail: err.message });
  }
});

/**
 * Upload one or more files into a folder.
 * POST /api/media/upload  (multipart) fields: parentId, files[]
 */
router.post('/upload', requireAuth, requireDrive, upload.array('files', 50), async (req, res) => {
  const parentId = resolveParent(req.body.parentId);
  const files = req.files || [];
  if (files.length === 0) return res.status(400).json({ error: 'No files uploaded' });

  const uploaded = [];
  const failed = [];

  for (const file of files) {
    try {
      const result = await uploadFile({
        name: file.originalname,
        mimeType: file.mimetype,
        stream: fs.createReadStream(file.path),
        parentId,
      });
      uploaded.push(result);
    } catch (err) {
      console.error('Upload error for', file.originalname, err.message);
      failed.push({ name: file.originalname, error: err.message });
    } finally {
      fs.promises.unlink(file.path).catch(() => {});
    }
  }

  res.status(failed.length && !uploaded.length ? 500 : 201).json({ uploaded, failed });
});

/**
 * Stream a file's bytes to the browser (supports range requests for video seeking).
 * GET /api/media/file/:id/raw
 */
router.get('/file/:id/raw', requireAuth, requireDrive, async (req, res) => {
  try {
    const { stream, meta } = await getFileStream(req.params.id);
    if (meta.mimeType) res.setHeader('Content-Type', meta.mimeType);
    if (meta.size) res.setHeader('Content-Length', meta.size);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (err) {
    console.error('Stream error:', err.message);
    res.status(404).json({ error: 'File not found' });
  }
});

/**
 * Proxy a thumbnail image for a file.
 * GET /api/media/file/:id/thumbnail
 */
router.get('/file/:id/thumbnail', requireAuth, requireDrive, async (req, res) => {
  try {
    const resp = await getThumbnail(req.params.id);
    if (!resp) return res.status(404).end();
    res.setHeader('Content-Type', resp.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    const buf = Buffer.from(await resp.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.status(404).end();
  }
});

/**
 * Delete (trash) a file — admin only.
 * DELETE /api/media/file/:id
 */
router.delete('/file/:id', requireAuth, requireAdmin, requireDrive, async (req, res) => {
  try {
    await trashFile(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete file', detail: err.message });
  }
});

export default router;
