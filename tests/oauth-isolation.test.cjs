const { test, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const ts = require('typescript');

// Load the actual application TypeScript; only Next's request cookie context and
// Google's external SDK are substituted. No network or real email is used.
const originalLoad = Module._load;
const originalResolve = Module._resolveFilename;
const root = path.resolve(__dirname, '..');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'lre-oauth-test-'));
const users = ['faye', 'june', 'justin', 'assist'].map(name => ({
  email: 'test-' + name + '@lreproperty.com.au', password: 'not-a-real-password', role: 'user'
}));
Object.assign(process.env, {
  LISTINGS_DATA_DIR: data, PORTAL_SESSION_SECRET: 'test-only-portal-secret-0123456789abcdef',
  GMAIL_SESSION_SECRET: 'test-only-gmail-secret-0123456789abcdef',
  GOOGLE_CLIENT_ID: 'test-new-oauth-client', GOOGLE_CLIENT_SECRET: 'test-only-client-secret',
  GOOGLE_REDIRECT_URI: 'https://example.test/api/auth/google/callback',
  NEXT_PUBLIC_APP_URL: 'https://example.test',
  PORTAL_LOGIN_USERS_JSON: JSON.stringify(users),
  GMAIL_USER: 'legacy@example.test', GMAIL_REFRESH_TOKEN: 'legacy-global-token',
  GMAIL_APP_PASSWORD: 'legacy-fake-smtp'
});
let jar = new Map(), profile = {}, sent = [], exchanges = 0;
const cookieContext = {
  get: name => jar.has(name) ? { value: jar.get(name) } : undefined,
  set: (name, value) => jar.set(name, value), delete: name => jar.delete(name)
};
class OAuth2 {
  generateAuthUrl(opts) { return 'https://accounts.google.com/o/oauth2/auth?' + new URLSearchParams({ state: opts.state, login_hint: opts.login_hint }); }
  async getToken() { exchanges++; return { tokens: { access_token: 'access-synthetic', refresh_token: 'refresh-synthetic', expiry_date: Date.now() + 600_000 } }; }
  setCredentials(credentials) { this.credentials = credentials; }
  async refreshAccessToken() { return { credentials: { access_token: 'fresh-access', expiry_date: Date.now()+600000 } }; }
}
Module._resolveFilename = function(id, ...args) {
  return originalResolve.call(this, id.startsWith('@/') ? path.join(root, 'src', id.slice(2)) : id, ...args);
};
Module._load = function(id, ...args) {
  if (id === 'next/headers') return { cookies: async () => cookieContext };
  if (id === 'googleapis') return { google: { auth: { OAuth2 }, oauth2: () => ({ userinfo: { get: async () => ({ data: profile }) } }), gmail: ({auth}) => ({ users: { messages: { send: async req => { sent.push({...req, authAccessToken:auth.credentials.access_token}); return { data: { id: 'fake-message' } }; } } } }) } };
  return originalLoad.call(this, id, ...args);
};
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
}).outputText, file);
const portal = require('../src/lib/auth/portal-session.ts');
const gmail = require('../src/lib/gmail/session.ts');
const store = require('../src/lib/gmail/oauth-storage.ts');
const oauth = require('../src/app/api/auth/google/route.ts');
const cb = require('../src/app/api/auth/google/callback/route.ts');
const send = require('../src/app/api/gmail/send/route.ts');
const status = require('../src/app/api/gmail/status/route.ts');
const disconnect = require('../src/app/api/auth/google/disconnect/route.ts');
const smtp = require('../src/app/api/gmail/setup-smtp/route.ts');
const middleware = require('../src/middleware.ts');
const client = require('../src/lib/gmail/client.ts');
async function login(i) { await portal.setPortalSession({ email: users[i].email, role: 'user', loggedInAt: new Date().toISOString() }); }
async function start() { const res = await oauth.GET(); assert.equal(res.status, 307); return new URL(res.headers.get('location')).searchParams.get('state'); }
function callback(state) { return cb.GET({ nextUrl: new URL('https://example.test/api/auth/google/callback?code=fake&state=' + state) }); }
function token(i, extra={}) { return { access_token: 'access-' + i, refresh_token: 'refresh-' + i, email: users[i].email, client_id: process.env.GOOGLE_CLIENT_ID, ...extra }; }
function request(body, origin="https://example.test") { return { json: async () => body, headers:new Headers({origin}), nextUrl:new URL("https://example.test/api/gmail/send") }; }
const message = { to: ['recipient@example.test'], subject: 'Synthetic only', body: 'No actual send', reviewed: true };
beforeEach(() => { jar = new Map(); profile = {}; sent = []; exchanges = 0; for (const u of users) store.clearVolumeOAuthForEmail(u.email); });
after(() => { fs.rmSync(data, { recursive: true, force: true }); Module._load = originalLoad; Module._resolveFilename = originalResolve; });
test('no portal session: OAuth, status, send, disconnect, SMTP all denied; global refresh token ignored', async () => {
  assert.equal(await gmail.getGmailTokens(), null);
  for (const res of [await oauth.GET(), await callback('fake'), await status.GET(), await send.POST(request(message)), await disconnect.POST(), await smtp.POST()]) assert.equal(res.status, 401);
  assert.equal(sent.length, 0); assert.equal(exchanges, 0);
});
test('forged portal cookie rejected by actual session validator and middleware', async () => {
  jar.set(portal.PORTAL_COOKIE, 'fake.fake');
  assert.equal(await portal.getPortalSession(), null);
  const res = await middleware.middleware({ nextUrl: new URL('https://example.test/api/gmail/status'), cookies: cookieContext });
  assert.equal(res.status, 401);
});
test('signed but expired portal session rejected', async () => {
  await portal.setPortalSession({ email: users[0].email, role: 'user', loggedInAt: new Date(Date.now()-31*86400000).toISOString() });
  assert.equal(await portal.getPortalSession(), null);
});
test('signed but deleted/unknown employee rejected', async () => {
  await portal.setPortalSession({ email: 'deleted@example.test', role: 'super_admin', loggedInAt: new Date().toISOString() });
  assert.equal(await portal.getPortalSession(), null);
});
test('role is derived from existing employee record, not cookie role', async () => {
  await portal.setPortalSession({ email: users[0].email, role: 'super_admin', loggedInAt: new Date().toISOString() });
  assert.equal((await portal.getPortalSession()).role, 'user');
});
test('each of four distinct employees authorizes own verified Google mailbox and reads only own token', async () => {
  for (let i=0;i<4;i++) {
    await login(i);
    const st = await start();
    profile = { email: users[i].email.toUpperCase(), verified_email: true };
    assert.match((await callback(st)).headers.get('location'), /connected=1/);
    assert.equal((await gmail.getGmailTokens()).email, users[i].email);
  }
  for (let i=0;i<4;i++) { await login(i); assert.equal((await (await status.GET()).json()).email, users[i].email); }
});
test('different employee Google email cannot be bound or written', async () => {
  await login(0); const st = await start(); profile = { email: users[1].email, verified_email: true };
  assert.match((await callback(st)).headers.get('location'), /mailbox_mismatch/);
  assert.equal(await gmail.getGmailTokens(), null);
  await assert.rejects(gmail.setGmailTokens(token(1)), /mismatch/);
  assert.equal(store.readVolumeOAuthForEmail(users[1].email), null);
});
test('unverified or missing Google email denied', async () => {
  await login(0);
  for (const p of [{ email: users[0].email, verified_email: false }, { verified_email: true }]) {
    const st = await start(); profile = p;
    assert.match((await callback(st)).headers.get('location'), /oauth_failed/);
    assert.equal(await gmail.getGmailTokens(), null);
  }
});
test('state tampering, replay and account switch rejected before token exchange', async () => {
  await login(0); let st = await start();
  assert.match((await callback(st+'x')).headers.get('location'), /invalid_state/);
  assert.match((await callback(st)).headers.get('location'), /invalid_state/);
  st = await start(); await login(1);
  assert.match((await callback(st)).headers.get('location'), /invalid_state/);
  assert.equal(exchanges, 0);
});
test('old client, old cookie, legacy file and environment credentials cannot be used', async () => {
  await login(0);
  fs.writeFileSync(path.join(data,'gmail-oauth.json'), JSON.stringify(token(0)));
  jar.set(gmail.GMAIL_COOKIE, 'legacy-cookie-with-token');
  assert.equal(await gmail.getGmailTokens(), null);
  store.writeVolumeOAuthForEmail(users[0].email, token(0, { client_id: 'old-client' }));
  assert.equal(await gmail.getGmailTokens(), null);
  assert.equal((await send.POST(request(message))).status, 403); assert.equal(sent.length, 0);
});
test('cross-mailbox From denied; permitted mock send forces actual own From', async () => {
  await login(0); await gmail.setGmailTokens(token(0));
  assert.equal((await send.POST(request({...message, from: users[1].email}))).status, 403);
  assert.equal(sent.length, 0);
  assert.equal((await send.POST(request(message))).status, 200);
  assert.equal(sent.length, 1);
  assert.match(Buffer.from(sent[0].requestBody.raw,'base64url').toString(), /From: test-faye@lreproperty\.com\.au/);
  assert.equal(sent[0].userId, 'me');
});
test('header injection rejected even when called directly', async () => {
  await assert.rejects(client.sendGmailMessage(token(0), {to:'recipient@example.test', subject:'Hi\r\nBcc: victim@example.test', body:'test'}), /Invalid mail header/);
  assert.equal(sent.length, 0);
});
test('disconnect one employee does not disconnect another; no fallback', async () => {
  await login(0); await gmail.setGmailTokens(token(0));
  await login(1); await gmail.setGmailTokens(token(1));
  await disconnect.POST(); assert.equal(await gmail.getGmailTokens(), null);
  await login(0); assert.equal((await gmail.getGmailTokens()).email, users[0].email);
});
test('storage encrypted, per-email authenticated ciphertext and tampering rejected', async () => {
  await login(0); await gmail.setGmailTokens(token(0));
  const dir = path.join(data,'gmail-accounts-v2');
  const file = email => path.join(dir,crypto.createHash('sha256').update(email).digest('hex')+'.json');
  const raw = fs.readFileSync(file(users[0].email),'utf8');
  assert.ok(!raw.includes('refresh-0')); assert.ok(!raw.includes(users[0].email));
  fs.writeFileSync(file(users[1].email), raw);
  assert.equal(store.readVolumeOAuthForEmail(users[1].email), null);
  fs.writeFileSync(file(users[0].email), raw.replace(/"tag":"./, '"tag":"z'));
  assert.equal(await gmail.getGmailTokens(), null);
});
test('shared SMTP settings cannot be changed by an authenticated employee', async () => {
  await login(0);
  assert.equal((await smtp.POST()).status, 405);
  assert.equal((await smtp.DELETE()).status, 405);
  assert.equal(await gmail.getGmailTokens(), null);
});
test('logout removes OAuth state and legacy browser token', async () => {
  await login(0); const st = await start(); jar.set(gmail.GMAIL_COOKIE, 'legacy');
  await portal.clearPortalSession();
  assert.equal(jar.has(gmail.OAUTH_STATE_COOKIE), false);
  assert.equal(jar.has(gmail.GMAIL_COOKIE), false);
  assert.equal((await callback(st)).status, 401);
});
test('provider-side check verifies own email without sending', async () => {
  const check = require('../src/app/api/gmail/test/route.ts');
  await login(0); await gmail.setGmailTokens(token(0));
  profile = { email: users[0].email, verified_email: true };
  assert.equal((await (await check.GET()).json()).canSend, true);
  profile = { email: users[1].email, verified_email: true };
  assert.equal((await (await check.GET()).json()).canSend, false);
  assert.equal(sent.length, 0);
});

const team = require('../src/app/api/gmail/team-send/route.ts');
function teamRequest(body, origin='https://example.test') { return {json: async()=>body, headers:new Headers({origin}), nextUrl:new URL('https://example.test/api/gmail/team-send')}; }
test('team sharing requires authenticated owner, connected mailbox and same origin', async () => {
  assert.equal((await team.POST(teamRequest({enabled:true}))).status,401);
  await login(0); assert.equal((await team.POST(teamRequest({enabled:true}))).status,403);
  await gmail.setGmailTokens(token(0));
  assert.equal((await team.POST(teamRequest({enabled:true},'https://evil.example.test'))).status,403);
  assert.equal((await team.POST(teamRequest({enabled:true,email:users[1].email}))).status,400);
  assert.equal((await team.POST(teamRequest({enabled:true}))).status,200);
  assert.equal((await gmail.getGmailTokens()).team_send_enabled,true);
});
test('four independently authorized mailboxes may send from every consenting employee; exact selected token and audit', async () => {
  for (let i=0;i<4;i++) { await login(i); await gmail.setGmailTokens(token(i)); assert.equal((await team.POST(teamRequest({enabled:true}))).status,200); }
  for (let i=0;i<4;i++) {
    await login(i);
    const s=await (await status.GET()).json();
    assert.deepEqual(new Set(s.senders), new Set(users.map(u=>u.email)));
    assert.ok(!JSON.stringify(s).includes('refresh-'));
    for (let j=0;j<4;j++) {
      const res=await send.POST(request({...message,from:users[j].email}));
      assert.equal(res.status,200);
      const result=await res.json(); assert.equal(result.actor,users[i].email); assert.equal(result.sender,users[j].email);
      assert.ok(Buffer.from(sent.at(-1).requestBody.raw,'base64url').toString().includes('From: '+users[j].email+'\r\n'));
      assert.equal(sent.at(-1).authAccessToken,'access-'+j);
    }
  }
  assert.equal(sent.length,16);
  const lines=fs.readFileSync(path.join(data,'gmail-send-audit.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  const events=lines.filter(x=>x.status==='sent');
  assert.ok(events.some(x=>x.actor===users[0].email && x.sender===users[3].email));
  assert.ok(!JSON.stringify(lines).includes('refresh-'));
});
test('unshared, revoked, disconnected, external or unknown senders denied; no fallback', async () => {
  await login(1); await gmail.setGmailTokens(token(1));
  await login(0); assert.equal((await send.POST(request({...message,from:users[1].email}))).status,403);
  await login(1); await team.POST(teamRequest({enabled:true})); await login(0);
  assert.equal((await send.POST(request({...message,from:users[1].email}))).status,200);
  await login(1); await team.POST(teamRequest({enabled:false})); await login(0);
  assert.equal((await send.POST(request({...message,from:users[1].email}))).status,403);
  await login(1); await team.POST(teamRequest({enabled:true})); await disconnect.POST(); await login(0);
  assert.equal((await send.POST(request({...message,from:users[1].email}))).status,403);
  assert.equal((await send.POST(request({...message,from:'external@example.test'}))).status,403);
  assert.equal((await send.POST(request({...message,from:'unknown@lreproperty.com.au'}))).status,403);
  assert.equal((await send.POST(request(message))).status,403);
  assert.equal(sent.length,1);
});
test('reconnecting a mailbox resets team authorization', async () => {
  await login(1); await gmail.setGmailTokens(token(1));
  await team.POST(teamRequest({enabled:true})); await gmail.setGmailTokens(token(1));
  await login(0); assert.equal((await send.POST(request({...message,from:users[1].email}))).status,403);
});

test('cross-origin requests and invalid JSON types cannot trigger a send', async () => {
  await login(0); await gmail.setGmailTokens(token(0));
  assert.equal((await send.POST(request(message,'https://evil.example.test'))).status,403);
  assert.equal((await send.POST(request({...message,from:{email:users[0].email}}))).status,400);
  assert.equal((await send.POST(request({...message,to:[123]}))).status,400);
  assert.equal(sent.length,0);
});
test('audit storage failure prevents sending even with authorized token', async () => {
  await login(0); await gmail.setGmailTokens(token(0));
  const file=path.join(data,'gmail-send-audit.jsonl');
  if(fs.existsSync(file)) fs.unlinkSync(file);
  fs.mkdirSync(file);
  try { assert.equal((await send.POST(request(message))).status,500); assert.equal(sent.length,0); }
  finally {fs.rmdirSync(file);}
});

test('reverse proxy localhost callback uses trusted public origin on success and errors', async () => {
  await login(0); const st=await start();
  profile={email:users[0].email,verified_email:true};
  const call=state=>cb.GET({nextUrl:new URL('https://localhost:8080/api/auth/google/callback?code=fake&state='+state)});
  assert.equal((await call(st)).headers.get('location'),'https://example.test/settings/gmail?connected=1');
  assert.equal((await call(st)).headers.get('location'),'https://example.test/settings/gmail?error=invalid_state');
});
test('unauthenticated proxy request redirects to public login, not localhost or spoofed host', async () => {
  for(const origin of ['https://localhost:8080','https://untrusted.example']){
    const res=await middleware.middleware({nextUrl:new URL(origin+'/faye'),url:origin+'/faye',cookies:cookieContext});
    assert.equal(res.headers.get('location'),'https://example.test/login?next=%2Ffaye');
  }
});

const listingStorage = require('../src/lib/storage/server-listings.ts');
const listingRoute = require('../src/app/api/listings/[id]/route.ts');
const { createEmptyListing } = require('../src/lib/listing-factory.ts');
const { composeEmailBody, bodyOverride } = require('../src/lib/workflow-email-body.ts');
function bodyRequest(key, body, origin='https://example.test') {
  return { headers:new Headers({origin}), nextUrl:new URL('https://localhost:8080/api/listings/test'), json:async()=>({emailBodyKey:key,emailBody:body}) };
}
function listingContext(id) { return {params:Promise.resolve({id})}; }
test('email editor preserves listing and step isolation, exact body, template and other fields', async () => {
  await login(0);
  const a=createEmptyListing({id:'synthetic-a',propertyAddress:'Synthetic A',workflowEmailAdditionalContent:{'ad-fee':'existing extra'}});
  const b=createEmptyListing({id:'synthetic-b',propertyAddress:'Synthetic B'});
  await Promise.all([listingStorage.saveListing(a),listingStorage.saveListing(b)]);
  const text='Edited bilingual body\n\n你好，客户！\nRegards';
  const saved=await listingRoute.PATCH(bodyRequest('ad-fee',text),listingContext(a.id));
  assert.equal(saved.status,200);
  const reloaded=await listingStorage.getListingById(a.id);
  assert.equal(bodyOverride(reloaded,'ad-fee'),text);
  assert.equal(bodyOverride(reloaded,'sold-update'),null);
  assert.equal(bodyOverride(await listingStorage.getListingById(b.id),'ad-fee'),null);
  assert.equal(reloaded.propertyAddress,a.propertyAddress);
  assert.equal(reloaded.offerInstructionSentAt,'');
  assert.deepEqual(reloaded.auditTrail,JSON.parse(JSON.stringify(a.auditTrail)));
  assert.equal(composeEmailBody('original template',bodyOverride(reloaded,'ad-fee'),'existing extra'),text+'\n\nexisting extra');
  assert.equal(composeEmailBody('original template',null),'original template');
});
test('email editor handles concurrent separate saves, stale full listing writes, reset and empty body', async () => {
  await login(0);
  const item=createEmptyListing({id:'synthetic-concurrent',propertyAddress:'Synthetic'});
  await listingStorage.saveListing(item);
  await Promise.all([
    listingRoute.PATCH(bodyRequest('offer-instruction','offer text'),listingContext(item.id)),
    listingRoute.PATCH(bodyRequest('inline:custom-123','custom text'),listingContext(item.id)),
    listingStorage.saveListing({...item,vendorName:'Synthetic Vendor'}),
  ]);
  let persisted=await listingStorage.getListingById(item.id);
  assert.equal(bodyOverride(persisted,'offer-instruction'),'offer text');
  assert.equal(bodyOverride(persisted,'inline:custom-123'),'custom text');
  assert.equal(persisted.vendorName,'Synthetic Vendor');
  await listingRoute.PATCH(bodyRequest('offer-instruction',''),listingContext(item.id));
  persisted=await listingStorage.getListingById(item.id);
  assert.equal(composeEmailBody('template',bodyOverride(persisted,'offer-instruction')),'');
  await listingRoute.PATCH(bodyRequest('offer-instruction',null),listingContext(item.id));
  persisted=await listingStorage.getListingById(item.id);
  assert.equal(composeEmailBody('template',bodyOverride(persisted,'offer-instruction')),'template');
  assert.equal(bodyOverride(persisted,'inline:custom-123'),'custom text');
});
test('email editor API denies unauthenticated, wrong origin, malformed, oversize and missing listing', async () => {
  assert.equal((await listingRoute.PATCH(bodyRequest('ad-fee','test'),listingContext('synthetic-a'))).status,401);
  await login(0);
  assert.equal((await listingRoute.PATCH(bodyRequest('ad-fee','test','https://untrusted.example'),listingContext('synthetic-a'))).status,403);
  for (const [key,value] of [['__proto__','bad'],['ad-fee',{}],['ad-fee','x'.repeat(100001)]]) {
    assert.equal((await listingRoute.PATCH(bodyRequest(key,value),listingContext('synthetic-a'))).status,400);
  }
  assert.equal((await listingRoute.PATCH(bodyRequest('ad-fee','test'),listingContext('missing'))).status,404);
  assert.equal(sent.length,0);
});

const configUsers = require('../src/lib/auth/portal-config.ts');
const adminAccounts = require('../src/app/api/admin-accounts/route.ts');
const signIn = require('../src/app/api/auth/portal/login/route.ts');
const forgot = require('../src/app/api/auth/portal/forgot-password/route.ts');
const reset = require('../src/app/api/auth/portal/reset-password/route.ts');
const resetService = require('../src/lib/auth/password-reset.ts');
const passwordLib = require('../src/lib/auth/portal-password.ts');
function authRequest(body,origin="https://example.test",email="") {
  return {headers:new Headers({origin}),nextUrl:new URL("https://localhost:8080/api/admin-accounts?email="+encodeURIComponent(email)),json:async()=>body};
}
test('employee administration, password hashing, temporary password, email reset and session revocation', async () => {
  const faye='faye@lreproperty.com.au', staff='test-admin@lreproperty.com.au', other='test-disabled@lreproperty.com.au';
  const former='legacy-password-only-test', initial='Temporary-123!', updated='Unique-new-password-123!';
  configUsers.savePortalCredentials([{email:faye,password:former,role:'admin'},{email:staff,password:former,role:'admin'},{email:other,password:former,role:'user'}]);
  assert.equal(configUsers.getPortalUser(faye).role,'super_admin');
  assert.notEqual(configUsers.getPortalUser(staff).password,former);
  assert.equal(passwordLib.verifyPortalPassword(former,configUsers.getPortalUser(staff).password),true);
  assert.equal((await signIn.POST(authRequest({email:staff,password:former}))).status,200);
  const oldStaffCookie=jar.get(portal.PORTAL_COOKIE);
  assert.equal((await adminAccounts.GET()).status,403);
  assert.equal((await adminAccounts.PATCH(authRequest({email:staff,password:initial}))).status,403);
  assert.equal((await signIn.POST(authRequest({email:faye,password:former}))).status,200);
  const adminCookie=jar.get(portal.PORTAL_COOKIE);
  const safe=await (await adminAccounts.GET()).json();
  assert(!JSON.stringify(safe).includes('scrypt$'));
  assert.equal((await adminAccounts.PATCH(authRequest({email:staff,password:initial},'https://untrusted.test'))).status,403);
  assert.equal((await adminAccounts.PATCH(authRequest({email:faye,disabled:true}))).status,400);
  assert.equal((await adminAccounts.DELETE(authRequest({},'https://example.test',faye))).status,400);
  assert.equal((await adminAccounts.PATCH(authRequest({email:staff,password:initial}))).status,200);
  assert.equal(configUsers.getPortalUser(staff).role,'admin');
  jar.set(portal.PORTAL_COOKIE,oldStaffCookie);
  assert.equal(await portal.getPortalSession(),null);
  assert.equal((await signIn.POST(authRequest({email:staff,password:former}))).status,401);
  const temp=await signIn.POST(authRequest({email:staff,password:initial}));
  assert.equal(temp.status,403); assert.equal((await temp.json()).requiresReset,true);
  assert.equal(await portal.getPortalSession(),null);
  store.writeVolumeOAuthForEmail(faye,{access_token:'fake',refresh_token:'fake-refresh',email:faye,client_id:process.env.GOOGLE_CLIENT_ID,team_send_enabled:true});
  // Password reset is sent only through the mocked Gmail SDK and only to an existing staff address.
  assert.equal((await forgot.POST(authRequest({email:staff}))).status,200);
  assert.equal(sent.length,1);
  const raw=Buffer.from(sent[0].requestBody.raw,'base64url').toString();
  assert(raw.includes('To: '+staff)); assert(raw.includes('From: '+faye));
  const secret=raw.match(/#token=([A-Za-z0-9_-]{43})/)[1];
  const savedUser=configUsers.getPortalUser(staff);
  assert(savedUser.resetHash&&!JSON.stringify(savedUser).includes(secret));
  await forgot.POST(authRequest({email:staff})); await forgot.POST(authRequest({email:'unknown@lreproperty.com.au'})); await forgot.POST(authRequest({email:'outside@example.test'}));
  assert.equal(sent.length,1);
  assert.equal((await reset.POST(authRequest({token:secret,password:updated},'https://evil.test'))).status,403);
  assert.equal((await reset.POST(authRequest({token:secret,password:updated}))).status,200);
  assert.equal((await reset.POST(authRequest({token:secret,password:'Another-password-123'}))).status,400);
  assert.equal((await signIn.POST(authRequest({email:staff,password:updated}))).status,200);
  const currentStaffCookie=jar.get(portal.PORTAL_COOKIE);
  store.writeVolumeOAuthForEmail(staff,{access_token:'fake',refresh_token:'fake-refresh',email:staff,client_id:process.env.GOOGLE_CLIENT_ID,team_send_enabled:true});
  jar.set(portal.PORTAL_COOKIE,adminCookie);
  assert.equal((await adminAccounts.PATCH(authRequest({email:staff,disabled:true}))).status,200);
  assert.equal(store.readVolumeOAuthForEmail(staff),null);
  assert.equal((await (await status.GET()).json()).senders.includes(staff),false);
  jar.set(portal.PORTAL_COOKIE,currentStaffCookie);
  assert.equal(await portal.getPortalSession(),null);
  assert.equal((await signIn.POST(authRequest({email:staff,password:updated}))).status,401);
  jar.set(portal.PORTAL_COOKIE,adminCookie);
  assert.equal((await adminAccounts.PATCH(authRequest({email:staff,disabled:false}))).status,200);
  assert.equal((await adminAccounts.DELETE(authRequest({},'https://example.test',staff))).status,200);
  assert.equal(configUsers.getPortalUser(staff),null);
  assert.equal((await adminAccounts.POST(authRequest({email:staff,password:initial,role:'user'}))).status,200);
  jar.set(portal.PORTAL_COOKIE,currentStaffCookie);
  assert.equal(await portal.getPortalSession(),null);
  assert.equal(store.readVolumeOAuthForEmail(staff),null);
  // Expired tokens, disabled accounts and corrupted user data fail closed.
  const expired='A'.repeat(43);
  configUsers.savePortalCredentials(configUsers.getPortalCredentials().map(u=>u.email===other?{...u,resetHash:crypto.createHash('sha256').update(expired).digest('hex'),resetExpiresAt:Date.now()-1000}:u));
  assert.equal(resetService.completePasswordReset(expired,updated),false);
});

const signatureApi = require('../src/app/api/settings/signature/route.ts');
const signatureStore = require('../src/lib/signature/storage.ts');
const signatureFormat = require('../src/lib/signature/format.ts');
test('signature settings require active identity and same origin, reject attempts to edit email or another employee', async () => {
  configUsers.savePortalCredentials(users);
  const fields={name:'Synthetic Staff',phone:'000 123 456',signOff:'Kind regards,',showLogo:false};
  assert.equal((await signatureApi.GET()).status,401);
  assert.equal((await signatureApi.PUT(request(fields))).status,401);
  await login(0);
  assert.equal((await signatureApi.PUT(request(fields,'https://evil.test'))).status,403);
  assert.equal((await signatureApi.PUT(request({...fields,email:users[1].email}))).status,400);
  assert.equal((await signatureApi.PUT(request({...fields,name:'Bad\nName'}))).status,400);
  assert.equal((await signatureApi.PUT(request({...fields,showLogo:'true'}))).status,400);
  assert.equal((await signatureApi.PUT(request(fields))).status,200);
  assert.deepEqual((await (await signatureApi.GET()).json()).signature,{email:users[0].email,...fields});
  await login(1);
  assert.notEqual((await (await signatureApi.GET()).json()).signature.name,fields.name);
  assert.equal(signatureStore.readSignature(users[0].email).name,fields.name);
});

test('four-by-four signature matches authorized selected sender in actual mocked Gmail MIME, optional inline logo and BCC included', async () => {
  for(let i=0;i<4;i++){
    await login(i);
    const fields={name:'Synthetic Sender '+i,phone:'000 555 000'+i,signOff:'Kind regards,',showLogo:i%2===1};
    await signatureApi.PUT(request(fields));
    await gmail.setGmailTokens(token(i));
    await team.POST(teamRequest({enabled:true}));
  }
  for(let i=0;i<4;i++){
    await login(i);
    const view=await (await status.GET()).json();
    for(let j=0;j<4;j++){
      const from=users[j].email;
      assert.equal(view.signatures[from].name,'Synthetic Sender '+j);
      const res=await send.POST(request({...message,from,signatureVersion:view.signatureVersions[from],bcc:['bcc@example.test'],body:'Hello\n\nKind regards,\nFaye Wang\nL Real Estate'}));
      assert.equal(res.status,200);
      const raw=Buffer.from(sent.at(-1).requestBody.raw,'base64url').toString();
      assert.match(raw,/Content-Type: multipart\/alternative/);
      assert.equal(view.signatures[from].showLogo,j%2===1);
      assert.equal(/Content-ID: <lre-email-signature-logo>/.test(raw),j%2===1);
      assert.equal(/Content-Type: image\/png/.test(raw),j%2===1);
      assert.ok(!raw.includes('L Real Estate\r\n'));
      assert.ok(!raw.includes('<br>L Real Estate'));
      assert.ok(raw.includes('From: '+from+'\r\n'));
      assert.ok(raw.includes('Bcc: bcc@example.test\r\n'));
      assert.ok(raw.includes('Synthetic Sender '+j));
      assert.ok(raw.includes(signatureFormat.signatureDisplayEmail(from)));
      assert.ok(raw.includes('000 555 000'+j));
      assert.ok(!raw.includes('Faye Wang'));
      assert.equal(sent.at(-1).authAccessToken,'access-'+j);
    }
  }
  assert.equal(sent.length,16);
});

test('signature preview revision invalidated by owner edit and unauthorized sender profiles hidden', async()=>{
  await login(0); await gmail.setGmailTokens(token(0));
  await login(1); await gmail.setGmailTokens(token(1)); await team.POST(teamRequest({enabled:true}));
  await login(0); const view=await (await status.GET()).json();
  assert.ok(view.signatures[users[1].email]);
  assert.ok(!view.signatures[users[2].email]);
  await login(1); const {email:_, ...senderFields}=view.signatures[users[1].email]; assert.equal((await signatureApi.PUT(request({...senderFields,showLogo:!senderFields.showLogo}))).status,200);
  await login(0);
  assert.equal((await send.POST(request({...message,from:users[1].email,signatureVersion:view.signatureVersions[users[1].email]}))).status,409);
  assert.equal(sent.length,0);
});

test('legacy bilingual signoffs are removed; HTML stays escaped; unrelated body text remains intact',()=>{
  const legacy='Hello\n\nKind Regards,\n\nFaye Wang\nSales Consultant\nL Real Estate\n\n---\n\n你好\n\n此致\n王菲（Faye Wang）\nL Real Estate';
  assert.equal(signatureFormat.stripLegacySignature(legacy),'Hello\n\n---\n\n你好');
  assert.equal(signatureFormat.stripLegacySignature('Faye Wang called the vendor.'),'Faye Wang called the vendor.');
  const html=signatureFormat.signatureHtml('<script>alert(1)</script>',{email:'test@example.test',name:'<img>',phone:'',signOff:'Regards,',showLogo:false},'test-cid');
  assert.ok(html.includes('&lt;script&gt;')); assert.ok(html.includes('&lt;img&gt;'));
  assert.ok(!html.includes('<script>'));
});

test('signature domain branding capitalizes only L, preserving mailbox identity and other domains',()=>{
  const email='test-faye@lreproperty.com.au';
  const sig={email,name:'Synthetic',phone:'',signOff:'Regards,',showLogo:false};
  assert.equal(signatureFormat.signatureDisplayEmail(email),'test-faye@Lreproperty.com.au');
  assert.equal(signatureFormat.signatureDisplayEmail('Test@LREPROPERTY.COM.AU'),'Test@Lreproperty.com.au');
  assert.equal(signatureFormat.signatureDisplayEmail('someone@example.test'),'someone@example.test');
  assert.ok(signatureFormat.signatureText(sig).includes('test-faye@Lreproperty.com.au'));
  assert.ok(signatureFormat.signatureHtml('Hello',sig,'test-cid').includes('test-faye@Lreproperty.com.au'));
  assert.equal(sig.email,email);
});

test('four existing production account defaults omit company information and extra logo',()=>{
  for (const [name,expected] of [['faye','Faye Wang'],['june','June'],['justin','Justin'],['assist','Assist']]) {
    const email=name+'@lreproperty.com.au';
    const sig=signatureStore.readSignature(email);
    assert.equal(sig.name,expected);
    assert.equal(sig.showLogo,false);
    assert.equal(signatureFormat.signatureText(sig),'Kind regards,\n'+expected+'\n'+name+'@Lreproperty.com.au');
    assert.ok(!signatureFormat.signatureHtml('Hello',sig,'test-cid').includes('<img'));
  }
});

test('legacy saved profiles preserve personal details, omit duplicate office phone and default logo off',()=>{
  const email='legacy-profile@example.test';
  const file=path.join(data,'email-signatures',crypto.createHash('sha256').update(email).digest('hex')+'.json');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const legacy={name:'Existing Name',phone:'0412 345 678',signOff:'Best wishes,'};
  fs.writeFileSync(file,JSON.stringify(legacy));
  assert.deepEqual(signatureStore.readSignature(email),{email,...legacy,showLogo:false});
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),legacy);
  for(const phone of ['03 9077 9775','(03) 9077-9775','+61 3 9077 9775']){
    fs.writeFileSync(file,JSON.stringify({...legacy,phone}));
    assert.equal(signatureStore.readSignature(email).phone,'');
  }
  const sig=signatureStore.writeSignature(email,{...legacy,showLogo:true});
  assert.equal(signatureStore.readSignature(email).showLogo,true);
  assert.ok(signatureFormat.signatureHtml('Hello',sig,'test-cid').includes('cid:test-cid'));
  assert.equal(signatureStore.writeSignature(email,{...legacy,showLogo:false}).showLogo,false);
  assert.equal(signatureStore.readSignature(email).showLogo,false);
});
