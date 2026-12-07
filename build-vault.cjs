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

// Remove old encrypted files, then write new ones under random names.
for (const f of fs.readdirSync('vault/f')) fs.unlinkSync(path.join('vault/f', f));
const items = manifest.items.map(it => {
  const out = { ...it };
  if (it.file) {
    const data = fs.readFileSync(path.join(SRC, 'files', it.file));
    const id = crypto.randomBytes(9).toString('hex');
    fs.writeFileSync(`vault/f/${id}.bin`, seal(data));
    out.blob = id; out.size = data.length;
    delete out.file;
  }
  return out;
});
fs.writeFileSync('vault/data.bin', seal(Buffer.from(JSON.stringify({ ...manifest, items }), 'utf8')));
fs.writeFileSync('vault/meta.json', JSON.stringify(meta));

const html = `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>舊題庫（需密碼）｜資訊競賽學習空間</title><link rel="stylesheet" href="teaching.css"><link rel="stylesheet" href="sop.css"><style>
.lock{max-width:460px;margin:30px auto 60px;text-align:center}.lock input{font:inherit;padding:10px 14px;border:1px solid var(--line);border-radius:9px;width:100%;margin:12px 0}.lock .err{color:#b3261e;min-height:1.6em}
.v-sec{margin-bottom:26px}.v-sec h2{font-size:22px;margin:0 0 6px}.v-sec>p{color:var(--muted);margin:0 0 12px}.v-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.v-item{background:white;border:1px solid var(--line);border-radius:12px;padding:14px 16px}.v-item h3{font-size:16px;margin:0 0 4px}.v-item .m{font-size:12px;color:var(--muted)}.v-item p{font-size:14px;color:var(--muted);margin:6px 0}
.v-item button{font-size:13px;padding:5px 12px;margin-top:4px}.v-item img{max-width:100%;border-radius:6px;margin-top:6px;border:1px solid var(--line)}.tools{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px}.tools input{font:inherit;padding:7px 12px;border:1px solid var(--line);border-radius:8px;min-width:240px}
</style></head><body class="scratch">
<a class="skip" href="#main">跳至主要內容</a><header><a class="brand" href="index.html"><span class="brand-mark">⌘</span> 資訊競賽學習空間</a><nav aria-label="主要導覽"><a href="index.html">課程首頁</a><a href="scratch.html" aria-current="page">Scratch 競賽</a><a href="bdesigner.html">BDesigner 製作</a></nav></header>
<main id="main"><nav class="group-nav" aria-label="Scratch 導覽"><a href="scratch.html">← 返回 Scratch 競賽</a><a href="scratch-past-questions.html">公開題目彙整</a><a href="scratch-vault.html" aria-current="page">舊題庫（需密碼）</a></nav>
<section class="hero compact"><p class="eyebrow">校內訓練用 · 內容已加密</p><h1>各縣市舊題庫</h1><p class="lead">輸入密碼後才會在你的瀏覽器解密顯示。</p></section>
<section id="lock" class="panel lock"><h2>請輸入密碼</h2><form id="f"><label for="pw" class="muted">密碼由指導老師提供</label><input id="pw" type="password" autocomplete="current-password" required><button type="submit">解鎖</button></form><p class="err" id="err" aria-live="polite"></p></section>
<section id="box" hidden></section>
</main><footer>從讀題、實作到驗證，累積能說明的作品。<a href="https://github.com/taksito/chjs-it-adv">GitHub 教材庫 ↗</a></footer>
<script src="vault.js"></script></body></html>
`;
fs.writeFileSync('scratch-vault.html', html);
console.log(`Vault: ${items.length} items, ${items.filter(i => i.blob).length} encrypted files`);
