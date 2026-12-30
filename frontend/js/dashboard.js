
import { api, requireAuth, getStoredUser } from './api.js';
import { renderNav } from './nav.js';
import { renderNoteCard } from './noteCard.js';

requireAuth();
renderNav('dashboard');

const user = getStoredUser();

const welcomeHeading = document.getElementById('welcomeHeading');
const welcomeSub = document.getElementById('welcomeSub');
const recentNotesEl = document.getElementById('recentNotes');

const firstName = String(user.name || '').trim().split(/\s+/)[0] || 'User';

welcomeHeading.textContent = `Welcome, ${firstName} 👋`;

welcomeSub.textContent =
  user.role === 'teacher'
    ? `${user.designation || 'Teacher'} · ${user.department || ''}`
    : `${user.department || ''} · Year ${user.year || ''}, Semester ${user.semester || ''}`;

function showMessage(container, message, className = 'empty-state') {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = message;
  container.replaceChildren(element);
}

async function loadDashboard() {
  try {
    const [deptNotes, myNotesAll] = await Promise.all([
      api.get(`/notes?department=${encodeURIComponent(user.department || '')}`),
      api.get('/notes'),
    ]);

    const myNotes = myNotesAll.filter(
      (note) => note.uploader && note.uploader._id === user._id
    );

    const totalDownloads = myNotes.reduce(
      (sum, note) => sum + (Number(note.downloadCount) || 0),
      0
    );

    document.getElementById('statTotalNotes').textContent = deptNotes.length;
    document.getElementById('statMyNotes').textContent = myNotes.length;
    document.getElementById('statDownloads').textContent = totalDownloads;

    const recent = deptNotes.slice(0, 6);

    if (recent.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'empty-state';
      emptyState.textContent = 'No notes shared yet in your department. Be the first!';

      const lineBreak = document.createElement('br');
      const link = document.createElement('a');

      link.href = 'notes.html';
      link.className = 'btn btn-primary';
      link.textContent = 'Share a Note';

      emptyState.append(lineBreak, lineBreak.cloneNode(), link);
      recentNotesEl.replaceChildren(emptyState);
    } else {
      recentNotesEl.innerHTML = recent
        .map((note) => renderNoteCard(note, user._id))
        .join('');
    }
  } catch (err) {
    showMessage(
      recentNotesEl,
      `Failed to load dashboard: ${err.message}`
    );
  }
}

loadDashboard();
