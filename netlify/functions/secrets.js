// Keep the demo data on the server and release it only after verifying a login.
import { hasValidAccessToken } from '../../server/auth.js';
 
const secrets = [
  { name: 'Cookie Recipe', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { name: 'Secret Sauce', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { name: 'Inside Information', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
];

export default async (request) => {
  // Keep secret data out of browser and shared HTTP caches.
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { ...headers, Allow: 'GET' } });
  }
  if (!await hasValidAccessToken(request)) {
    return Response.json({ error: 'Authentication required' }, {
      status: 401,
      headers: { ...headers, 'WWW-Authenticate': 'Bearer' }
    });
  }
  return Response.json(secrets, { headers });
};

export const config = { path: '/api/secrets' };
