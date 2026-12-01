// Share the three public settings the SPA needs to start Auth0.
import { auth0Config } from '../../server/auth.js';

export default (request) => {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { ...headers, Allow: 'GET' } });
  }
  return Response.json(auth0Config, { status: auth0Config ? 200 : 503, headers });
};

export const config = { path: '/api/auth-config' };
