/**
 * KV Ambassa - Photo & Video Gallery (Google Apps Script web app)
 * --------------------------------------------------------------
 * Backed directly by a Google Drive folder, organised as:
 *   Root -> Occasion -> Year -> (optional) Sub-folder -> media
 *
 * The web app runs as the OWNER of the script, so it can read/write the
 * Drive folder without a service account. App-level login (email + password)
 * gates access and provides admin / user roles.
 *
 * SETUP
 *  1. Create a new Apps Script project (script.google.com).
 *  2. Add this file as `Code.gs` and the HTML as `index.html`.
 *  3. Set ROOT_FOLDER_ID below to your folder id.
 *  4. Deploy > New deployment > Web app:
 *       - Execute as: Me
 *       - Who has access: Anyone (or Anyone within your organization)
 *  5. Open the web app URL and sign in with the default admin
 *     (admin@kvambassa.local / admin123) -- change it immediately.
 */

// ===== Configuration =====
var ROOT_FOLDER_ID = '1MUx0kA4SqrYl8reKE1mwBs2kRpeQzt3F';
var TMP_FOLDER_NAME = '._kvambassa_tmp';     // holds upload chunks temporarily
var TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;  // 7 days

var PROP = PropertiesService.getScriptProperties();

// ===== Web app entry point =====
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('KV Ambassa Gallery')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================================================
// Auth helpers
// ============================================================
function getSecret_() {
  var s = PROP.getProperty('TOKEN_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    PROP.setProperty('TOKEN_SECRET', s);
  }
  return s;
}

function hashPassword_(password, salt) {
  salt = salt || Utilities.getUuid();
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + password,
    Utilities.Charset.UTF_8
  );
  return salt + '$' + Utilities.base64Encode(bytes);
}

function verifyPassword_(password, stored) {
  if (!stored) return false;
  var salt = stored.split('$')[0];
  return hashPassword_(password, salt) === stored;
}

function makeUser_(name, email, password, role) {
  return {
    id: Utilities.getUuid(),
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    pass: hashPassword_(password),
    role: role === 'admin' ? 'admin' : 'user',
    active: true,
    created: new Date().toISOString()
  };
}

function getUsers_() {
  var raw = PROP.getProperty('USERS');
  var users = raw ? JSON.parse(raw) : [];
  if (!users.length) {
    users = [makeUser_('Administrator', 'admin@kvambassa.local', 'admin123', 'admin')];
    saveUsers_(users);
  }
  return users;
}

function saveUsers_(users) {
  PROP.setProperty('USERS', JSON.stringify(users));
}

function publicUser_(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, active: !!u.active, created: u.created };
}

function signToken_(user) {
  var payload = Utilities.base64EncodeWebSafe(
    JSON.stringify({ id: user.id, exp: Date.now() + TOKEN_TTL_MS })
  );
  var sig = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payload, getSecret_())
  );
  return payload + '.' + sig;
}

function verifyToken_(token) {
  if (!token) throw new Error('Authentication required');
  var parts = String(token).split('.');
  if (parts.length !== 2) throw new Error('Invalid session');
  var expected = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(parts[0], getSecret_())
  );
  if (expected !== parts[1]) throw new Error('Invalid session');
  var data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
  if (Date.now() > data.exp) throw new Error('Session expired, please sign in again');
  var user = getUsers_().filter(function (u) { return u.id === data.id; })[0];
  if (!user) throw new Error('User not found');
  if (!user.active) throw new Error('Account is deactivated');
  return user;
}

function requireAdmin_(token) {
  var u = verifyToken_(token);
  if (u.role !== 'admin') throw new Error('Admin access required');
  return u;
}

// ============================================================
// Auth API
// ============================================================
function apiLogin(email, password) {
  var u = getUsers_().filter(function (x) {
    return x.email === String(email).toLowerCase().trim();
  })[0];
  if (!u || !verifyPassword_(password, u.pass)) throw new Error('Invalid email or password');
  if (!u.active) throw new Error('Account is deactivated. Contact an admin.');
  return { token: signToken_(u), user: publicUser_(u) };
}

function apiRegister(name, email, password) {
  if (!name || !email || !password) throw new Error('Name, email and password are required');
  if (String(password).length < 6) throw new Error('Password must be at least 6 characters');
  var users = getUsers_();
  var exists = users.some(function (u) { return u.email === String(email).toLowerCase().trim(); });
  if (exists) throw new Error('Email is already registered');
  var u = makeUser_(name, email, password, 'user');
  users.push(u);
  saveUsers_(users);
  return { token: signToken_(u), user: publicUser_(u) };
}

