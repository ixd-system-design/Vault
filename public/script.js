// script.js
// This file is loaded in the browser.
// It handles the user interface and calls the server for secret data.
 
import { initializeAuth } from './auth.js';

// define variables for the DOM elements 
const landing = document.querySelector('#landing');
const home = document.querySelector('#home');
const enterVault = document.querySelector('#enter-vault');
const leaveVault = document.querySelector('#leave-vault');
const vault = document.querySelector('#vault'); 
const vaultStatus = document.querySelector('#vault-status');
const authStatus = document.querySelector('#auth-status');
const items = document.querySelector('#items');
const itemTemplate = document.querySelector('#secret-item');
const login = document.querySelector('#login');
const logout = document.querySelector('#logout');
const avatar = document.querySelector('#avatar');
const accountName = document.querySelector('#account-name');
const accountEmail = document.querySelector('#account-email');
const guestAvatar = '/user.svg';

// define variables for the Auth0 client, user profile, and vault state
let auth;
let user;
let inVault = false;

// Show the current account and its available sign-in action.
function renderAccount() {
  accountName.textContent = user?.name || (user ? 'Signed in' : 'Guest');
  accountEmail.textContent = user?.email || '';
  accountEmail.hidden = !user?.email;
  avatar.src = user?.picture ?? guestAvatar;
  login.hidden = !auth || Boolean(user);
  logout.hidden = !user;
}

// If the avatar image fails to load, fall back to a guest avatar.
avatar.addEventListener('error', () => {
  if (avatar.getAttribute('src') !== guestAvatar) avatar.src = guestAvatar;
});

// Render a list of secret items using a copy of the template for each item.
function renderSecrets(secrets) {
  items.replaceChildren();
  for (const secret of secrets) {
    const item = itemTemplate.content.cloneNode(true);
    const link = item.querySelector('a');
    link.textContent = secret.name;
    const url = secret.url;
    if (url) link.href = url;
    items.append(item);
  }
}

// Ask Auth0 for a token and use it to fetch the secrets from the API.
async function fetchSecrets() {
  const token = await auth.getTokenSilently().catch(() => null);
  if (!token) return null;
  const response = await fetch('/api/secrets', {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Request failed');
  return response.json();
}

// Open the Vault and load secrets for a signed-in visitor.
async function showVault() {
  if (inVault || !user) return;
  inVault = true;
  landing.hidden = true;
  vault.hidden = false;
  vaultStatus.textContent = 'Opening the Vault…';
  try {
    const secrets = await fetchSecrets();
    if (!inVault) return;
    if (secrets === null) {
      user = null;
      hideVault();
      renderAccount();
      authStatus.textContent = 'Your session could not open the Vault. Log in again.';
      return;
    }
    renderSecrets(secrets);
    vaultStatus.textContent = secrets.length ? '' : 'The Vault is empty.';
  } catch {
    if (inVault) {
      vaultStatus.textContent = 'Could not load the Vault. Reload the page to try again.';
    }
  }
   
}

// Return home and clear secrets from the page.
function hideVault() {
  if (!inVault) return;
  inVault = false;
  landing.hidden = false;
  vault.hidden = true;
  items.replaceChildren();
}
// Start the login flow by redirecting to Auth0's Universal Login page.
async function startLogin() {
  login.disabled = true;
  enterVault.disabled = true;
  authStatus.textContent = '';
  try {
    await auth.loginWithRedirect();
  } catch {
    authStatus.textContent = 'Could not open login. Try again.';
    login.disabled = false;
    enterVault.disabled = false;
  }
}

// Set up the event listeners for the buttons.
enterVault.addEventListener('click', () => {
  if (user) showVault();
  else startLogin();
});
home.addEventListener('click', hideVault);
leaveVault.addEventListener('click', hideVault);
login.addEventListener('click', startLogin);

// Remove the visible data before ending the session and returning home.
logout.addEventListener('click', async () => {
  logout.disabled = true;
  enterVault.disabled = true;
  authStatus.textContent = '';
  hideVault();
  try {
    await auth.logout({ logoutParams: { returnTo: location.origin } });
  } catch {
    authStatus.textContent = 'Could not log out. Try again.';
    logout.disabled = false;
    enterVault.disabled = false;
  }
});

try {
  // Initialize the Auth0 client 
  const session = await initializeAuth();
  // Look for a session
  if (session) {
    // If the user is signed in, get their profile and show the Vault.
    user = await session.client.isAuthenticated() ? await session.client.getUser() : null;
    auth = session.client;
    if (session.loginResult === 'success' && user) showVault();
    if (session.loginResult === 'failed') authStatus.textContent = 'Could not complete login. Try again.';
  } else {
    // The Auth0 configuration is not yet set up, so show a notice to the user.
    const notice = document.querySelector('#auth-setup-notice');
    authStatus.replaceChildren(notice.content.cloneNode(true));
  }
} catch {
  authStatus.textContent = 'Could not start sign-in. If you’re working locally, use npm run dev and reload the page.';
}

renderAccount();
enterVault.disabled = !auth;
