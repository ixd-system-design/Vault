// public/auth.js

// Starts the Auth0 browser session and handles the return from Universal Login.
export async function initializeAuth() {
  const response = await fetch('/api/auth-config');
  // The config endpoint returns 503 with JSON null when setup is incomplete.
  if (response.status === 503 && (await response.json().catch(() => undefined)) === null) {
    return null;
  }
  if (!response.ok) throw new Error('Auth0 configuration is unavailable.');
  const { domain, clientId, audience } = await response.json();
  const client = await window.auth0.createAuth0Client({
    domain,
    clientId,
    authorizationParams: { audience, redirect_uri: location.origin }
  });

  const query = new URLSearchParams(location.search);
  const returningFromLogin = query.has('state') && (query.has('code') || query.has('error'));
  let loginResult;
  if (returningFromLogin) {
    try {
      await client.handleRedirectCallback();
      loginResult = 'success';
    } catch {
      loginResult = 'failed';
    } finally {
      // Remove Auth0's one-time callback parameters from the address bar.
      history.replaceState(history.state, '', '/');
    }
  }
  return { client, loginResult };
}