function apiMe(token) {
  return { user: publicUser_(verifyToken_(token)) };
}

// ============================================================
// Folder / media API
// ============================================================
function resolveFolder_(id) {
  if (!id || id === 'root') return DriveApp.getFolderById(ROOT_FOLDER_ID);
  return DriveApp.getFolderById(id);
}

function apiListFolder(token, folderId) {
  verifyToken_(token);
  var folder = resolveFolder_(folderId);

  var folders = [];
  var fIt = folder.getFolders();
  while (fIt.hasNext()) {
    var sub = fIt.next();
    if (sub.getName() === TMP_FOLDER_NAME) continue;
    folders.push({ id: sub.getId(), name: sub.getName() });
  }
  folders.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });

  var media = [];
  var mIt = folder.getFiles();
  while (mIt.hasNext()) {
    var f = mIt.next();
    var mt = f.getMimeType() || '';
    if (mt.indexOf('image/') === 0 || mt.indexOf('video/') === 0) {
      media.push({
        id: f.getId(),
        name: f.getName(),
        mimeType: mt,
        size: f.getSize(),
        created: f.getDateCreated().toISOString()
      });
    }
  }
  media.sort(function (a, b) { return b.created.localeCompare(a.created); });

  return { parentId: folder.getId(), folders: folders, media: media };
}

function apiCreateFolder(token, name, parentId) {
  verifyToken_(token);
  if (!name || !String(name).trim()) throw new Error('Folder name is required');
  var parent = resolveFolder_(parentId);
  var existing = parent.getFoldersByName(String(name).trim());
  if (existing.hasNext()) {
    var ef = existing.next();
    return { folder: { id: ef.getId(), name: ef.getName(), created: false } };
  }
  var nf = parent.createFolder(String(name).trim());
  return { folder: { id: nf.getId(), name: nf.getName(), created: true } };
}

