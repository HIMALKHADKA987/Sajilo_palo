const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const SERVER_URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4000}`;
const CLIENT_CALLBACK_DEFAULT = process.env.OAUTH_CLIENT_CALLBACK || 'http://localhost:5173/oauth/callback';

function signToken(user) {
  return jwt.sign({ uid: user._id.toString(), email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function buildCallbackPath(provider, redirect) {
  const base = `${SERVER_URL}/api/oauth/${provider}/callback`;
  if (redirect) return `${base}?redirect=${encodeURIComponent(redirect)}`;
  return base;
}

// Signed state payload to defend CSRF and carry redirect safely
function createState(provider, redirect) {
  const nonce = Math.random().toString(36).slice(2);
  const payload = JSON.stringify({ provider, redirect, nonce, ts: Date.now() });
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(payload).digest('base64url');
  const encoded = Buffer.from(payload).toString('base64url');
  return `${encoded}.${sig}`;
}

function verifyState(state, provider) {
  try {
    const [encoded, sig] = String(state || '').split('.');
    if (!encoded || !sig) return null;
    const payloadStr = Buffer.from(encoded, 'base64url').toString('utf8');
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(payloadStr).digest('base64url');
    if (sig !== expectedSig) return null;
    const payload = JSON.parse(payloadStr);
    if (payload.provider !== provider) return null;
    const ageMs = Date.now() - (payload.ts || 0);
    if (isNaN(ageMs) || ageMs > 10 * 60 * 1000) return null; // 10 minutes
    return payload;
  } catch {
    return null;
  }
}

router.get('/:provider/start', async (req, res) => {
  const provider = (req.params.provider || '').toLowerCase();
  const redirect = req.query.redirect || CLIENT_CALLBACK_DEFAULT;
  const state = createState(provider, redirect);
  const statePayload = verifyState(state, provider);
  try {
    if (provider === 'google') {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) return res.status(400).json({ error: 'Google OAuth not configured' });
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', buildCallbackPath('google', redirect));
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');
      authUrl.searchParams.set('state', state);
      return res.redirect(authUrl.toString());
    } else if (provider === 'facebook') {
      const clientId = process.env.FACEBOOK_CLIENT_ID;
      if (!clientId) return res.status(400).json({ error: 'Facebook OAuth not configured' });
      const authUrl = new URL('https://www.facebook.com/v17.0/dialog/oauth');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', buildCallbackPath('facebook', redirect));
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'email');
      authUrl.searchParams.set('state', state);
      return res.redirect(authUrl.toString());
    } else if (provider === 'apple') {
      const clientId = process.env.APPLE_CLIENT_ID;
      if (!clientId) return res.status(400).json({ error: 'Apple Sign In not configured' });
      const authUrl = new URL('https://appleid.apple.com/auth/authorize');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', buildCallbackPath('apple', redirect));
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('response_mode', 'query');
      authUrl.searchParams.set('scope', 'name email');
      if (statePayload?.nonce) authUrl.searchParams.set('nonce', statePayload.nonce);
      authUrl.searchParams.set('state', state);
      return res.redirect(authUrl.toString());
    } else {
      return res.status(400).json({ error: 'Unsupported provider' });
    }
  } catch (e) {
    console.error('OAuth start error:', e);
    return res.status(500).json({ error: 'Server error' });
  }
});

async function findOrCreateUser({ name, email, provider, providerId }) {
  let user = await User.findOne({ email });
  if (!user) {
    const bcrypt = require('bcrypt');
    const placeholder = `${provider}:${providerId}:${Math.random().toString(36).slice(2)}`;
    const passwordHash = await bcrypt.hash(placeholder, 10);
    user = await User.create({ name: name || email.split('@')[0], email, passwordHash });
  }
  return user;
}

router.get('/:provider/callback', async (req, res) => {
  const provider = (req.params.provider || '').toLowerCase();
  const code = req.query.code;
  const state = req.query.state;
  const validated = verifyState(state, provider);
  const redirect = validated?.redirect || CLIENT_CALLBACK_DEFAULT;
  if (!code || !state || !validated) return res.redirect(`${redirect}?error=${encodeURIComponent('invalid_state')}`);
  try {
    if (provider === 'google') {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      if (!clientId || !clientSecret) return res.status(400).json({ error: 'Google OAuth not configured' });
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: buildCallbackPath('google', redirect),
          grant_type: 'authorization_code',
        })
      });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok) return res.redirect(`${redirect}?error=${encodeURIComponent(tokenJson.error || 'google_token_error')}`);
      const accessToken = tokenJson.access_token;
      const uRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const u = await uRes.json();
      if (!uRes.ok || !u.email) return res.redirect(`${redirect}?error=${encodeURIComponent('google_userinfo_error')}`);
      const user = await findOrCreateUser({ name: u.name, email: u.email, provider: 'google', providerId: u.sub });
      const token = signToken(user);
      return res.redirect(`${redirect}?token=${encodeURIComponent(token)}`);
    } else if (provider === 'facebook') {
      const clientId = process.env.FACEBOOK_CLIENT_ID;
      const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;
      if (!clientId || !clientSecret) return res.status(400).json({ error: 'Facebook OAuth not configured' });
      const tokenUrl = new URL('https://graph.facebook.com/v17.0/oauth/access_token');
      tokenUrl.searchParams.set('client_id', clientId);
      tokenUrl.searchParams.set('client_secret', clientSecret);
      tokenUrl.searchParams.set('redirect_uri', buildCallbackPath('facebook', redirect));
      tokenUrl.searchParams.set('code', code);
      const tokenRes = await fetch(tokenUrl.toString());
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok) return res.redirect(`${redirect}?error=${encodeURIComponent(tokenJson.error?.message || 'facebook_token_error')}`);
      const accessToken = tokenJson.access_token;
      const userUrl = new URL('https://graph.facebook.com/me');
      userUrl.searchParams.set('fields', 'id,name,email');
      userUrl.searchParams.set('access_token', accessToken);
      const uRes = await fetch(userUrl.toString());
      const u = await uRes.json();
      if (!uRes.ok || !u.email) return res.redirect(`${redirect}?error=${encodeURIComponent('facebook_userinfo_error')}`);
      const user = await findOrCreateUser({ name: u.name, email: u.email, provider: 'facebook', providerId: u.id });
      const token = signToken(user);
      return res.redirect(`${redirect}?token=${encodeURIComponent(token)}`);
    } else if (provider === 'apple') {
      const clientId = process.env.APPLE_CLIENT_ID;
      const teamId = process.env.APPLE_TEAM_ID;
      const keyId = process.env.APPLE_KEY_ID;
      let privateKey = process.env.APPLE_PRIVATE_KEY;
      if (!clientId || !teamId || !keyId || !privateKey) return res.status(400).json({ error: 'Apple Sign In not configured' });
      privateKey = privateKey.replace(/\\n/g, '\n');
      const now = Math.floor(Date.now() / 1000);
      const clientSecret = jwt.sign({
        iss: teamId,
        iat: now,
        exp: now + 300,
        aud: 'https://appleid.apple.com',
        sub: clientId,
      }, privateKey, { algorithm: 'ES256', keyid: keyId });
      const tokenRes = await fetch('https://appleid.apple.com/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          grant_type: 'authorization_code',
          redirect_uri: buildCallbackPath('apple', redirect)
        })
      });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok) return res.redirect(`${redirect}?error=${encodeURIComponent(tokenJson.error || 'apple_token_error')}`);
      const idToken = tokenJson.id_token;
      let email = null, name = null, sub = null;
      if (idToken) {
        try {
          const payload = jwt.decode(idToken);
          email = payload?.email || null;
          sub = payload?.sub || null;
        } catch {}
      }
      if (!email) return res.redirect(`${redirect}?error=${encodeURIComponent('apple_email_missing')}`);
      const user = await findOrCreateUser({ name, email, provider: 'apple', providerId: sub || email });
      const token = signToken(user);
      return res.redirect(`${redirect}?token=${encodeURIComponent(token)}`);
    } else {
      return res.status(400).json({ error: 'Unsupported provider' });
    }
  } catch (e) {
    console.error('OAuth callback error:', e);
    return res.redirect(`${redirect}?error=${encodeURIComponent('server_error')}`);
  }
});

router.get('/demo-login', async (req, res) => {
  const redirect = req.query.redirect || CLIENT_CALLBACK_DEFAULT;
  try {
    const user = await findOrCreateUser({ name: 'Demo Google User', email: 'demo.google.user@example.com', provider: 'google', providerId: 'demo' });
    const token = signToken(user);
    return res.redirect(`${redirect}?token=${encodeURIComponent(token)}`);
  } catch (e) {
    console.error('Demo login error:', e);
    return res.redirect(`${redirect}?error=${encodeURIComponent('demo_login_error')}`);
  }
});

router.get('/config', (req, res) => {
  const providers = {
    google: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
    facebook: !!process.env.FACEBOOK_CLIENT_ID && !!process.env.FACEBOOK_CLIENT_SECRET,
    apple: !!process.env.APPLE_CLIENT_ID && !!process.env.APPLE_TEAM_ID && !!process.env.APPLE_KEY_ID && !!process.env.APPLE_PRIVATE_KEY,
  };
  res.json({ providers, callback: CLIENT_CALLBACK_DEFAULT });
});

module.exports = router;