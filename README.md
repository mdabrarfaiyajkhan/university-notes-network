# CampusNotes — University Student-Teacher Notes Network

A full-stack web app where senior students and teachers share study notes, and
junior students can browse, search, and download them. Built with Node.js,
Express, MongoDB, and a plain HTML/CSS/JavaScript frontend.

## Features
- Separate registration for **Students** and **Teachers**, each with relevant
  profile fields (student ID / year / semester vs. teacher ID / designation)
- JWT-based login/authentication
- Editable personal profile page
- Upload notes (PDF, Word, PowerPoint, images) tagged by subject, department,
  and semester
- Browse/search/filter all shared notes; download with one click
- Dashboard with quick stats (notes available, notes shared, total downloads)
- Note owners can delete their own uploads

## Tech Stack
- **Backend:** Node.js, Express, Mongoose, JWT, Multer (file uploads), bcrypt
- **Database:** MongoDB (MongoDB Atlas cloud — free tier)
- **Frontend:** Plain HTML, CSS, JavaScript (ES modules, no framework, no
  build step needed)

---

## 1. Set up MongoDB Atlas (free, cloud-hosted — no local install needed)

1. Go to https://www.mongodb.com/cloud/atlas/register and create a free account.
2. Create a new **free (M0) cluster** — accept the defaults.
3. Under **Database Access**, create a database user with a username and password (save these).
4. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere** (0.0.0.0/0) — fine for development.
5. Once the cluster is ready, click **Connect** → **Drivers**, and copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<username>` and `<password>` with the values from step 3, and add a database name before the `?`, e.g.:
   ```
   mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/university-notes?retryWrites=true&w=majority
   ```

## 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and fill in:
```
MONGO_URI=<your connection string from step 1>
JWT_SECRET=<any long random string, e.g. run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
PORT=5000
```

Start the server:
```bash
npm start
```

You should see:
```
MongoDB connected: cluster0.xxxxx.mongodb.net
Server running on http://localhost:5000
```

## 3. Open the app

The backend automatically serves the frontend too — no separate server needed.
Just open your browser to:

```
http://localhost:5000
```

That's it. Register as a student or a teacher, log in, and start sharing/downloading notes.

> Note: Since the frontend uses ES module `<script type="module">` tags, it must be
> loaded via `http://localhost:5000` (as above) — opening the HTML files directly
> from disk (`file://...`) will not work correctly.

---

## Project Structure

```
university-notes-network/
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── models/                # User.js, Note.js (Mongoose schemas)
│   ├── middleware/             # auth.js (JWT check), upload.js (Multer config)
│   ├── controllers/            # business logic for auth/users/notes
│   ├── routes/                 # Express route definitions
│   ├── uploads/                 # uploaded note files are stored here
│   ├── server.js               # app entry point
│   └── package.json
└── frontend/
    ├── index.html               # login page
    ├── register.html            # signup page (student/teacher toggle)
    ├── dashboard.html           # stats + recent notes
    ├── notes.html               # browse/search/upload notes
    ├── profile.html             # view/edit profile
    ├── css/style.css
    └── js/
        ├── api.js               # fetch wrapper + auth/token helpers
        ├── nav.js                # shared navbar
        ├── noteCard.js            # note card renderer
        ├── auth.js, register.js, dashboard.js, notes.js, profile.js
```

## API Reference (for your own reference / testing with Postman)

| Method | Endpoint                  | Auth? | Description                       |
|--------|----------------------------|-------|------------------------------------|
| POST   | /api/auth/register         | No    | Register a student or teacher      |
| POST   | /api/auth/login             | No    | Login, returns JWT + user          |
| GET    | /api/users/me                | Yes   | Get your own profile               |
| PUT    | /api/users/me                | Yes   | Update your own profile            |
| GET    | /api/users/:id                | No    | View another user's public profile |
| GET    | /api/notes                     | No    | List notes (supports `?search=&subject=&department=&semester=`) |
| POST   | /api/notes                     | Yes   | Upload a note (multipart/form-data, field name `file`) |
| GET    | /api/notes/:id                  | No    | Get one note's details             |
| GET    | /api/notes/:id/download          | No    | Download the note's file           |
| DELETE | /api/notes/:id                    | Yes   | Delete your own note                |

## Next Steps / Ideas to Extend
- Add profile picture uploads (Multer already used for notes — same pattern works)
- Add comments or ratings on notes
- Add "follow" so juniors can follow specific seniors/teachers
- Add email verification
- Deploy: backend to Render/Railway, MongoDB already on Atlas (free tier works for both)
