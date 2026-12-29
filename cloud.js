window.escHtml = function(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};
window.validateImageFile = function(f) {
  if (!f || !f.type || !f.type.startsWith('image/')) return 'Plik nie jest obrazem.';
  if (f.size > 10 * 1024 * 1024) return 'Zdjęcie "' + f.name + '" przekracza 10 MB.';
  return null;
};
const SB_URL = 'https://' + 'fycguvqnsqcolygidike' + '.supabase.co';
const SB_KEY = 'sb_publishable_4iyk3EuBWiX42GZfk5dOTQ_AP7MNAKt';
var sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;
window.allPhotos = []; window.currentAlbum = 'Ogólny'; window.lbList = []; window.lbIdx = 0; window.visibleCount = 24; window.activeSearchQuery = '';

window.unlockAdminBtn = function() {
  
  const b = document.getElementById('nav-admin');
  if (b) { b.style.setProperty('display', 'inline-block', 'important'); if (b.parentElement) b.parentElement.style.setProperty('display', 'block', 'important'); }
};
window.toggleNewAlbumInput = function() {
  const s = document.getElementById('albumSelect'), i = document.getElementById('newAlbumName');
  if (s && i) {
    i.style.display = (s.value === '__NEW__') ? 'block' : 'none';
    if (s.value === '__NEW__') {
      i.focus();
      i.oninput = () => { window._pendingNewAlbum = i.value.trim(); };
    }
  }
};
function updateAlbumDropdown(sel) {
  const s = document.getElementById('albumSelect'); if (!s) return;
  const albums = [...new Set(['Ogólny', 'TEST', ...allPhotos.map(p => String(p.album_name || '').split(' / ')[0].trim())])].filter(Boolean).sort();
  s.innerHTML = albums.map(x => `<option value="${escHtml(x)}">${escHtml(x)}</option>`).join('') + '<option value="__NEW__">+ Utwórz nowy album...</option>';
  if (sel && albums.includes(sel)) s.value = sel;
  toggleNewAlbumInput();
}
window.executePhotoSearch = function() {
  const inp = document.getElementById('photoSearchInput');
  window.activeSearchQuery = (inp?.value || '').replace(/\D/g, ''); inp?.blur();
  visibleCount = 24; renderAlbum();
};
window.updateSearchClearBtn = function() {
  const inp = document.getElementById('photoSearchInput'), btn = document.getElementById('clearSearchBtn');
  if (!inp || !btn) return;
  const has = inp.value.trim().length > 0;
  btn.disabled = !has;
  btn.style.background = has ? '#b91c1c' : '#2a2522';
  btn.style.color = has ? '#ffffff' : '#777777';
  btn.style.borderColor = has ? '#b91c1c' : '#555555';
  btn.style.cursor = has ? 'pointer' : 'not-allowed';
};
window.clearPhotoSearch = function() {
  const inp = document.getElementById('photoSearchInput');
  if (inp) { inp.value = ''; inp.focus(); }
  window.activeSearchQuery = ''; updateSearchClearBtn(); visibleCount = 24; renderAlbum();
};
window.updateAdminUI = function(isA) {
  const l = document.getElementById('adminLoginBox'), p = document.getElementById('adminPanelBox');
  if (l) l.style.display = isA ? 'none' : 'block';
  if (p) p.style.display = isA ? 'block' : 'none';
  if (isA) loadBlacklist();
};
window.adminLogin = async function() {
  const email = document.getElementById('admEmail')?.value.trim(), password = document.getElementById('admPass')?.value;
  if (!email || !password) return alert('Wpisz e-mail i hasło!');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return alert('Błąd logowania: ' + error.message);
  document.getElementById('siteLockOverlay')?.classList.remove('active');
  document.documentElement.classList.add('jaga-adm-ok'); window._jagaAdminUnlockedInTab = true; updateAdminUI(true); window.syncAdminNavVisibility?.(); await loadPhotos(); window.buildFullSettingsTab?.();
};
window.adminLogout = async function() { await sb.auth.signOut(); updateAdminUI(false); };
window.switchAdmTab = function(n) { ['photos','blacklist','lock'].forEach(t => { const e = document.getElementById('admTab-'+t); if (e) e.style.display = (t===n?'block':'none'); }); };
window.loadPhotos = async function(keep) {
  const { data } = await sb.from('photos').select('*').order('photo_number', { ascending: true });
  allPhotos = data || []; updateAlbumDropdown(keep); renderAlbum(); renderAdminPhotos();
};
window.renderAlbum = function() {};
window.likePhoto = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  if (liked.includes(id)) return alert('Już polubiono!');
  liked.push(id); localStorage.setItem('jaga_likes', JSON.stringify(liked));
  await sb.rpc('like_photo', { p_id: id }); await loadPhotos();
};
window.uploadAdminPhotos = async function() {
  const files = document.getElementById('newPhotoFiles').files; if (!files.length) return alert('Wybierz zdjęcia!');
  const s = document.getElementById('albumSelect'); let alb = (s && s.value === '__NEW__') ? document.getElementById('newAlbumName').value.trim() : (s ? s.value : 'Ogólny');
  if (!alb) return alert('Wpisz nazwę albumu!');
  const desc = (document.getElementById('newPhotoDesc')?.value || '').trim();
  const used = new Set(allPhotos.map(p => Number(p.photo_number)));
  const btn = document.getElementById('btnUpload'); btn.disabled = true; btn.innerText = 'Wysyłanie...';
  let added = 0;
  for (let f of files) { const vErr = validateImageFile(f); if (vErr) { alert(vErr); continue; }
    let n = 1; while (used.has(n)) n++; used.add(n);
    const path = Date.now() + '_' + n + '.' + (f.name.split('.').pop() || 'jpg');
    const { error: e } = await sb.storage.from('album-photos').upload(path, f);
    if (e) { alert('Błąd pliku: ' + e.message); continue; }
    const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
    const { error: dbe } = await sb.from('photos').insert({ album_name: alb, photo_number: n, image_url: pub.publicUrl, storage_path: path, description: desc });
    if (dbe) { alert('Błąd bazy: ' + dbe.message); continue; }
    added++;
  }
  document.getElementById('newPhotoFiles').value = ''; if (document.getElementById('newAlbumName')) document.getElementById('newAlbumName').value = ''; if (document.getElementById('newPhotoDesc')) document.getElementById('newPhotoDesc').value = '';
  btn.disabled = false; btn.innerText = 'Wyślij zdjęcia do albumu';
  await loadPhotos(alb);
  if (added > 0) alert('Dodano zdjęć: ' + added + ' do albumu: ' + alb);
};
window.renderAdminPhotos = function() {
  const box = document.getElementById('adminPhotoGrid'); if (!box) return;
  const srt = [...allPhotos].sort((a, b) => Number(a.photo_number) - Number(b.photo_number));
  box.innerHTML = srt.map(p => `<div class="admin-photo-card" data-photo-id="${p.id}"><img src="${p.image_url}"><div style="font-size:0.85rem;margin-bottom:4px;"><strong>Nr ${p.photo_number}</strong> (${escHtml(p.album_name)}) • ♥ ${p.likes}</div><div style="font-size:0.78rem;color:#ccc;margin-bottom:8px;">${p.description ? escHtml(p.description) : '<em>Brak legendy</em>'}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;"><button onclick="replacePhotoFile(${p.id},'${p.storage_path}',${p.photo_number})" style="padding:6px;background:#d4af37;color:#141110;border:none;font-weight:600;cursor:pointer;">Wymień</button><button onclick="editPhotoDesc(${p.id})" style="padding:6px;cursor:pointer;">Opis</button><button onclick="movePhoto(${p.id},'${p.album_name.replace(/'/g,"\\'")}')" style="padding:6px;cursor:pointer;">Przenieś</button><button onclick="deletePhoto(${p.id},'${p.storage_path}')" style="padding:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">Usuń</button></div></div>`).join('');
};
window.openJagaInstantInput = function(title, initialVal, allowEmpty, onSave) { const triggerBtn = document.activeElement;
  document.getElementById('jagaInstantBox')?.remove();
  const orig = String(initialVal ?? '');
  let liveText = orig, done = false, kbdOpened = false;
  const startH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const ov = document.createElement('div');
  ov.id = 'jagaInstantBox';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.82);z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;padding:24px 14px;';
  ov.innerHTML = '<form id="jagaInstantForm" style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:16px;width:100%;max-width:420px;box-shadow:0 12px 35px rgba(0,0,0,0.85);"><div style="color:#facc15;font-size:14px;font-weight:700;margin-bottom:8px;">' + escHtml(title) + '</div><input type="text" id="jagaInstantInp" enterkeyhint="go" autocomplete="off" style="width:100%;padding:12px;border-radius:8px;border:1.5px solid #C59B48;background:#141110;color:#fff;font-size:16px;box-sizing:border-box;"><button type="submit" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;" tabindex="-1">OK</button></form>';
  document.body.appendChild(ov);
  const frm = document.getElementById('jagaInstantForm');
  const inp = document.getElementById('jagaInstantInp');
  inp.value = orig;

  inp.addEventListener('input', () => { liveText = String(inp.value ?? ''); });
  inp.addEventListener('compositionend', () => { liveText = String(inp.value ?? ''); });

  const finishWithDelay = (saveWanted) => {
    if (done) return;
    done = true;
    setTimeout(async () => {
      const latest = String(inp.value ?? liveText).trim();
      const origTrim = orig.trim();
      try { localStorage.setItem('jaga_last_edited_text', latest); } catch (e) {}
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onVp);
      inp.blur();
      ov.remove();
      if (saveWanted && (allowEmpty || latest) && latest !== origTrim) await onSave(latest); setTimeout(() => { if (triggerBtn && document.body.contains(triggerBtn)) triggerBtn.scrollIntoView({ block: 'center' }); }, 140);
    }, 90);
  };

  const onVp = () => {
    if (!window.visualViewport) return;
    const h = window.visualViewport.height;
    if (h < startH - 80) kbdOpened = true;
    else if (kbdOpened && h >= startH - 40) finishWithDelay(true);
  };
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onVp);
  frm.addEventListener('submit', (e) => { e.preventDefault(); finishWithDelay(true); });
  inp.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.keyCode === 13) && !e.isComposing) { e.preventDefault(); finishWithDelay(true); } else if (e.key === 'Escape') { e.preventDefault(); finishWithDelay(false); } });
  inp.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); finishWithDelay(true); } });
  inp.addEventListener('blur', () => finishWithDelay(true));
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) { e.preventDefault(); finishWithDelay(true); } });
  inp.focus();
  if (orig.length > 0) inp.setSelectionRange(orig.length, orig.length);
};

