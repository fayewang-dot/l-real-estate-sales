/* One-time Railway migration: restore only when the destination is absent. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

function restore(env = process.env) {
  const backup = env.LRE_MIGRATION_BACKUP_V2;
  if (!backup) return 'not configured';
  const dir = path.resolve(env.LISTINGS_DATA_DIR || env.DATA_DIR || path.join(process.cwd(), 'data'));
  if (env.RAILWAY_ENVIRONMENT) {
    const mounts = fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').map(line => line.split(' ')[4]);
    if (!mounts.includes(dir)) throw Error('Migration data directory is not a mounted volume');
  }
  const secret = env.PORTAL_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) throw Error('Migration secret unavailable');
  const match = backup.match(/^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([a-f0-9]{64})$/);
  if (!match) throw Error('Invalid migration envelope');
  const [, iv, tag, ciphertext, expected] = match;
  const key = crypto.createHash('sha256').update('lre-migration-v1:' + secret).digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  const data = zlib.gunzipSync(Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]), {maxOutputLength: 20 * 1024 * 1024});
  if (crypto.createHash('sha256').update(data).digest('hex') !== expected) throw Error('Migration checksum mismatch');
  if (!Array.isArray(JSON.parse(data.toString('utf8')))) throw Error('Invalid migration listings format');
  fs.mkdirSync(dir, {recursive:true, mode:0o700});
  const dest = path.join(dir, 'listings.json');
  if (fs.existsSync(dest)) {
    if (!Array.isArray(JSON.parse(fs.readFileSync(dest, 'utf8')))) throw Error('Existing listings invalid; refusing to overwrite');
    return 'existing listings preserved';
  }
  const tmp = path.join(dir, '.migration-' + crypto.randomUUID());
  try {
    fs.writeFileSync(tmp, data, {mode:0o600, flag:'wx'});
    fs.linkSync(tmp, dest); // fails rather than overwriting an existing file
  } finally { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); }
  if (crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex') !== expected) throw Error('Restored data checksum mismatch');
  return 'restored verified listings';
}
if (require.main === module) {
  try { console.log('Migration: ' + restore()); }
  catch { console.error('Migration safety check failed; service will not start'); process.exit(1); }
}
module.exports = {restore};
