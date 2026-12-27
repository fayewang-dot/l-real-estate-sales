const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), os=require('node:os'), path=require('node:path'), c=require('node:crypto'), z=require('node:zlib');
const {restore}=require('../scripts/restore-migration.cjs');
const secret='synthetic-only-test-secret-0123456789';
const raw=Buffer.from('[{"id":"synthetic-1"},{"id":"synthetic-2"}]');
function envelope(data=raw) {
  const iv=c.randomBytes(12), cipher=c.createCipheriv('aes-256-gcm',c.createHash('sha256').update('lre-migration-v1:'+secret).digest(),iv);
  const ct=Buffer.concat([cipher.update(z.gzipSync(data)),cipher.final()]);
  return [iv,cipher.getAuthTag(),ct].map(x=>x.toString('base64url')).join('.')+'.'+c.createHash('sha256').update(data).digest('hex');
}
function fixture(t) { const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lre-migrate-')); t.after(()=>fs.rmSync(dir,{recursive:true,force:true})); return {LISTINGS_DATA_DIR:dir,PORTAL_SESSION_SECRET:secret,LRE_MIGRATION_BACKUP_V2:envelope()}; }
test('recovery preserves exact bytes and is idempotent',t=>{const env=fixture(t);assert.equal(restore(env),'restored verified listings');const f=path.join(env.LISTINGS_DATA_DIR,'listings.json');assert.deepEqual(fs.readFileSync(f),raw);fs.writeFileSync(f,'[{"id":"new"}]');assert.equal(restore(env),'existing listings preserved');assert.equal(fs.readFileSync(f,'utf8'),'[{"id":"new"}]');});
test('wrong key, tampered tag and mismatched hash fail closed',t=>{const env=fixture(t);assert.throws(()=>restore({...env,PORTAL_SESSION_SECRET:'different-synthetic-secret-012345678901'}));const e=env.LRE_MIGRATION_BACKUP_V2.split('.');e[1]='AAAAAAAAAAAAAAAAAAAAAA';assert.throws(()=>restore({...env,LRE_MIGRATION_BACKUP_V2:e.join('.')}));assert.throws(()=>restore({...env,LRE_MIGRATION_BACKUP_V2:env.LRE_MIGRATION_BACKUP_V2.slice(0,-64)+'0'.repeat(64)}));assert.equal(fs.existsSync(path.join(env.LISTINGS_DATA_DIR,'listings.json')),false);});
test('malformed payload and invalid existing data fail closed',t=>{const env=fixture(t);assert.throws(()=>restore({...env,LRE_MIGRATION_BACKUP_V2:envelope(Buffer.from('{}'))}));fs.writeFileSync(path.join(env.LISTINGS_DATA_DIR,'listings.json'),'{}');assert.throws(()=>restore(env));});
test('Railway migration without actual mount must refuse to start',t=>{const env=fixture(t);assert.throws(()=>restore({...env,RAILWAY_ENVIRONMENT:'production'}),/not a mounted volume/);});
test('no migration variable is a no-op',()=>assert.equal(restore({}),'not configured'));
