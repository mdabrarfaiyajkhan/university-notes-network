
import { getStoredUser, logout } from './api.js';

export function renderNav(activePage) {
  const user = getStoredUser();
  const navContainer = document.getElementById('navbar');

  if (!navContainer) return;

  const loggedInLinks = `
    <div class="nav-links">
      <a href="dashboard.html" class="${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a>
      <a href="notes.html" class="${activePage === 'notes' ? 'active' : ''}">Browse Notes</a>
      <a href="profile.html" class="${activePage === 'profile' ? 'active' : ''}">My Profile</a>
    </div>
    <div class="nav-user">
      <span id="navUserName">👋 </span>
      <button class="btn btn-outline" id="logoutBtn">Logout</button>
    </div>
  `;

  const loggedOutLinks = `
    <div class="nav-links"></div>
    <div class="nav-user">
      <a href="index.html" class="btn btn-outline">Login</a>
      <a href="register.html" class="btn btn-primary">Sign Up</a>
    </div>
  `;

  navContainer.innerHTML = `
    <div class="container">
      <a href="${user ? 'dashboard.html' : 'index.html'}" class="brand">📚 CampusNotes</a>
      ${user ? loggedInLinks : loggedOutLinks}
    </div>
  `;

  if (user) {
    const nameElement = document.getElementById('navUserName');
    const firstName = String(user.name || '').trim().split(/\s+/)[0];

    if (nameElement) {
      nameElement.textContent = firstName;
    }
  }

  const logoutBtn = document.getElementById('logoutBtn');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
}
