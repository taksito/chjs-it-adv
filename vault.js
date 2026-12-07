'use strict';
// Decrypts vault/ in the browser. Nothing readable is stored on the server.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let key = null, data = null;
  const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', odt: 'application/vnd.oasis.opendocument.text', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sb3: 'application/x.scratch.sb3', txt: 'text/plain' };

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
    data = JSON.parse(new TextDecoder().decode(await open('vault/data.bin')));
    try { sessionStorage.setItem('vaultKey', JSON.stringify(await crypto.subtle.exportKey('jwk', key))); } catch (e) { /* storage unavailable */ }
    render();
  }
  function render() {
    $('lock').hidden = true;
    const box = $('box'); box.hidden = false;
    const secs = data.sections.map(s => {
      const items = data.items.filter(i => i.sec === s.id);
      if (!items.length) return '';
      return `<section class="v-sec" data-sec="${esc(s.id)}"><h2>${esc(s.title)}</h2>${s.note ? `<p>${esc(s.note)}</p>` : ''}<div class="v-grid">${items.map(i => `<article class="v-item" data-q="${esc((i.title + ' ' + (i.region || '') + ' ' + (i.summary || '')).toLowerCase())}"><h3>${esc(i.title)}</h3><div class="m">${esc([i.region, i.year, i.kind].filter(Boolean).join('｜'))}</div>${i.summary ? `<p>${esc(i.summary)}</p>` : ''}${i.link ? `<a href="${esc(i.link)}" target="_blank" rel="noopener">開啟連結 ↗</a>` : ''}${i.blob ? `<button type="button" data-b="${i.blob}" data-n="${esc(i.name)}">${/\.(png|jpe?g)$/i.test(i.name) ? '顯示圖片' : /\.pdf$/i.test(i.name) ? '開啟 PDF' : '下載檔案'}</button> <span class="m">${(i.size / 1048576).toFixed(1)} MB</span>` : ''}</article>`).join('')}</div></section>`;
    }).join('');
    box.innerHTML = `<div class="tools"><input id="q" type="search" placeholder="搜尋縣市、題目或關鍵字"><button type="button" id="lockbtn">登出</button></div><p class="muted">${esc(data.note || '')}</p>${secs}`;
    $('q').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('.v-item').forEach(a => { a.hidden = q && !a.dataset.q.includes(q); }); });
    $('lockbtn').addEventListener('click', () => { sessionStorage.removeItem('vaultKey'); location.reload(); });
    box.addEventListener('click', async e => {
      const b = e.target.closest('button[data-b]'); if (!b) return;
      const name = b.dataset.n, ext = (name.split('.').pop() || '').toLowerCase();
      const label = b.textContent; b.disabled = true; b.textContent = '解密中…';
      try {
        const blob = new Blob([await open(`vault/f/${b.dataset.b}.bin`)], { type: MIME[ext] || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') { const img = document.createElement('img'); img.src = url; img.alt = name; b.replaceWith(img); return; }
        if (ext === 'pdf') { window.open(url, '_blank', 'noopener'); }
        else { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
      } catch (err) { alert('檔案無法解密或下載：' + err.message); }
      b.disabled = false; b.textContent = label;
    });
  }
  $('f').addEventListener('submit', async e => {
    e.preventDefault(); $('err').textContent = '解鎖中…';
    try { await unlock(await derive($('pw').value)); $('err').textContent = ''; }
    catch (err) { $('err').textContent = '密碼不正確'; key = null; }
  });
  (async () => {
    try {
      const jwk = JSON.parse(sessionStorage.getItem('vaultKey') || 'null');
      if (jwk) await unlock(await crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, true, ['decrypt']));
    } catch (e) { sessionStorage.removeItem('vaultKey'); }
  })();
})();
