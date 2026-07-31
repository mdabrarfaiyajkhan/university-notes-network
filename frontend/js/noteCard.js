import { downloadUrl } from './api.js';

export function renderNoteCard(note, currentUserId, onDelete) {
  const isOwner = currentUserId && note.uploader && note.uploader._id === currentUserId;
  const uploaderName = note.uploader ? note.uploader.name : 'Unknown';
  const uploaderRole = note.uploader ? note.uploader.role : '';

  return `
    <div class="note-card" data-id="${note._id}">
      <span class="tag">${escapeHtml(note.subject)}</span>
      <h3>${escapeHtml(note.title)}</h3>
      <p class="note-desc">${escapeHtml(note.description || 'No description provided.')}</p>
      <div class="note-meta">
        <span>${uploaderRole === 'teacher' ? '👩‍🏫' : '🎓'} ${escapeHtml(uploaderName)} · Sem ${note.semester}</span>
        <span>⬇ ${note.downloadCount || 0}</span>
      </div>
      <div class="note-actions">
        <a class="btn btn-primary" style="flex:1; text-align:center;" href="${downloadUrl(note._id)}" target="_blank" rel="noopener">Download</a>
        ${isOwner ? `<button class="btn btn-danger" data-delete-id="${note._id}">Delete</button>` : ''}
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
