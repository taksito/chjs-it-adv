// Build the password-protected past-question vault (舊題庫).
//   VAULT_PASSWORD=... node build-vault.cjs
// Input : private/vault/manifest.json + private/vault/files/*   (gitignored, never committed)
// Output: vault/meta.json, vault/data.bin, vault/f/*.bin, scratch-vault.html
// Everything under vault/ is AES-256-GCM ciphertext. The key comes from the password via
// PBKDF2-SHA256, so the public repo and site reveal no titles, summaries or files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const password = process.env.VAULT_PASSWORD;
if (!password) { console.error('Set VAULT_PASSWORD'); process.exit(1); }
const SRC = 'private/vault';
const manifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
const ITER = 310000;

// Keep the same salt across rebuilds so unchanged files keep the same key.
fs.mkdirSync('vault/f', { recursive: true });
let meta = fs.existsSync('vault/meta.json') ? JSON.parse(fs.readFileSync('vault/meta.json', 'utf8')) : null;
if (!meta) meta = { v: 1, salt: crypto.randomBytes(16).toString('base64'), iter: ITER };
const key = crypto.pbkdf2Sync(password, Buffer.from(meta.salt, 'base64'), meta.iter, 32, 'sha256');
const seal = buf => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]);
};

const unseal = buf => {
  const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(-16));
  return Buffer.concat([d.update(buf.subarray(12, -16)), d.final()]);
};
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');

// Index existing ciphertext by plaintext hash, so unchanged files are kept as they are
// (no repo churn) and identical files are stored once. A wrong password fails here,
// before anything is written.
const blobs = new Map();
for (const f of fs.readdirSync('vault/f')) blobs.set(sha(unseal(fs.readFileSync(path.join('vault/f', f)))), f.slice(0, -4));
const used = new Set();
const items = manifest.items.map(it => {
  const out = { ...it };
  if (it.file) {
    const data = fs.readFileSync(path.join(SRC, 'files', it.file));
    const hash = sha(data);
    let id = blobs.get(hash);
    if (!id) {
      id = crypto.randomBytes(9).toString('hex');
      fs.writeFileSync(`vault/f/${id}.bin`, seal(data));
      blobs.set(hash, id);
    }
    used.add(`${id}.bin`);
    out.blob = id; out.size = data.length;
    delete out.file;
  }
  return out;
});
for (const f of fs.readdirSync('vault/f')) if (!used.has(f)) fs.unlinkSync(path.join('vault/f', f));
const pageHtml = fs.readFileSync(path.join(SRC, 'page.html'), 'utf8');
const renderCode = `const {data, open, $} = ctx;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', odt: 'application/vnd.oasis.opendocument.text', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sb3: 'application/x.scratch.sb3', txt: 'text/plain' };
` + fs.readFileSync(path.join(SRC, 'render.js'), 'utf8') + '\nrender();';
fs.writeFileSync('vault/data.bin', seal(Buffer.from(JSON.stringify({ title: '各縣市舊題庫｜資訊競賽學習空間', html: pageHtml, code: renderCode, data: { ...manifest, items } }), 'utf8')));
fs.writeFileSync('vault/meta.json', JSON.stringify(meta));

const html = `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>受保護頁面</title><link rel="stylesheet" href="teaching.css"><link rel="stylesheet" href="sop.css"><link rel="stylesheet" href="vault.css"></head><body class="scratch">
<main id="main"><section id="lock" class="panel lock"><h1>受保護頁面</h1><form id="f"><label for="pw" class="muted">請輸入密碼</label><input id="pw" type="password" autocomplete="current-password" required><button type="submit">解鎖</button></form><p class="err" id="err" aria-live="polite"></p></section></main>
<script src="vault.js"></script></body></html>
`;
fs.writeFileSync('scratch-vault.html', html);
console.log(`Vault: ${items.length} items, ${used.size} encrypted files`);