window.editPhotoDesc = function(id) {
  const p = allPhotos.find(x => x.id === id);
  if (!p) return;
  window.openJagaInstantInput('Legenda dla zdjęcia Nr ' + (p.photo_number || '') + ':', p.description || '', true, async (clean) => {
    await sb.from('photos').update({ description: clean }).eq('id', id); await loadPhotos(); setTimeout(() => { const btn = document.querySelector('#adminPhotoGrid .admin-photo-card[data-photo-id="' + id + '"] button[onclick*="editPhotoDesc"]'); if (btn) btn.scrollIntoView({ block: 'center' }); }, 150);
  });
};
window.replacePhotoFile = function(id, oldP, num) { const i = document.createElement('input'); i.type='file'; i.accept='image/*'; i.onchange = async () => { const f=i.files[0]; if(!f)return; const path=Date.now()+'_'+num+'.'+(f.name.split('.').pop()||'jpg'); const {error:e}=await sb.storage.from('album-photos').upload(path,f); if(e)return alert(e.message); const {data:pub}=sb.storage.from('album-photos').getPublicUrl(path); await sb.from('photos').update({image_url:pub.publicUrl,storage_path:path}).eq('id',id); if(oldP&&oldP!==path)await sb.storage.from('album-photos').remove([oldP]); await loadPhotos(); alert('Zdjęcie Nr '+num+' wymienione!'); }; i.click(); };
window.movePhoto = function(id, oldA) {
  document.getElementById('jagaMoveModal')?.remove();
  const selVal = document.getElementById('albumSelect')?.value;
  const typedNew = (document.getElementById('newAlbumName')?.value || window._pendingNewAlbum || '').trim();
  const preselect = (selVal && selVal !== '__NEW__') ? selVal : typedNew;
  const baseAlbums = [...new Set(['Ogólny', 'TEST', ...allPhotos.map(p => String(p.album_name || '').split(' / ')[0].trim()), typedNew].filter(Boolean))].sort();
  const curBase = String(oldA || 'Ogólny').split(' / ')[0].trim();

  // Istniejace kolaze (Album / Nazwa) wraz z liczba zdjec
  const collageCounts = new Map();
  allPhotos.forEach(p => {
    const raw = String(p.album_name || '');
    if (raw.includes(' / ')) collageCounts.set(raw, (collageCounts.get(raw) || 0) + 1);
  });

  const doMove = async (targetAlb) => {
    const clean = (targetAlb || '').trim();
    document.getElementById('jagaMoveModal')?.remove();
    if (!clean || clean === oldA) return;
    if (clean.includes(' / ') && (collageCounts.get(clean) || 0) >= 3) {
      return alert('Ten kolaż ma już maksymalną liczbę 3 zdjęć! Wpisz nową nazwę kolażu.');
    }
    window._pendingNewAlbum = '';
    await sb.from('photos').update({ album_name: clean }).eq('id', id);
    await loadPhotos(clean.split(' / ')[0].trim());
  };

  const ov = document.createElement('div');
  ov.id = 'jagaMoveModal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';

  const btnsHtml = baseAlbums.map(a => {
    const isCur = (a === oldA);
    const isTest = (a === 'TEST');
    const isPre = (!isCur && a === preselect);
    const bg = isCur ? '#2a2522' : (isPre ? 'rgba(197,155,72,0.28)' : '#141110');
    const brd = isPre ? '2px solid #facc15' : '1px solid rgba(197,155,72,0.45)';
    const col = isCur ? '#777' : '#F9F6F0';
    const tag = isCur ? ' <span style="font-size:11px;color:#888;">(obecny)</span>' : (isTest ? ' <span style="font-size:11px;color:#38bdf8;">🔒 tylko Admin</span>' : (isPre ? ' <span style="font-size:11px;color:#facc15;">★ wybrany</span>' : ''));
    return `<button type="button" data-alb="${escHtml(a)}" ${isCur ? 'disabled' : ''} style="width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:8px;background:${bg};border:${brd};color:${col};font-size:13px;font-weight:700;cursor:${isCur ? 'default' : 'pointer'};">📁 ${escHtml(a)}${tag}</button>`;
  }).join('');

  const existingCollagesHtml = Array.from(collageCounts.entries()).map(([full, cnt]) => {
    const fullCap = cnt >= 3;
    return `<button type="button" data-col="${escHtml(full)}" ${fullCap ? 'disabled' : ''} style="width:100%;text-align:left;padding:8px 10px;margin-bottom:5px;border-radius:7px;background:#141110;border:1px solid ${fullCap ? '#444' : '#38bdf8'};color:${fullCap ? '#777' : '#e0f2fe'};font-size:12px;font-weight:700;cursor:${fullCap ? 'not-allowed' : 'pointer'};">🧩 ${escHtml(full)} (${cnt}/3 zdj.)</button>`;
  }).join('');

  ov.innerHTML =
    '<div style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:16px;width:100%;max-width:400px;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);">' +
      '<h4 style="color:#facc15;margin:0 0 6px 0;font-size:15px;">📁 Przenieś zdjęcie do albumu</h4>' +
      '<div style="max-height:26vh;overflow-y:auto;margin-bottom:10px;">' + btnsHtml + '</div>' +
      '<div style="background:#141110;border:1px solid #38bdf8;border-radius:10px;padding:10px;margin-bottom:10px;">' +
        '<div style="color:#38bdf8;font-size:13px;font-weight:800;margin-bottom:6px;">🧩 Kolaż (podfolder 1–3 zdjęcia)</div>' +
        (existingCollagesHtml ? ('<div style="max-height:16vh;overflow-y:auto;margin-bottom:6px;">' + existingCollagesHtml + '</div>') : '') +
        '<div style="display:flex;gap:5px;margin-bottom:6px;">' +
          '<select id="jagaColBaseSel" style="padding:8px;border-radius:7px;border:1px solid #C59B48;background:#1e1916;color:#fff;font-size:12px;">' +
            baseAlbums.map(a => `<option value="${escHtml(a)}" ${a === (curBase === 'Ogólny' ? 'TEST' : curBase) ? 'selected' : ''}>${escHtml(a)}</option>`).join('') +
          '</select>' +
          '<input type="text" id="jagaColNameInp" placeholder="Nazwa kolażu (np. Zestaw 1)" style="flex:1;min-width:90px;padding:8px;border-radius:7px;border:1px solid #38bdf8;background:#1e1916;color:#fff;font-size:12px;">' +
        '</div>' +
        '<button type="button" id="jagaColCreateBtn" style="width:100%;padding:8px;border-radius:7px;background:#0284c7;color:#fff;border:none;font-size:12px;font-weight:800;cursor:pointer;">🧩 Dodaj do kolażu</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
        '<input type="text" id="jagaMoveNewInp" placeholder="Dodaj nowy folder..." style="flex:1;padding:9px;border-radius:8px;border:1px solid #C59B48;background:#141110;color:#fff;font-size:12px;">' +
        '<button type="button" id="jagaMoveNewBtn" style="padding:9px 12px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:700;cursor:pointer;">OK</button>' +
      '</div>' +
      '<button type="button" id="jagaMoveCancelBtn" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
    '</div>';

  document.body.appendChild(ov);
  ov.querySelectorAll('button[data-alb]').forEach(b => { if (!b.disabled) b.onclick = () => doMove(b.getAttribute('data-alb')); });
  ov.querySelectorAll('button[data-col]').forEach(b => { if (!b.disabled) b.onclick = () => doMove(b.getAttribute('data-col')); });
  document.getElementById('jagaColCreateBtn').onclick = () => {
    const bName = document.getElementById('jagaColBaseSel').value;
    const cName = document.getElementById('jagaColNameInp').value.trim().replace(/\//g, '-');
    if (!cName) return alert('Wpisz nazwę podfolderu kolażu!');
    doMove(bName + ' / ' + cName);
  };
  document.getElementById('jagaMoveNewBtn').onclick = () => doMove(document.getElementById('jagaMoveNewInp').value);
  document.getElementById('jagaMoveCancelBtn').onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
};
window.deletePhoto = async function(id, path) { if(confirm('Usunąć zdjęcie?')){ await sb.storage.from('album-photos').remove([path]); const { error: delErr } = await sb.from('photos').delete().eq('id',id); if (delErr) return alert('Błąd usuwania: ' + delErr.message); await loadPhotos(); } };
window.loadBlacklist = async function() { const box=document.getElementById('blacklistContainer'); if(!box)return; const {data}=await sb.from('blacklist').select('*'); box.innerHTML=(data&&data.length)?data.map(b=>`<div style="display:flex;justify-content:space-between;padding:8px;border-bottom:1px solid #333;"><span>${b.ip_or_id}</span><button onclick="removeBan(${b.id})" style="background:#b91c1c;color:#fff;border:none;padding:4px 8px;">Usuń</button></div>`).join(''):'Brak wpisów.'; };
window.addManualBan = async function() { const ip=document.getElementById('banInput')?.value.trim(); if(ip){ await sb.from('blacklist').insert({ip_or_id:ip,reason:'Admin'}); document.getElementById('banInput').value=''; loadBlacklist(); } };
window.removeBan = async function(id) { const { error: bErr } = await sb.from('blacklist').delete().eq('id',id); if (bErr) return alert('Błąd odblokowania: ' + bErr.message); loadBlacklist(); };
window.setSiteLock = async function(l) { const m=document.getElementById('lockMsgInput')?.value||'Przerwa.'; await sb.from('site_settings').update({is_locked:l,lock_message:m}).eq('id',1); alert(l?'Zablokowano':'Odblokowano'); };
window.applyContactData = function(phone, email) {
  if (!phone && !email) return;
  const cleanPhone = (phone || '').replace(/\s+/g, '');
  if (cleanPhone) document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = 'tel:' + cleanPhone; a.innerText = phone; });
  document.querySelectorAll('a[href^="sms:"]').forEach(a => { a.href = 'sms:' + cleanPhone; });
  if (email) document.querySelectorAll('a[href^="mailto:"]').forEach(a => { a.href = 'mailto:' + email; if (a.textContent.includes('@')) a.innerText = email; });
  window.activeStudioPhone = cleanPhone;
};
window.saveContactSettings = async function() {
  const phone = document.getElementById('admPhoneInput')?.value.trim();
  const email = document.getElementById('admEmailInput')?.value.trim();
  if (!phone || !email) return alert('Wpisz numer telefonu oraz adres e-mail!');
  const { error } = await sb.from('site_settings').update({ contact_phone: phone, contact_email: email }).eq('id', 1);
  if (error) return alert('Błąd zapisu danych: ' + error.message);
  applyContactData(phone, email);
  alert('Dane kontaktowe zostały zaktualizowane na całej stronie!');
};
window.uploadFolderPhotos = async function(inputEl) {
  const allFiles = Array.from(inputEl.files || []).filter(f => f.type.startsWith('image/'));
  if (!allFiles.length) return alert('W wybranym folderze nie znaleziono żadnych zdjęć!');
  const s = document.getElementById('albumSelect');
  let alb = (s && s.value === '__NEW__') ? document.getElementById('newAlbumName').value.trim() : (s ? s.value : 'Ogólny');
  if (!alb) { inputEl.value = ''; return alert('Wpisz najpierw nazwę nowego albumu!'); }
  if (!confirm('Znaleziono ' + allFiles.length + ' zdjęć w folderze. Wysłać wszystkie do albumu "' + alb + '"?')) { inputEl.value = ''; return; }
  const desc = (document.getElementById('newPhotoDesc')?.value || '').trim();
  const used = new Set(allPhotos.map(p => Number(p.photo_number)));
  const btn = document.getElementById('btnUploadFolder');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie folderu (0/' + allFiles.length + ')...'; }
  let added = 0;
  for (let f of allFiles) {
    let n = 1; while (used.has(n)) n++; used.add(n);
    const path = Date.now() + '_' + n + '.' + (f.name.split('.').pop() || 'jpg');
    const { error: e } = await sb.storage.from('album-photos').upload(path, f);
    if (!e) {
      const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
      const { error: dbe } = await sb.from('photos').insert({ album_name: alb, photo_number: n, image_url: pub.publicUrl, storage_path: path, description: desc });
      if (!dbe) added++;
    }
    if (btn) btn.innerText = 'Wysyłanie folderu (' + added + '/' + allFiles.length + ')...';
  }
  inputEl.value = '';
  if (document.getElementById('newAlbumName')) document.getElementById('newAlbumName').value = '';
  if (document.getElementById('newPhotoDesc')) document.getElementById('newPhotoDesc').value = '';
  if (btn) { btn.disabled = false; btn.innerText = '📁 Wybierz cały folder ze zdjęciami'; }
  await loadPhotos(alb);
  alert('Zakończono! Dodano z folderu: ' + added + ' zdjęć do albumu: ' + alb);
};
async function startApp() {
    localStorage.removeItem('jaga_adm_dev');
  ['admEmail','admPass'].forEach(id=>document.getElementById(id)?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();adminLogin();}}));
  const tabsEl=document.getElementById('albumTabs');
  if(tabsEl&&!document.getElementById('photoSearchInput')){
    tabsEl.insertAdjacentHTML('beforebegin', `<div style="max-width:520px;margin:25px auto 15px auto;position:relative;z-index:20;display:flex;gap:8px;align-items:center;"><input type="text" inputmode="numeric" id="photoSearchInput" autocomplete="off" onwheel="this.blur()" onkeydown="if(event.key==='Enter'){event.preventDefault();executePhotoSearch();}" oninput="this.value=this.value.replace(/\\D/g,'');updateSearchClearBtn()" placeholder="Wpisz numer zdjęcia..." style="flex:1;min-width:120px;height:48px;padding:10px 14px;border-radius:10px;border:2px solid #d4af37;background:#ffffff !important;color:#000000 !important;-webkit-text-fill-color:#000000 !important;font-weight:700;font-size:18px;box-sizing:border-box;"><button type="button" onclick="executePhotoSearch()" style="height:48px;padding:0 18px;border-radius:10px;border:none;background:#d4af37;color:#141110;font-weight:700;font-size:15px;cursor:pointer;">Szukaj</button><button type="button" id="clearSearchBtn" disabled onclick="clearPhotoSearch()" style="height:48px;padding:0 16px;border-radius:10px;border:1px solid #555;background:#2a2522;color:#777;font-weight:700;font-size:14px;cursor:not-allowed;">Wyczyść</button></div>`);
  }
  const oldAlbInp=document.getElementById('newAlbumName');
  if(oldAlbInp&&!document.getElementById('albumSelect')){ oldAlbInp.insertAdjacentHTML('beforebegin','<select id="albumSelect" onchange="toggleNewAlbumInput()" style="width:100%;padding:12px;border-radius:8px;background:#1e1916;color:#fff;border:1px solid #d4af37;margin-bottom:8px;"><option value="Ogólny">Ogólny</option><option value="__NEW__">+ Utwórz nowy album...</option></select>'); oldAlbInp.placeholder='Wpisz nazwę nowego albumu, np. Afro-Loki'; oldAlbInp.style.display='none'; }
  const fileInp=document.getElementById('newPhotoFiles');
  if(fileInp&&!document.getElementById('newPhotoDesc')){ fileInp.parentElement.insertAdjacentHTML('beforebegin','<div class="form-group"><label>Krótka legenda / opis zdjęcia (opcjonalnie):</label><input type="text" id="newPhotoDesc" placeholder="np. Afroloki ombre 55 cm"></div>'); }
  const [{data:sess},{data:st}]=await Promise.all([sb.auth.getSession(),sb.from('site_settings').select('*').eq('id',1).maybeSingle()]);
