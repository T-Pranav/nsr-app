// NSR – customer OTP for driver egg sales. The customer gets an SMS with the eggs, trays, cash and empty trays,
// and reads the OTP back to the driver. Stateless: the OTP is bound by HMAC to the sale figures and expires in 10 minutes.
// Netlify environment variables (none are sent to the browser):
//   SMS_PROVIDER   msg91 | fast2sms | textlocal | generic
//   SMS_API_KEY    provider key / auth key
//   SMS_SENDER     DLT sender ID (6 letters)
//   SMS_TEMPLATE_ID DLT template ID (msg91 flow id / fast2sms message id)
//   SMS_TEXT       exact DLT-approved text with {otp} {name} {eggs} {trays} {cash} {empty} {bill} (textlocal / generic)
//   SMS_URL        generic only: GET url with {phone} {text} {sender} {template} {key}
//   SMS_OTP_SECRET optional signing secret (defaults to SMS_API_KEY)
const E = process.env, PROJECT = E.FIREBASE_PROJECT || 'nsr-poultry-farms';
const FS = E.FS_URL || `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const JWKS_URL = E.JWKS_URL || 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let keys = null, keysAt = 0;
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function verify(tok) {
  const p = tok.split('.'); if (p.length !== 3) return null;
  const head = JSON.parse(new TextDecoder().decode(b64(p[0]))), body = JSON.parse(new TextDecoder().decode(b64(p[1])));
  if (head.alg !== 'RS256') return null;
  if (!keys || Date.now() - keysAt > 36e5) { keys = (await (await fetch(JWKS_URL)).json()).keys; keysAt = Date.now(); }
  const jwk = keys.find(k => k.kid === head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]));
  const now = Date.now() / 1000;
  if (!ok || body.aud !== PROJECT || body.iss !== 'https://securetoken.google.com/' + PROJECT || body.exp < now || body.iat > now + 300) return null;
  if (!body.sub || (body.firebase || {}).sign_in_provider === 'anonymous') return null;
  return body.sub;
}
const sv = f => f ? (f.stringValue ?? f.integerValue ?? f.booleanValue ?? null) : null;
async function hmac(msg) {
  const secret = E.SMS_OTP_SECRET || E.SMS_API_KEY;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Buffer.from(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))).toString('base64url');
}
const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
async function sendSms(phone, v) {
  const P = (E.SMS_PROVIDER || '').toLowerCase(), text = fill(E.SMS_TEXT || 'NSR Poultry: {name}, you received {eggs} eggs ({trays} trays), paid Rs {cash}, returned {empty} empty trays. OTP {otp}', v);
  let r;
  if (P === 'msg91') r = await fetch('https://control.msg91.com/api/v5/flow/', { method: 'POST', headers: { authkey: E.SMS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ template_id: E.SMS_TEMPLATE_ID, short_url: '0', recipients: [{ mobiles: '91' + phone, ...v }] }) });
  else if (P === 'fast2sms') r = await fetch('https://www.fast2sms.com/dev/bulkV2', { method: 'POST', headers: { authorization: E.SMS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ route: 'dlt', sender_id: E.SMS_SENDER, message: E.SMS_TEMPLATE_ID, variables_values: [v.name, v.eggs, v.trays, v.cash, v.empty, v.otp].join('|'), flash: 0, numbers: phone }) });
  else if (P === 'textlocal') r = await fetch('https://api.textlocal.in/send/', { method: 'POST', body: new URLSearchParams({ apikey: E.SMS_API_KEY, numbers: '91' + phone, sender: E.SMS_SENDER || '', message: text }) });
  else if (P === 'generic' && E.SMS_URL) r = await fetch(fill(E.SMS_URL, { phone, text: encodeURIComponent(text), sender: E.SMS_SENDER || '', template: E.SMS_TEMPLATE_ID || '', key: E.SMS_API_KEY || '' }));
  else return { ok: false, error: 'sms-not-configured' };
  const body = await r.text().catch(() => '');
  if (!r.ok || /"(return|status)"\s*:\s*(false|"failure"|"error")/i.test(body)) return { ok: false, error: 'sms-failed ' + r.status + ' ' + body.slice(0, 120) };
  return { ok: true };
}

export default async req => {
  if (req.method !== 'POST') return json({ error: 'post-only' }, 405);
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  let uid = null; try { uid = await verify(tok); } catch (e) {}
  if (!uid) return json({ error: 'sign-in' }, 401);
  let b = {}; try { b = await req.json(); } catch (e) { return json({ error: 'bad-request' }, 400); }
  const me = await fetch(FS + '/users/' + uid, { headers: { Authorization: 'Bearer ' + tok } }); if (!me.ok) return json({ error: 'no-user' }, 403);
  const role = sv(((await me.json()).fields || {}).role);
  if (!['drv', 'lift', 'chk', 'admin'].includes(role)) return json({ error: 'not-allowed' }, 403);
  if (!E.SMS_PROVIDER || !(E.SMS_OTP_SECRET || E.SMS_API_KEY)) return json({ error: 'sms-not-configured' }, 503);
  const phone = String(b.phone || '').replace(/\D/g, '').slice(-10), key = String(b.key || '').slice(0, 300);
  if (!/^[6-9]\d{9}$/.test(phone) || !key) return json({ error: 'bad-phone' }, 400);
  if (b.action === 'send') {
    const otp = String(Math.floor(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000))), exp = Date.now() + 10 * 60e3, nonce = crypto.randomUUID();
    const v = b.v || {}, s = await sendSms(phone, { otp, name: String(v.name || '').slice(0, 30), eggs: +v.eggs || 0, trays: +v.trays || 0, cash: +v.cash || 0, empty: +v.empty || 0, bill: +v.bill || 0 });
    if (!s.ok) return json({ error: s.error }, 502);
    return json({ token: [exp, nonce, await hmac(['otp', phone, key, otp, exp, nonce].join('|'))].join('.') });
  }
  if (b.action === 'verify') {
    const [exp, nonce, sig] = String(b.token || '').split('.'), otp = String(b.otp || '');
    if (!exp || +exp < Date.now()) return json({ error: 'expired' }, 400);
    if (sig !== await hmac(['otp', phone, key, otp, exp, nonce].join('|'))) return json({ error: 'wrong-otp' }, 400);
    const at = Date.now(); return json({ ok: true, at, stamp: await hmac(['ok', phone, key, at].join('|')) });
  }
  return json({ error: 'bad-action' }, 400);
};
export const config = { path: '/api/sms-otp' };
