
import { api, requireAuth } from './api.js';
import { renderNav } from './nav.js';

requireAuth();
renderNav('profile');

const alertBox = document.getElementById('profileAlert');
const studentFields = document.getElementById('studentFields');
const teacherFields = document.getElementById('teacherFields');

function showMessage(message, type = 'success') {
  const element = document.createElement('div');
  element.className = `alert alert-${type}`;
  element.textContent = message;
  alertBox.replaceChildren(element);
}

async function loadProfile() {
  try {
    const user = await api.get('/users/me');
    localStorage.setItem('user', JSON.stringify(user));

    document.getElementById('avatarInitials').textContent = user.avatarInitials || '?';
    document.getElementById('profileName').textContent = user.name || '';

    const badge = document.getElementById('roleBadge');
    badge.textContent = user.role || '';
    badge.className = `badge badge-${user.role}`;

    document.getElementById('name').value = user.name || '';
    document.getElementById('email').value = user.email || '';
    document.getElementById('department').value = user.department || '';
    document.getElementById('bio').value = user.bio || '';

    if (user.role === 'student') {
      studentFields.classList.remove('hidden');
      teacherFields.classList.add('hidden');

      document.getElementById('studentId').value = user.studentId || '';
      document.getElementById('year').value = user.year || 1;
      document.getElementById('semester').value = user.semester || 1;
    } else {
      studentFields.classList.add('hidden');
      teacherFields.classList.remove('hidden');

      document.getElementById('teacherId').value = user.teacherId || '';
      document.getElementById('designation').value = user.designation || '';
    }
  } catch (err) {
    showMessage(`Failed to load profile: ${err.message}`, 'error');
  }
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const user = JSON.parse(localStorage.getItem('user'));

  const payload = {
    name: document.getElementById('name').value.trim(),
    department: document.getElementById('department').value.trim(),
    bio: document.getElementById('bio').value.trim(),
  };

  if (user.role === 'student') {
    payload.studentId = document.getElementById('studentId').value.trim();
    payload.year = Number(document.getElementById('year').value);
    payload.semester = Number(document.getElementById('semester').value);
  } else {
    payload.teacherId = document.getElementById('teacherId').value.trim();
    payload.designation = document.getElementById('designation').value.trim();
  }

  try {
    const updated = await api.put('/users/me', payload);
    localStorage.setItem('user', JSON.stringify(updated));
    showMessage('Profile updated successfully', 'success');
  } catch (err) {
    showMessage(`Failed to update profile: ${err.message}`, 'error');
  }
});

loadProfile();