const isA=!!sess?.session;
if(st){try{localStorage.setItem('jaga_promo_cache',(st.promo_badge||'').trim());}catch(x){}window.applyPromoBadge?.(st.promo_badge||'');const i=document.getElementById('lockMsgInput');if(i)i.value=st.lock_message||'';const p=document.getElementById('admPhoneInput');if(p&&st.contact_phone)p.value=st.contact_phone;const e=document.getElementById('admEmailInput');if(e&&st.contact_email)e.value=st.contact_email;applyContactData(st.contact_phone,st.contact_email);if(st.is_locked&&!isA){document.getElementById('siteLockText').innerText=st.lock_message;document.getElementById('siteLockOverlay')?.classList.add('active');}}
updateAdminUI(isA);await loadPhotos();
}
var _jagaWaitSupabase = setInterval(function(){
  if (!sb && window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(SB_URL, SB_KEY);
    clearInterval(_jagaWaitSupabase);
    if (typeof startApp === 'function') startApp();
  }
}, 100);
if (sb) startApp();










// === FIX POWROTU NA PRZYCISK OPIS (CLOUD V108) ===
window.openJagaInstantInput = function(title, initialVal, allowEmpty, onSave, returnSelector) {
  const triggerBtn = document.activeElement, savedScrollY = window.scrollY || 0;
  document.getElementById('jagaInstantBox')?.remove();
  const orig = String(initialVal ?? ''); let liveText = orig, done = false, kbdOpened = false;
  const startH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const ov = document.createElement('div'); ov.id = 'jagaInstantBox';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.85);z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;padding:24px 14px;';
  ov.innerHTML = '<form id="jagaInstantForm" style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:16px;width:100%;max-width:420px;box-shadow:0 12px 35px rgba(0,0,0,0.85);"><div style="color:#facc15;font-size:14px;font-weight:700;margin-bottom:8px;">' + escHtml(title) + '</div><input type="text" id="jagaInstantInp" enterkeyhint="done" autocomplete="off" style="width:100%;padding:12px;border-radius:8px;border:1.5px solid #C59B48;background:#141110;color:#fff;font-size:16px;box-sizing:border-box;"><div style="display:flex;gap:8px;margin-top:10px;"><button type="submit" style="flex:1;padding:10px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:14px;cursor:pointer;">Zapisz</button><button type="button" id="jagaInstantCancel" style="padding:10px 14px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;font-size:14px;cursor:pointer;">Anuluj</button></div></form>';
  document.body.appendChild(ov);
  const frm = document.getElementById('jagaInstantForm'), inp = document.getElementById('jagaInstantInp'); inp.value = orig;
  inp.addEventListener('input', () => { liveText = String(inp.value ?? ''); });
  const restorePos = () => {
    const go = () => {
      const t = (returnSelector ? document.querySelector(returnSelector) : null) || triggerBtn;
      if (t && document.body.contains(t)) { t.scrollIntoView({ behavior: 'auto', block: 'center' }); t.focus({ preventScroll: true }); }
      else window.scrollTo(0, savedScrollY);
    };
    requestAnimationFrame(go); setTimeout(go, 180); setTimeout(go, 420);
  };
  const finish = (saveWanted) => {
    if (done) return; done = true;
    const latest = String(inp.value ?? liveText).trim();
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', onVp);
    inp.blur(); ov.remove();
    setTimeout(async () => { if (saveWanted && (allowEmpty || latest) && latest !== orig.trim()) await onSave(latest); restorePos(); }, 110);
  };
  const onVp = () => { const h = window.visualViewport?.height || 0; if (h < startH - 80) kbdOpened = true; else if (kbdOpened && h >= startH - 40) finish(true); };
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onVp);
  frm.addEventListener('submit', e => { e.preventDefault(); finish(true); });
  document.getElementById('jagaInstantCancel').onclick = () => finish(false);
  inp.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.keyCode === 13) && !e.isComposing) { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
  ov.addEventListener('pointerdown', e => { if (e.target === ov) { e.preventDefault(); finish(false); } });
  inp.focus(); if (orig.length > 0) inp.setSelectionRange(orig.length, orig.length);
};
window.editPhotoDesc = function(id) {
  const p = allPhotos.find(x => x.id === id); if (!p) return;
  const sel = '#adminPhotoGrid .admin-photo-card[data-photo-id="' + id + '"] button[onclick*="editPhotoDesc"]';
  window.openJagaInstantInput('Legenda dla zdjęcia Nr ' + (p.photo_number || '') + ':', p.description || '', true, async (clean) => { await sb.from('photos').update({ description: clean }).eq('id', id); await loadPhotos(); }, sel);
};

