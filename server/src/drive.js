import fs from 'fs';
import { google } from 'googleapis';
import { config, isDriveConfigured } from './config.js';

const FOLDER_MIME = 'application/vnd.google-apps.folder';

let driveClient = null;
let authInstance = null;

function getAuth() {
  if (authInstance) return authInstance;
  if (!fs.existsSync(config.drive.keyFile)) {
    throw new Error(
      `Google service account key file not found at ${config.drive.keyFile}. ` +
        'See README for setup instructions.'
    );
  }
  authInstance = new google.auth.GoogleAuth({
    keyFile: config.drive.keyFile,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });
  return authInstance;
}

/**
 * Lazily build an authenticated Google Drive client using the service account.
 */
export function getDrive() {
  if (driveClient) return driveClient;
  driveClient = google.drive({ version: 'v3', auth: getAuth() });
  return driveClient;
}

async function getAccessToken() {
  const client = await getAuth().getClient();
  const token = await client.getAccessToken();
  return typeof token === 'string' ? token : token?.token;
}

// Shared params so queries work against both My Drive and Shared Drives.
function sharedParams() {
  return {
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  };
}

function escapeQuery(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * List subfolders directly under a parent folder.
 */
export async function listFolders(parentId) {
  const drive = getDrive();
  const res = await drive.files.list({
    q: `'${escapeQuery(parentId)}' in parents and mimeType = '${FOLDER_MIME}' and trashed = false`,
    fields: 'files(id, name, createdTime, modifiedTime)',
    orderBy: 'name',
    pageSize: 1000,
    ...sharedParams(),
  });
  return res.data.files || [];
}

/**
 * List media (images & videos) directly under a parent folder.
 */
export async function listMedia(parentId) {
  const drive = getDrive();
  const res = await drive.files.list({
    q:
      `'${escapeQuery(parentId)}' in parents and trashed = false and ` +
      `(mimeType contains 'image/' or mimeType contains 'video/')`,
    fields:
      'files(id, name, mimeType, size, createdTime, modifiedTime, thumbnailLink, webViewLink, videoMediaMetadata, imageMediaMetadata)',
    orderBy: 'createdTime desc',
    pageSize: 1000,
    ...sharedParams(),
  });
  return res.data.files || [];
}

/**
 * Find a folder by exact name under a parent, or null.
 */
export async function findFolderByName(name, parentId) {
  const drive = getDrive();
  const res = await drive.files.list({
    q:
      `'${escapeQuery(parentId)}' in parents and mimeType = '${FOLDER_MIME}' and ` +
      `name = '${escapeQuery(name)}' and trashed = false`,
    fields: 'files(id, name)',
    pageSize: 1,
    ...sharedParams(),
  });
  return (res.data.files && res.data.files[0]) || null;
}

/**
 * Create a folder under a parent (returns existing one if it already exists).
 */
export async function findOrCreateFolder(name, parentId) {
  const existing = await findFolderByName(name, parentId);
  if (existing) return { ...existing, created: false };

  const drive = getDrive();
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: FOLDER_MIME,
      parents: [parentId],
    },
    fields: 'id, name, createdTime',
    ...sharedParams(),
  });
  return { ...res.data, created: true };
}

/**
 * Confirm a folder id exists (and isn't trashed). Throws if not.
 */
export async function getFolder(folderId) {
  const drive = getDrive();
  const res = await drive.files.get({
    fileId: folderId,
    fields: 'id, name, mimeType, trashed, parents',
    ...sharedParams(),
  });
  if (res.data.trashed) throw new Error('Folder is in trash');
  if (res.data.mimeType !== FOLDER_MIME) throw new Error('Not a folder');
  return res.data;
}

/**
 * Upload a file (from a readable stream) into a target folder.
 */
export async function uploadFile({ name, mimeType, stream, parentId }) {
  const drive = getDrive();
  const res = await drive.files.create({
    requestBody: {
      name,
      parents: [parentId],
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: 'id, name, mimeType, size, thumbnailLink, webViewLink, createdTime',
    ...sharedParams(),
  });
  return res.data;
}

/**
 * Get a readable stream + metadata for a file (used to proxy media to the browser).
 */
export async function getFileStream(fileId) {
  const drive = getDrive();
  const meta = await drive.files.get({
    fileId,
    fields: 'id, name, mimeType, size',
    ...sharedParams(),
  });
  const res = await drive.files.get(
    { fileId, alt: 'media', ...sharedParams() },
    { responseType: 'stream' }
  );
  return { stream: res.data, meta: meta.data };
}

/**
 * Get a thumbnail stream for an image/video file.
 */
export async function getThumbnail(fileId) {
  const drive = getDrive();
  const meta = await drive.files.get({
    fileId,
    fields: 'id, thumbnailLink',
    ...sharedParams(),
  });
  if (!meta.data.thumbnailLink) return null;
  const token = await getAccessToken();
  const resp = await fetch(meta.data.thumbnailLink, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) return null;
  return resp;
}

/**
 * Move a file to trash.
 */
export async function trashFile(fileId) {
  const drive = getDrive();
  await drive.files.update({
    fileId,
    requestBody: { trashed: true },
    ...sharedParams(),
  });
}

export { isDriveConfigured };
