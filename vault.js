'use strict';
// Generic loader: everything shown after unlocking (layout, text, code) is inside the encrypted payload.
(function () {
  const $ = id => document.getElementById(id);
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let key = null;
  async function derive(pw) {
    const meta = await fetch('vault/meta.json', { cache: 'no-cache' }).then(r => r.json());
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(meta.salt), iterations: meta.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function open(url) {
    const buf = new Uint8Array(await fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }));
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  }
  async function unlock(k) {
    key = k;
    const p = JSON.parse(new TextDecoder().decode(await open('vault/data.bin')));
    try { sessionStorage.setItem('vaultKey', JSON.stringify(await crypto.subtle.exportKey('jwk', key))); } catch (e) { /* storage unavailable */ }
    document.title = p.title;
    document.getElementById('main').innerHTML = p.html;
    new Function('ctx', p.code)({ data: p.data, open, $ });
  }
  $('f').addEventListener('submit', async e => {
    e.preventDefault(); $('err').textContent = '解鎖中…';
    try { await unlock(await derive($('pw').value)); }
    catch (err) { $('err').textContent = '密碼不正確'; key = null; }
  });
  (async () => {
    try {
      const jwk = JSON.parse(sessionStorage.getItem('vaultKey') || 'null');
      if (jwk) await unlock(await crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, true, ['decrypt']));
    } catch (e) { sessionStorage.removeItem('vaultKey'); }
  })();
})();