// === FIX POWROTU NA PRZYCISK OPIS (CLOUD V108) ===
window.openJagaInstantInput = function(title, initialVal, allowEmpty, onSave, returnSelector) {
  const triggerBtn = document.activeElement, savedScrollY = window.scrollY || 0;
  document.getElementById('jagaInstantBox')?.remove();
  const orig = String(initialVal ?? ''); let liveText = orig, done = false, kbdOpened = false;
  const startH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const ov = document.createElement('div'); ov.id = 'jagaInstantBox';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.85);z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;padding:24px 14px;';
  ov.innerHTML = '<form id="jagaInstantForm" style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:16px;width:100%;max-width:420px;box-shadow:0 12px 35px rgba(0,0,0,0.85);"><div style="color:#facc15;font-size:14px;font-weight:700;margin-bottom:8px;">' + escHtml(title) + '</div><input type="text" id="jagaInstantInp" enterkeyhint="done" autocomplete="off" style="width:100%;padding:12px;border-radius:8px;border:1.5px solid #C59B48;background:#141110;color:#fff;font-size:16px;box-sizing:border-box;"><div style="display:flex;gap:8px;margin-top:10px;"><button type="submit" style="flex:1;padding:10px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:14px;cursor:pointer;">Zapisz</button><button type="button" id="jagaInstantCancel" style="padding:10px 14px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;font-size:14px;cursor:pointer;">Anuluj</button></div></form>';
  document.body.appendChild(ov);
  const frm = document.getElementById('jagaInstantForm'), inp = document.getElementById('jagaInstantInp'); inp.value = orig;
  inp.addEventListener('input', () => { liveText = String(inp.value ?? ''); });
  const restorePos = () => {
    const go = () => {
      const t = (returnSelector ? document.querySelector(returnSelector) : null) || triggerBtn;
      if (t && document.body.contains(t)) { t.scrollIntoView({ behavior: 'auto', block: 'center' }); t.focus({ preventScroll: true }); }
      else window.scrollTo(0, savedScrollY);
    };
    requestAnimationFrame(go); setTimeout(go, 180); setTimeout(go, 420);
  };
  const finish = (saveWanted) => {
    if (done) return; done = true;
    const latest = String(inp.value ?? liveText).trim();
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', onVp);
    inp.blur(); ov.remove();
    setTimeout(async () => { if (saveWanted && (allowEmpty || latest) && latest !== orig.trim()) await onSave(latest); restorePos(); }, 110);
  };
  const onVp = () => { const h = window.visualViewport?.height || 0; if (h < startH - 80) kbdOpened = true; else if (kbdOpened && h >= startH - 40) finish(true); };
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onVp);
  frm.addEventListener('submit', e => { e.preventDefault(); finish(true); });
  document.getElementById('jagaInstantCancel').onclick = () => finish(false);
  inp.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.keyCode === 13) && !e.isComposing) { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
  ov.addEventListener('pointerdown', e => { if (e.target === ov) { e.preventDefault(); finish(false); } });
  inp.focus(); if (orig.length > 0) inp.setSelectionRange(orig.length, orig.length);
};
window.editPhotoDesc = function(id) {
  const p = allPhotos.find(x => x.id === id); if (!p) return;
  const sel = '#adminPhotoGrid .admin-photo-card[data-photo-id="' + id + '"] button[onclick*="editPhotoDesc"]';
  window.openJagaInstantInput('Legenda dla zdjęcia Nr ' + (p.photo_number || '') + ':', p.description || '', true, async (clean) => { await sb.from('photos').update({ description: clean }).eq('id', id); await loadPhotos(); }, sel);
};
