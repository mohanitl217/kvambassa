# KV Ambassa Gallery — Google Apps Script version

A self-contained web app (no server, no hosting, no service account) that runs
**as you** and reads/writes your Google Drive folder directly. Same features as
the full app: login + roles, browse by Occasion → Year → Sub-folder, create
folders, upload with an animated progress bar, lightbox viewer, and an admin panel.

## Files
- `Code.gs` — all server-side logic (auth, Drive, uploads, admin).
- `index.html` — the entire UI (Tailwind via CDN + vanilla JS).
- `appsscript.json` — project manifest (scopes + web-app settings).

## Setup (5 minutes)

1. Go to **https://script.google.com** → **New project**.
2. Rename it (e.g. *KV Ambassa Gallery*).
3. Replace the default `Code.gs` with this `Code.gs`.
4. **File → New → HTML file**, name it exactly `index`, and paste `index.html`.
5. (Optional) Click the gear ⚙ → *Show "appsscript.json"* and paste the manifest.
6. In `Code.gs`, confirm `ROOT_FOLDER_ID` is your folder id
   (already set to `1MUx0kA4SqrYl8reKE1mwBs2kRpeQzt3F`).
7. **Deploy → New deployment → Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone (the app's own login screen protects it)
8. Authorize when prompted (it needs Drive access — that's how it reads/writes media).
9. Open the web-app URL.

> ⚠️ Run the deployment from the **same Google account that owns the Drive folder**
> (your `/u/4/` account). Apps Script acts as that account, so it gets full access
> with no folder sharing needed.

## First login

Default admin (created automatically on first use):
- **Email:** `admin@kvambassa.local`
- **Password:** `admin123`

Sign in, open **Admin**, and immediately reset the password (or create your own
admin and delete the default one).

## Showing media that is already in Drive

Thumbnails and the in-app player load media through Google's URLs, which need the
files to be link-viewable. New uploads are shared automatically. For media that
was **already** in the Drive folder, open **Admin → "Make existing media viewable"**
once (it shares photos/videos under the root within a ~5-minute budget; re-run for
very large libraries).

## Notes & limits
- The app login gates access; the underlying files are shared as
  *anyone-with-the-link* (URLs are not guessable). Fine for a school gallery; if you
  need stricter privacy, tell me and I can switch to streaming bytes through the
  script instead.
- Uploads are chunked for a real progress bar. Very large videos (hundreds of MB+)
  can still hit Apps Script limits — for those, add the file to the Drive folder
  directly and it will appear in the gallery.
- Users are stored in the script's Properties; no spreadsheet or database needed.
