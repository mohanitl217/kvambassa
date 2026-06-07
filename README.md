# KV Ambassa — Photo & Video Gallery

A modern, responsive web app for **Kendriya Vidyalaya Ambassa** to store and browse
occasion-wise photos and videos. Media lives in **Google Drive**, organised as:

```
Root folder
└── Occasion (e.g. "Annual Day")
    └── Year (e.g. "2025")
        └── (optional) Sub-folder (e.g. "Cultural")
            └── photos & videos
```

Logged-in users can browse, view, download, upload media, and create
occasions / years / sub-folders. **Admins** additionally manage users and can
delete media.

---

## Tech stack

| Layer    | Technology                                              |
| -------- | ------------------------------------------------------- |
| Frontend | React 18, Vite, Tailwind CSS, React Router              |
| Backend  | Node.js, Express                                        |
| Auth     | JWT + bcrypt, roles (`admin` / `user`)                  |
| Data     | SQLite (users only); Google Drive is the media store    |
| Drive    | Google Drive API via a **service account**              |

---

## Project layout

```
kvambassa/
├── server/      # Express API + Google Drive integration
└── client/      # React + Vite frontend
```

---

## 1. Google Drive setup (one-time)

The backend talks to Drive using a **service account** (a robot Google account).
You share your Drive folder with it, and the app reads/writes on its behalf.

### a) Create a service account & key

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create (or pick) a project.
3. Enable the **Google Drive API**: APIs & Services → Library → search "Google Drive API" → Enable.
4. APIs & Services → **Credentials** → Create credentials → **Service account**.
5. Give it a name (e.g. `kvambassa-drive`) and create it.
6. Open the service account → **Keys** → Add key → **Create new key** → **JSON**.
7. A `.json` file downloads. Save it as `server/service-account.json`.

### b) Share the Drive folder with the service account

1. Open the JSON file and copy the `client_email` value
   (looks like `kvambassa-drive@your-project.iam.gserviceaccount.com`).
2. In Google Drive, open your root folder:
   `https://drive.google.com/drive/folders/1MUx0kA4SqrYl8reKE1mwBs2kRpeQzt3F`
3. Click **Share**, paste the service account email, and give it **Editor** access.

> **Important — upload quota:** A plain service account on a personal/My Drive folder
> can *read* fine but **cannot upload** new files (it has no storage quota of its own).
> To allow uploads you need one of:
> - A **Google Shared Drive** (available with Google Workspace for Education). Put the
>   root folder inside a Shared Drive, add the service account as a member, and set
>   `DRIVE_IS_SHARED_DRIVE=true`. **This is the recommended option for KV Ambassa.**
> - Or, **domain-wide delegation** so the service account impersonates a Workspace user.
>
> Browsing/viewing existing media works either way. If you only need to *display*
> the already-saved Drive media, the simple shared-folder setup is enough.

---

## 2. Backend setup

```bash
cd server
npm install
cp .env.example .env        # then edit .env
```

Edit `server/.env`:

- `JWT_SECRET` — set a long random string (e.g. `openssl rand -hex 32`).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the first admin login.
- `DRIVE_ROOT_FOLDER_ID` — already set to your folder `1MUx0kA4SqrYl8reKE1mwBs2kRpeQzt3F`.
- `DRIVE_IS_SHARED_DRIVE` — set to `true` if the folder is inside a Shared Drive.
- `GOOGLE_SERVICE_ACCOUNT_KEY_FILE` — path to your key (default `./service-account.json`).

Create the first admin account, then start the API:

```bash
npm run seed-admin     # creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev            # starts on http://localhost:4000
```

Check it: open `http://localhost:4000/api/health` — it shows `driveConfigured: true`
once the folder ID and key file are in place.

---

## 3. Frontend setup

```bash
cd client
npm install
npm run dev            # starts on http://localhost:5173
```

Open **http://localhost:5173** and sign in with the admin email/password from `.env`.
The dev server proxies `/api` calls to the backend on port 4000 automatically.

To build for production:

```bash
npm run build          # outputs static files to client/dist
```

---

## 4. How it works (quick tour)

- **Browse:** the home page lists Occasions. Click into an occasion → year → sub-folder.
  A breadcrumb at the top lets you jump back to any level.
- **Upload:** click **Upload**, drag in (or pick) photos/videos, and watch the animated
  progress bar. Files land in the folder you are currently viewing.
- **New folder:** the **New …** button creates the next level (occasion → year →
  sub-folder) directly in Google Drive.
- **Admin panel** (admins only): add/remove users, toggle admin role, activate/deactivate
  accounts, and reset passwords. Admins can also delete media (moved to Drive trash).

---

## 5. Production notes

- Put the API behind HTTPS and set `CLIENT_ORIGIN` to your real domain.
- Serve `client/dist` from any static host (or via the same server/CDN).
- Keep `service-account.json` and `.env` **out of version control** (already in `.gitignore`).
- Large video uploads are streamed to a temp file then to Drive; ensure the server has
  enough temp disk and a generous request timeout behind any reverse proxy.
