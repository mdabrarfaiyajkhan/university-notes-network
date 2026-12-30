
import { api, requireAuth, getStoredUser } from './api.js';
import { renderNav } from './nav.js';
import { renderNoteCard } from './noteCard.js';

requireAuth();
renderNav('notes');

const user = getStoredUser();
const notesGrid = document.getElementById('notesGrid');
const searchInput = document.getElementById('searchInput');
const filterDepartment = document.getElementById('filterDepartment');
const filterSemester = document.getElementById('filterSemester');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');

const uploadCard = document.getElementById('uploadCard');
const openUploadBtn = document.getElementById('openUploadBtn');
const cancelUploadBtn = document.getElementById('cancelUploadBtn');
const uploadForm = document.getElementById('uploadForm');
const uploadAlert = document.getElementById('uploadAlert');

document.getElementById('uploadDepartment').value = user.department || '';

openUploadBtn.addEventListener('click', () => {
  uploadCard.classList.remove('hidden');
  uploadCard.scrollIntoView({ behavior: 'smooth' });
});

cancelUploadBtn.addEventListener('click', () => {
  uploadCard.classList.add('hidden');
});

let debounceTimer;

function debouncedLoad() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(loadNotes, 300);
}

searchInput.addEventListener('input', debouncedLoad);
filterDepartment.addEventListener('change', loadNotes);
filterSemester.addEventListener('change', loadNotes);

clearFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  filterDepartment.value = '';
  filterSemester.value = '';
  loadNotes();
});

function populateDepartmentFilter(notes) {
  const depts = [...new Set(notes.map((n) => n.department).filter(Boolean))].sort();
  const current = filterDepartment.value;

  filterDepartment.replaceChildren(new Option('All Departments', ''));

  depts.forEach((department) => {
    filterDepartment.add(new Option(department, department));
  });

  filterDepartment.value = current;
}

async function loadNotes() {
  notesGrid.textContent = 'Loading notes…';

  try {
    const params = new URLSearchParams();

    if (searchInput.value.trim()) {
      params.set('search', searchInput.value.trim());
    }

    if (filterDepartment.value) {
      params.set('department', filterDepartment.value);
    }

    if (filterSemester.value) {
      params.set('semester', filterSemester.value);
    }

    const notes = await api.get(`/notes?${params.toString()}`);

    if (!filterDepartment.dataset.populated) {
      const allNotes = await api.get('/notes');
      populateDepartmentFilter(allNotes);
      filterDepartment.dataset.populated = 'true';
    }

    if (!notes.length) {
      notesGrid.textContent =
        'No notes found. Try different filters, or be the first to share one!';
      return;
    }

    notesGrid.innerHTML = notes
      .map((note) => renderNoteCard(note, user._id))
      .join('');

    attachDeleteHandlers();
  } catch (err) {
    notesGrid.textContent = `Failed to load notes: ${err.message}`;
  }
}

function attachDeleteHandlers() {
  document.querySelectorAll('[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this note? This cannot be undone.')) return;

      try {
        await api.delete(`/notes/${btn.dataset.deleteId}`);
        loadNotes();
      } catch (err) {
        alert(`Failed to delete: ${err.message}`);
      }
    });
  });
}

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  uploadAlert.replaceChildren();

  const fileInput = document.getElementById('file');

  if (!fileInput.files[0]) {
    const message = document.createElement('div');
    message.className = 'alert alert-error';
    message.textContent = 'Please choose a file';
    uploadAlert.appendChild(message);
    return;
  }

  const formData = new FormData();

  formData.append('title', document.getElementById('title').value.trim());
  formData.append('subject', document.getElementById('subject').value.trim());
  formData.append('department', document.getElementById('uploadDepartment').value.trim());
  formData.append('semester', document.getElementById('uploadSemester').value);
  formData.append('description', document.getElementById('description').value.trim());
  formData.append('file', fileInput.files[0]);

  const submitBtn = uploadForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Uploading…';

  try {
    await api.postForm('/notes', formData);
    uploadForm.reset();
    document.getElementById('uploadDepartment').value = user.department || '';
    uploadCard.classList.add('hidden');
    loadNotes();
  } catch (err) {
    const message = document.createElement('div');
    message.className = 'alert alert-error';
    message.textContent = err.message;
    uploadAlert.appendChild(message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Upload Note';
  }
});

loadNotes();
