// auth.js
// Shares the public Auth0 settings and verifies access tokens on the server.

// we rely on the jose library to verify the signature and claims of a JWT access token
// see also: https://www.npmjs.com/package/jose
import { createRemoteJWKSet, jwtVerify } from 'jose';

// Netlify loads these settings from .env in local development.
const domain = process.env.AUTH0_DOMAIN;
const clientId = process.env.AUTH0_CLIENT_ID;

// Use this exact public identifier when registering the API in Auth0.
const audience = '/api/secrets';

// ensure AUTH0_DOMAIN is a hostname, such as example.us.auth0.com.
const hostnamePattern = /^[a-z0-9.-]+$/i;
const validDomain = Boolean(domain) && hostnamePattern.test(domain);

let issuer = null;
let signingKeys = null;
export let auth0Config = null;

if (validDomain && clientId) {
  // The issuer is the full URL Auth0 puts in the token.
  issuer = `https://${domain}/`;
  auth0Config = { domain, clientId, audience };

  // jose uses Auth0's public keys to check the token signature.
  const signingKeysUrl = new URL('.well-known/jwks.json', issuer);
  signingKeys = createRemoteJWKSet(signingKeysUrl);
}

// Accept a signed, current access token for this API from a Vault user.
export async function hasValidAccessToken(request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || !signingKeys) return false;

  try {
    const { payload } = await jwtVerify(token, signingKeys, {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp']
    });
    const tokenClient = payload.azp ?? payload.client_id;
    const subject = payload.sub;
    // A subject ending in @clients identifies an app acting without a signed-in user.
    const hasUser = typeof subject === 'string' && subject.length > 0 && !subject.endsWith('@clients');
    return tokenClient === clientId && hasUser;
  } catch {
    return false;
  }
}
