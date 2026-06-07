const TOKEN_KEY = 'kvambassa_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  // Auth
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: { name, email, password } }),
  me: () => request('/auth/me'),

  // Media / folders
  listFolder: (id) => request(`/media/folder/${id || 'root'}`),
  createFolder: (name, parentId) =>
    request('/media/folder', { method: 'POST', body: { name, parentId } }),
  deleteFile: (id) => request(`/media/file/${id}`, { method: 'DELETE' }),

  // Admin
  listUsers: () => request('/admin/users'),
  createUser: (payload) => request('/admin/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) => request(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
  resetPassword: (id, password) =>
    request(`/admin/users/${id}/password`, { method: 'POST', body: { password } }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
};

// Helper URLs for streaming media through the backend.
// Token is attached as a query param because <img>/<video> tags cannot set headers.
export function fileRawUrl(id) {
  return `/api/media/file/${id}/raw?token=${encodeURIComponent(getToken() || '')}`;
}
export function fileThumbUrl(id) {
  return `/api/media/file/${id}/thumbnail?token=${encodeURIComponent(getToken() || '')}`;
}

/**
 * Upload files with real progress via XMLHttpRequest.
 * onProgress receives a number 0..100.
 */
export function uploadFiles({ files, parentId, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    if (parentId) form.append('parentId', parentId);
    for (const f of files) form.append('files', f);

    xhr.open('POST', '/api/media/upload');
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error((data && data.error) || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(form);
  });
}
