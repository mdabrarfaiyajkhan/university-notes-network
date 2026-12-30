
import { api, saveSession, redirectIfLoggedIn } from './api.js';
import { renderNav } from './nav.js';

redirectIfLoggedIn();
renderNav();

const form = document.getElementById('loginForm');
const alertBox = document.getElementById('alertBox');

function showError(message) {
  const element = document.createElement('div');
  element.className = 'alert alert-error';
  element.textContent = message;
  alertBox.replaceChildren(element);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.replaceChildren();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const data = await api.post('/auth/login', { email, password });
    saveSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    showError(err.message);
  }
});
