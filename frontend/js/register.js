
import { api, saveSession, redirectIfLoggedIn } from './api.js';
import { renderNav } from './nav.js';

redirectIfLoggedIn();
renderNav();

const form = document.getElementById('registerForm');
const alertBox = document.getElementById('alertBox');
const studentFields = document.getElementById('studentFields');
const teacherFields = document.getElementById('teacherFields');
const roleRadios = document.querySelectorAll('input[name="role"]');

function toggleRoleFields() {
  const selected = document.querySelector('input[name="role"]:checked')?.value;

  if (selected === 'student') {
    studentFields.classList.remove('hidden');
    teacherFields.classList.add('hidden');
  } else {
    studentFields.classList.add('hidden');
    teacherFields.classList.remove('hidden');
  }
}

roleRadios.forEach((radio) => {
  radio.addEventListener('change', toggleRoleFields);
});

function showError(message) {
  const element = document.createElement('div');
  element.className = 'alert alert-error';
  element.textContent = message;
  alertBox.replaceChildren(element);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.replaceChildren();

  const role = document.querySelector('input[name="role"]:checked')?.value;

  if (!role) {
    showError('Please select your account type.');
    return;
  }

  const payload = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value,
    department: document.getElementById('department').value.trim(),
    bio: document.getElementById('bio').value.trim(),
    role,
  };

  if (role === 'student') {
    payload.studentId = document.getElementById('studentId').value.trim();
    payload.year = Number(document.getElementById('year').value);
    payload.semester = Number(document.getElementById('semester').value);
  } else {
    payload.teacherId = document.getElementById('teacherId').value.trim();
    payload.designation = document.getElementById('designation').value.trim();
  }

  try {
    const data = await api.post('/auth/register', payload);
    saveSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    showError(err.message);
  }
});

toggleRoleFields();
