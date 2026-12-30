
import { downloadUrl } from './api.js';

export function renderNoteCard(note, currentUserId) {
  const noteId = String(note._id || '');

  if (!/^[a-f\d]{24}$/i.test(noteId)) {
    return '';
  }

  const isOwner =
    currentUserId &&
    note.uploader &&
    note.uploader._id === currentUserId;

  const uploaderName = note.uploader?.name || 'Unknown';
  const uploaderRole = note.uploader?.role || '';
  const semester = Number(note.semester) || 0;
  const downloadCount = Number(note.downloadCount) || 0;

  return `
    <div class="note-card" data-id="${noteId}">
      <span class="tag">${escapeHtml(note.subject || '')}</span>
      <h3>${escapeHtml(note.title || 'Untitled Note')}</h3>
      <p class="note-desc">${escapeHtml(note.description || 'No description provided.')}</p>
      <div class="note-meta">
        <span>${uploaderRole === 'teacher' ? '👩‍🏫' : '🎓'} ${escapeHtml(uploaderName)} · Sem ${semester}</span>
        <span>⬇ ${downloadCount}</span>
      </div>
      <div class="note-actions">
        <a class="btn btn-primary" style="flex:1; text-align:center;" href="${downloadUrl(noteId)}" target="_blank" rel="noopener">Download</a>
        ${isOwner ? `<button class="btn btn-danger" data-delete-id="${noteId}">Delete</button>` : ''}
      </div>
    </div>
  `;
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value);
  return div.innerHTML;
}
