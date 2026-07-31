import { api, requireAuth, getStoredUser } from './api.js';
import { renderNav } from './nav.js';
import { renderNoteCard } from './noteCard.js';

requireAuth();
renderNav('dashboard');

const user = getStoredUser();
document.getElementById('welcomeHeading').textContent = `Welcome, ${user.name.split(' ')[0]} 👋`;
document.getElementById('welcomeSub').textContent =
  user.role === 'teacher'
    ? `${user.designation || 'Teacher'} · ${user.department}`
    : `${user.department} · Year ${user.year}, Semester ${user.semester}`;

const recentNotesEl = document.getElementById('recentNotes');

async function loadDashboard() {
  try {
    const [deptNotes, myNotesAll] = await Promise.all([
      api.get(`/notes?department=${encodeURIComponent(user.department)}`),
      api.get('/notes'),
    ]);

    const myNotes = myNotesAll.filter((n) => n.uploader && n.uploader._id === user._id);
    const totalDownloads = myNotes.reduce((sum, n) => sum + (n.downloadCount || 0), 0);

    document.getElementById('statTotalNotes').textContent = deptNotes.length;
    document.getElementById('statMyNotes').textContent = myNotes.length;
    document.getElementById('statDownloads').textContent = totalDownloads;

    const recent = deptNotes.slice(0, 6);
    if (recent.length === 0) {
      recentNotesEl.innerHTML = `<div class="empty-state">No notes shared yet in your department. Be the first! <br/><br/><a href="notes.html" class="btn btn-primary">Share a Note</a></div>`;
    } else {
      recentNotesEl.innerHTML = recent.map((n) => renderNoteCard(n, user._id)).join('');
    }
  } catch (err) {
    recentNotesEl.innerHTML = `<div class="empty-state">Failed to load dashboard: ${err.message}</div>`;
  }
}

loadDashboard();