// ============================================================
// Media bytes served through the script (no public sharing needed,
// and immune to the multi-account /u/0 vs /u/4 problem).
// ============================================================
function dataUrl_(blob) {
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

// Small thumbnail for grid cells (works for images AND videos).
function apiThumb(token, fileId) {
  verifyToken_(token);
  var file = DriveApp.getFileById(fileId);
  var blob = null;
  try { blob = file.getThumbnail(); } catch (e) { blob = null; }
  if (!blob) {
    var mt = file.getMimeType() || '';
    if (mt.indexOf('image/') === 0 && file.getSize() < 3000000) {
      try { blob = file.getBlob(); } catch (e2) { blob = null; }
    }
  }
  return { dataUrl: blob ? dataUrl_(blob) : null };
}

// Full media for the lightbox. Large files return a flag instead of bytes.
function apiMedia(token, fileId) {
  verifyToken_(token);
  var file = DriveApp.getFileById(fileId);
  var mt = file.getMimeType() || '';
  var size = file.getSize();
  var limit = mt.indexOf('video/') === 0 ? 45000000 : 25000000; // ~45MB video / ~25MB image
  if (size > limit) {
    return { tooLarge: true, mimeType: mt, size: size,
             viewUrl: 'https://drive.google.com/file/d/' + fileId + '/view' };
  }
  return { dataUrl: dataUrl_(file.getBlob()), mimeType: mt, size: size, name: file.getName() };
}

// ============================================================
// Chunked upload (gives the UI a real progress bar)
//   chunk raw size MUST be divisible by 3 for all but the last chunk
//   so base64 strings concatenate cleanly before a single decode.
// ============================================================
function getTmpFolder_() {
  var root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  var it = root.getFoldersByName(TMP_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return root.createFolder(TMP_FOLDER_NAME);
}

function chunkName_(uploadId, index) {
  return uploadId + '_' + ('000000' + index).slice(-6);
}

function apiUploadStart(token) {
  verifyToken_(token);
  return { uploadId: Utilities.getUuid() };
}

function apiUploadChunk(token, uploadId, index, base64) {
  verifyToken_(token);
  var tmp = getTmpFolder_();
  tmp.createFile(chunkName_(uploadId, index), base64, MimeType.PLAIN_TEXT);
  return { ok: true, index: index };
}

function apiUploadFinish(token, uploadId, parentId, name, mimeType, totalChunks) {
  verifyToken_(token);
  var tmp = getTmpFolder_();

  var b64 = '';
  for (var i = 0; i < totalChunks; i++) {
    var it = tmp.getFilesByName(chunkName_(uploadId, i));
    if (!it.hasNext()) throw new Error('Upload failed: missing chunk ' + i);
    b64 += it.next().getBlob().getDataAsString();
  }

  var blob = Utilities.newBlob(Utilities.base64Decode(b64), mimeType || 'application/octet-stream', name);
  var parent = resolveFolder_(parentId);
  var file = parent.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) { /* sharing best-effort */ }

  // cleanup chunk files
  for (var j = 0; j < totalChunks; j++) {
    var del = tmp.getFilesByName(chunkName_(uploadId, j));
    while (del.hasNext()) del.next().setTrashed(true);
  }

  return { id: file.getId(), name: file.getName(), mimeType: file.getMimeType(), size: file.getSize() };
}

// ============================================================
// Admin API
// ============================================================
function apiListUsers(token) {
  requireAdmin_(token);
  return { users: getUsers_().map(publicUser_) };
}

function apiCreateUser(token, payload) {
  requireAdmin_(token);
  payload = payload || {};
  if (!payload.name || !payload.email || !payload.password) {
    throw new Error('Name, email and password are required');
  }
  var users = getUsers_();
  if (users.some(function (u) { return u.email === String(payload.email).toLowerCase().trim(); })) {
    throw new Error('Email already registered');
  }
  var u = makeUser_(payload.name, payload.email, payload.password, payload.role);
  users.push(u);
  saveUsers_(users);
  return { user: publicUser_(u) };
}

function apiUpdateUser(token, id, changes) {
  var me = requireAdmin_(token);
  changes = changes || {};
  var users = getUsers_();
  var idx = -1;
  for (var i = 0; i < users.length; i++) if (users[i].id === id) { idx = i; break; }
  if (idx < 0) throw new Error('User not found');

  if (users[idx].id === me.id) {
    if (changes.role && changes.role !== 'admin') throw new Error('You cannot remove your own admin role');
    if (changes.active === false) throw new Error('You cannot deactivate your own account');
  }
  if (changes.role === 'admin' || changes.role === 'user') users[idx].role = changes.role;
  if (typeof changes.active === 'boolean') users[idx].active = changes.active;
  saveUsers_(users);
  return { user: publicUser_(users[idx]) };
}

function apiResetPassword(token, id, password) {
  requireAdmin_(token);
  if (!password || String(password).length < 6) throw new Error('Password must be at least 6 characters');
  var users = getUsers_();
  var found = false;
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === id) { users[i].pass = hashPassword_(password); found = true; break; }
  }
  if (!found) throw new Error('User not found');
  saveUsers_(users);
  return { ok: true };
}

function apiDeleteUser(token, id) {
  var me = requireAdmin_(token);
  if (id === me.id) throw new Error('You cannot delete your own account');
  var users = getUsers_().filter(function (u) { return u.id !== id; });
  saveUsers_(users);
  return { ok: true };
}

function apiTrashFile(token, fileId) {
  requireAdmin_(token);
  DriveApp.getFileById(fileId).setTrashed(true);
  return { ok: true };
}

/**
 * Make all existing media under the root folder viewable by link, so the
 * gallery can display photos/videos that were added to Drive directly.
 * Runs within a ~5 minute budget; re-run if you have a very large library.
 */
function apiPublishMedia(token) {
  requireAdmin_(token);
  var start = Date.now();
  var count = shareFolderFiles_(DriveApp.getFolderById(ROOT_FOLDER_ID), start);
  return { shared: count };
}

function shareFolderFiles_(folder, start) {
  var count = 0;
  var files = folder.getFiles();
  while (files.hasNext()) {
    if (Date.now() - start > 300000) return count; // 5 min budget
    var f = files.next();
    var mt = f.getMimeType() || '';
    if (mt.indexOf('image/') === 0 || mt.indexOf('video/') === 0) {
      try {
        f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        count++;
      } catch (e) { /* ignore */ }
    }
  }
  var subs = folder.getFolders();
  while (subs.hasNext()) {
    var sf = subs.next();
    if (sf.getName() === TMP_FOLDER_NAME) continue;
    count += shareFolderFiles_(sf, start);
  }
  return count;
}
