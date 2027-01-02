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
  if (inp) { inp.value = ''; inp.focus(); const openedAt = Date.now(); inp.addEventListener('blur', () => { if (!done && !saveClicked && (Date.now() - openedAt) < 450) { setTimeout(() => { if (!done && !saveClicked) inp.focus(); }, 20); } }); }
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
    inp.blur();
    document.activeElement?.blur?.();
    ov.style.display = 'none';
    ov.remove();
    document.querySelectorAll('#jagaInstantBox, #jagaColSettingsSheet').forEach(el => el.remove());
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    window._reopenSettingsAfterAction = null;
    if (saveWanted && (allowEmpty || latest) && latest !== orig.trim()) {
      try { await onSave(latest); } catch (e) {}
    }
    restorePos();
  };

  const onVp = () => {};
  window._closeInstantFromRouter = () => closeBox(false, true);
  

  document.getElementById('jagaInstantSubmit').addEventListener('pointerdown', () => { saveClicked = true; }, true);
  frm.addEventListener('submit', e => { e.preventDefault(); saveClicked = true; closeBox(true, false); });
  document.getElementById('jagaInstantCancel').onclick = () => closeBox(false, false);
  inp.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.keyCode === 13) && !e.isComposing) { e.preventDefault(); saveClicked = true; closeBox(true, false); } else if (e.key === 'Escape') { e.preventDefault(); closeBox(false, false); } });
  ov.addEventListener('pointerdown', e => { if (e.target === ov) { e.preventDefault(); closeBox(false, false); } });
  inp.focus(); const openedAt = Date.now(); inp.addEventListener('blur', () => { if (!done && !saveClicked && (Date.now() - openedAt) < 450) { setTimeout(() => { if (!done && !saveClicked) inp.focus(); }, 20); } });
  if (orig.length > 0) { try { inp.setSelectionRange(orig.length, orig.length); } catch (e) {} }
  setTimeout(() => { if (!done && document.activeElement !== inp) { inp.focus(); const openedAt = Date.now(); inp.addEventListener('blur', () => { if (!done && !saveClicked && (Date.now() - openedAt) < 450) { setTimeout(() => { if (!done && !saveClicked) inp.focus(); }, 20); } }); if (orig.length > 0) { try { inp.setSelectionRange(orig.length, orig.length); } catch (e) {} } } }, 60);
};

