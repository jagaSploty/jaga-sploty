window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  lbIdx = (i + lbList.length) % lbList.length;
  const url = lbList[lbIdx];
  const photo = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  let box = document.getElementById('jagaZoomBox');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', '<div id="jagaZoomBox" onclick="if(event.target===this)this.style.display=\'none\'" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:99999;flex-direction:column;align-items:center;justify-content:center;padding:15px;"><button onclick="document.getElementById(\'jagaZoomBox\').style.display=\'none\'" style="position:absolute;top:15px;right:20px;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:8px 14px;font-weight:700;font-size:16px;cursor:pointer;">✕ Zamknij</button><div style="display:flex;align-items:center;gap:12px;max-width:95vw;max-height:80vh;"><button onclick="openLightbox(lbIdx-1)" style="background:rgba(212,175,55,0.25);color:#d4af37;border:1px solid #d4af37;border-radius:50%;width:44px;height:44px;font-size:22px;cursor:pointer;">‹</button><img id="jagaZoomImg" style="max-width:80vw;max-height:78vh;border-radius:10px;border:2px solid #d4af37;object-fit:contain;"><button onclick="openLightbox(lbIdx+1)" style="background:rgba(212,175,55,0.25);color:#d4af37;border:1px solid #d4af37;border-radius:50%;width:44px;height:44px;font-size:22px;cursor:pointer;">›</button></div><div id="jagaZoomCap" style="color:#fff;margin-top:12px;text-align:center;font-size:15px;"></div></div>');
    box = document.getElementById('jagaZoomBox');
  }
  document.getElementById('jagaZoomImg').src = url;
  document.getElementById('jagaZoomCap').innerHTML = photo ? ('<strong style="color:#d4af37;">Nr ' + photo.photo_number + ' • ' + photo.album_name + '</strong>' + (photo.description ? '<br>' + photo.description : '')) : '';
  box.style.display = 'flex';
};
window.applyContactData = function(phone, email) {
  if (phone) {
    const clean = phone.replace(/\s+/g, '');
    document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = 'tel:' + clean; a.innerText = phone; });
    document.querySelectorAll('a[href^="sms:"]').forEach(a => { a.href = 'sms:' + clean; });
  }
  if (email) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(a => { a.href = 'mailto:' + email; a.innerText = email; });
  }
};
window.saveContactSettings = async function() {
  const phone = document.getElementById('admPhoneInput')?.value.trim();
  const email = document.getElementById('admEmailInput')?.value.trim();
  if (!phone || !email) return alert('Wpisz numer telefonu oraz adres e-mail!');
  const { error } = await sb.from('site_settings').update({ contact_phone: phone, contact_email: email }).eq('id', 1);
  if (error) return alert('Błąd zapisu: ' + error.message);
  applyContactData(phone, email);
  alert('Zapisano nowy telefon i e-mail na całej stronie!');
};
window.uploadFolderPhotos = async function(inputEl) {
  const files = Array.from(inputEl.files || []).filter(f => f.type.startsWith('image/'));
  if (!files.length) return alert('W wybranym folderze nie ma zdjęć!');
  const s = document.getElementById('albumSelect');
  let alb = (s && s.value === '__NEW__') ? document.getElementById('newAlbumName').value.trim() : (s ? s.value : 'Ogólny');
  if (!alb) { inputEl.value = ''; return alert('Wpisz najpierw nazwę nowego albumu!'); }
  if (!confirm('Wysłać ' + files.length + ' zdjęć z folderu do albumu "' + alb + '"?')) { inputEl.value = ''; return; }
  const desc = (document.getElementById('newPhotoDesc')?.value || '').trim();
  const used = new Set(allPhotos.map(p => Number(p.photo_number)));
  const btn = document.getElementById('btnUploadFolder');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie (0/' + files.length + ')...'; }
  let added = 0;
  for (let f of files) {
    let n = 1; while (used.has(n)) n++; used.add(n);
    const path = Date.now() + '_' + n + '.' + (f.name.split('.').pop() || 'jpg');
    const { error: e } = await sb.storage.from('album-photos').upload(path, f);
    if (!e) {
      const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
      const { error: dbe } = await sb.from('photos').insert({ album_name: alb, photo_number: n, image_url: pub.publicUrl, storage_path: path, description: desc });
      if (!dbe) added++;
    }
    if (btn) btn.innerText = 'Wysyłanie (' + added + '/' + files.length + ')...';
  }
  inputEl.value = '';
  if (btn) { btn.disabled = false; btn.innerText = '📁 Wybierz cały folder ze zdjęciami'; }
  await loadPhotos(alb);
  alert('Dodano ' + added + ' zdjęć z folderu do albumu: ' + alb);
};
window.addEventListener('load', async () => {
  const btnUp = document.getElementById('btnUpload');
  if (btnUp && !document.getElementById('btnUploadFolder')) {
    btnUp.insertAdjacentHTML('afterend', '<input type="file" id="folderPhotoInput" webkitdirectory directory multiple style="display:none;" onchange="uploadFolderPhotos(this)"><button type="button" id="btnUploadFolder" onclick="document.getElementById(\'folderPhotoInput\').click()" class="btn-card btn-card-outline" style="width:100%;margin-top:10px;justify-content:center;cursor:pointer;">📁 Wybierz cały folder ze zdjęciami</button>');
  }
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admPhoneInput')) {
    lockTab.insertAdjacentHTML('beforeend', '<hr style="border-color:rgba(212,175,55,0.3);margin:25px 0;"><h3>Dane kontaktowe na stronie (Telefon i E-mail)</h3><div class="form-group"><label>Numer telefonu:</label><input type="text" id="admPhoneInput" placeholder="+48 664 771 539"></div><div class="form-group"><label>Adres e-mail:</label><input type="email" id="admEmailInput" placeholder="adziuniek@gmail.com"></div><button type="button" onclick="saveContactSettings()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">Zapisz dane kontaktowe</button>');
  }
  if (typeof sb !== 'undefined') {
    const { data: st } = await sb.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (st) {
      if (document.getElementById('admPhoneInput') && st.contact_phone) document.getElementById('admPhoneInput').value = st.contact_phone;
      if (document.getElementById('admEmailInput') && st.contact_email) document.getElementById('admEmailInput').value = st.contact_email;
      applyContactData(st.contact_phone, st.contact_email);
    }
  }
});

if (typeof showPage === 'function' && !window._jagaBackHooked) {
  window._jagaBackHooked = true;
  const origShowPage = window.showPage;
  window.showPage = function(pageId) {
    origShowPage(pageId);
    if (pageId !== 'home' && location.hash !== '#' + pageId) {
      history.pushState({ page: pageId }, '', '#' + pageId);
    }
  };
  window.addEventListener('popstate', () => {
    const h = location.hash.replace('#', '');
    origShowPage(h && document.getElementById('page-' + h) ? h : 'home');
  });
}
window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const startIdx = (i + lbList.length) % lbList.length;
  let box = document.getElementById('jagaZoomBox');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', '<div id="jagaZoomBox" style="display:none;position:fixed;inset:0;background:#141110;z-index:99999;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:60px 12px 40px 12px;"><button onclick="closeJagaFeed()" style="position:fixed;top:12px;right:14px;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:8px 16px;font-weight:700;font-size:15px;z-index:100001;box-shadow:0 4px 12px rgba(0,0,0,0.5);cursor:pointer;">✕ Zamknij</button><div id="jagaFeedList" style="max-width:650px;margin:0 auto;display:flex;flex-direction:column;gap:24px;"></div></div>');
    box = document.getElementById('jagaZoomBox');
  }
  const feed = document.getElementById('jagaFeedList');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  feed.innerHTML = lbList.map((url, idx) => {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
    const isLiked = ph && liked.includes(ph.id);
    return `<div id="feed-item-${idx}" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">${ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : ''}</strong>${ph ? `<button onclick="likePhotoFromFeed(${ph.id}, this)" style="background:${isLiked?'#b91c1c':'rgba(212,175,55,0.15)'};color:${isLiked?'#fff':'#d4af37'};border:1px solid #d4af37;border-radius:20px;padding:4px 12px;font-weight:700;cursor:pointer;">♥ ${ph.likes}</button>` : ''}</div><img src="${url}" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#0e0c0b;">${ph && ph.description ? `<div style="padding:12px 14px;color:#eee;font-size:14px;line-height:1.4;">${ph.description}</div>` : ''}</div>`;
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => {
    const target = document.getElementById('feed-item-' + startIdx);
    if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, 30);
};
window.closeJagaFeed = function() {
  const box = document.getElementById('jagaZoomBox');
  if (box) box.style.display = 'none';
  document.body.style.overflow = '';
};
window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  if (ph && btn) {
    btn.style.background = '#b91c1c';
    btn.style.color = '#fff';
    btn.innerText = '♥ ' + ph.likes;
  }
};

// Zarządzanie albumami + ochrona systemowego albumu Ogólny
window.sortWithOgolnyFirst = function(list) {
  const rest = list.filter(a => a && a !== 'Ogólny').sort((a, b) => a.localeCompare(b, 'pl'));
  return list.includes('Ogólny') ? ['Ogólny', ...rest] : rest;
};

window.updateManageAlbumButtons = function() {
  const sel = document.getElementById('manageAlbumSelect');
  const box = document.getElementById('manageAlbumBox');
  if (!sel || !box) return;
  const isSys = (sel.value === 'Ogólny' || !sel.value);
  box.querySelectorAll('button').forEach(btn => {
    btn.disabled = isSys;
    btn.style.opacity = isSys ? '0.4' : '1';
    btn.style.cursor = isSys ? 'not-allowed' : 'pointer';
    btn.title = isSys ? 'Album systemowy "Ogólny" jest chroniony i zawsze pierwszy na liście' : '';
  });
};

window.refreshAlbumManager = function() {
  const sel = document.getElementById('manageAlbumSelect');
  if (!sel || typeof allPhotos === 'undefined') return;
  const raw = [...new Set(['Ogólny', ...allPhotos.map(x => x.album_name)])].filter(Boolean);
  const albums = sortWithOgolnyFirst(raw);
  const prev = sel.value;
  sel.innerHTML = albums.map(a => '<option value="' + a + '">' + a + ' (' + allPhotos.filter(x => x.album_name === a).length + ' zdj.)</option>').join('');
  if (prev && albums.includes(prev)) sel.value = prev;
  updateManageAlbumButtons();
};
window.renameWholeAlbum = async function() {
  const sel = document.getElementById('manageAlbumSelect');
  const oldName = sel?.value;
  if (!oldName || oldName === 'Ogólny') return alert('Album systemowy "Ogólny" nie podlega zmianie nazwy.');
  const newName = prompt('Wpisz nową nazwę dla albumu "' + oldName + '":', oldName);
  if (!newName || newName.trim() === '' || newName.trim() === oldName) return;
  const clean = newName.trim();
  const { error } = await sb.from('photos').update({ album_name: clean }).eq('album_name', oldName);
  if (error) return alert('Błąd zmiany nazwy albumu: ' + error.message);
  if (typeof currentAlbum !== 'undefined' && currentAlbum === oldName) currentAlbum = clean;
  await loadPhotos(clean);
  refreshAlbumManager();
  alert('Nazwa albumu została zmieniona na: ' + clean);
};

window.deleteWholeAlbum = async function() {
  const sel = document.getElementById('manageAlbumSelect');
  const albName = sel?.value;
  if (!albName || albName === 'Ogólny') return alert('Album systemowy "Ogólny" nie może zostać usunięty.');
  const items = allPhotos.filter(x => x.album_name === albName);
  if (!confirm('UWAGA! Czy na pewno usunąć cały album "' + albName + '" razem ze wszystkimi zdjęciami (' + items.length + ' szt.)?')) return;
  if (!confirm('Potwierdź ostatecznie: tej operacji nie można cofnąć! Usunąć?')) return;
  const paths = items.map(x => x.storage_path).filter(Boolean);
  if (paths.length) await sb.storage.from('album-photos').remove(paths);
  const { error } = await sb.from('photos').delete().eq('album_name', albName);
  if (error) return alert('Błąd usuwania albumu: ' + error.message);
  if (typeof currentAlbum !== 'undefined' && currentAlbum === albName) currentAlbum = 'Wszystkie';
  await loadPhotos();
  refreshAlbumManager();
  alert('Cały album "' + albName + '" oraz wszystkie jego zdjęcia zostały usunięte.');
};
const origLoadPhotos = window.loadPhotos;
if (typeof origLoadPhotos === 'function') {
  window.loadPhotos = async function(keep) {
    await origLoadPhotos(keep);
    const upSel = document.getElementById('albumSelect');
    if (upSel) {
      const ogOpt = Array.from(upSel.options).find(o => o.value === 'Ogólny');
      if (ogOpt && upSel.options[0]?.value !== 'Ogólny') {
        const cur = upSel.value;
        upSel.insertBefore(ogOpt, upSel.options[0]);
        upSel.value = cur;
      }
    }
    refreshAlbumManager();
  };
}
window.addEventListener('load', () => {
  const upFolderBtn = document.getElementById('btnUploadFolder') || document.getElementById('btnUpload');
  if (upFolderBtn && !document.getElementById('manageAlbumBox')) {
    upFolderBtn.insertAdjacentHTML('afterend', '<div id="manageAlbumBox" style="margin-top:24px;padding:16px;border:1px solid rgba(212,175,55,0.4);border-radius:10px;background:rgba(255,255,255,0.03);"><h4 style="margin:0 0 10px 0;color:#d4af37;">Zarządzanie całymi albumami (Edycja / Usuwanie)</h4><select id="manageAlbumSelect" onchange="updateManageAlbumButtons()" style="width:100%;padding:10px;border-radius:8px;background:#1e1916;color:#fff;border:1px solid #d4af37;margin-bottom:10px;"></select><div style="display:flex;gap:8px;"><button type="button" onclick="renameWholeAlbum()" style="flex:1;padding:10px;border-radius:8px;border:none;background:#d4af37;color:#141110;font-weight:700;cursor:pointer;">✏️ Zmień nazwę albumu</button><button type="button" onclick="deleteWholeAlbum()" style="flex:1;padding:10px;border-radius:8px;border:none;background:#b91c1c;color:#fff;font-weight:700;cursor:pointer;">🗑️ Usuń cały album</button></div></div>');
    setTimeout(refreshAlbumManager, 800);
  }
});

// === MODUL: PRZENOSZENIE ZDJEC MIEDZY FOLDERAMI ===
window.movePhoto = function(id, oldA) {
  let modal = document.getElementById('jagaMoveModal');
  if (!modal) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="jagaMoveModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:100005;align-items:center;justify-content:center;padding:16px;">
        <div style="background:#1e1916;border:1px solid #d4af37;border-radius:12px;padding:22px;max-width:400px;width:100%;color:#fff;">
          <h4 style="margin:0 0 12px 0;color:#d4af37;">Przenieś zdjęcie do innego folderu</h4>
          <select id="jagaMoveSelect" onchange="document.getElementById('jagaMoveNewInp').style.display=(this.value==='__NEW__'?'block':'none')" style="width:100%;padding:11px;border-radius:8px;background:#141110;color:#fff;border:1px solid #d4af37;margin-bottom:10px;"></select>
          <input type="text" id="jagaMoveNewInp" placeholder="Nazwa nowego folderu..." style="display:none;width:100%;padding:11px;border-radius:8px;background:#141110;color:#fff;border:1px solid #d4af37;margin-bottom:12px;">
          <div style="display:flex;gap:8px;margin-top:8px;">
            <button type="button" id="jagaMoveConfirmBtn" style="flex:1;padding:10px;border-radius:8px;border:none;background:#d4af37;color:#141110;font-weight:700;cursor:pointer;">Przenieś</button>
            <button type="button" onclick="document.getElementById('jagaMoveModal').style.display='none'" style="flex:1;padding:10px;border-radius:8px;border:1px solid #666;background:transparent;color:#ccc;cursor:pointer;">Anuluj</button>
          </div>
        </div>
      </div>
    `);
    modal = document.getElementById('jagaMoveModal');
  }
  const raw = [...new Set(['Ogólny', ...allPhotos.map(x => x.album_name)])].filter(Boolean);
  const albums = (typeof sortWithOgolnyFirst === 'function') ? sortWithOgolnyFirst(raw) : raw.sort();
  const sel = document.getElementById('jagaMoveSelect');
  const inp = document.getElementById('jagaMoveNewInp');
  sel.innerHTML = albums.map(a => `<option value="${a}" ${a===oldA?'selected':''}>📁 ${a}</option>`).join('') + '<option value="__NEW__">+ Utwórz nowy folder...</option>';
  inp.style.display = 'none'; inp.value = '';
  modal.style.display = 'flex';
  document.getElementById('jagaMoveConfirmBtn').onclick = async () => {
    const target = (sel.value === '__NEW__') ? inp.value.trim() : sel.value;
    if (!target) return alert('Wpisz nazwę nowego folderu!');
    if (target === oldA) { modal.style.display = 'none'; return; }
    const { error } = await sb.from('photos').update({ album_name: target }).eq('id', id);
    if (error) return alert('Błąd przenoszenia: ' + error.message);
    modal.style.display = 'none';
    await loadPhotos(target);
  };
};

// === MODUL: LISTA AKCJI POD WYBOREM ALBUMU ===
window.handleAlbumInlineAction = async function(sel) {
  const act = sel.value;
  sel.value = '';
  const albSel = document.getElementById('albumSelect');
  const alb = albSel ? albSel.value : '';
  if (!alb || alb === '__NEW__') return alert('Najpierw wybierz istniejący album z listy powyżej!');

  if (act === 'rename') {
    if (alb === 'Ogólny') return alert('Album systemowy "Ogólny" nie podlega zmianie nazwy.');
    const n = prompt('Nowa nazwa dla albumu "' + alb + '":', alb);
    if (!n || !n.trim() || n.trim() === alb) return;
    const { error } = await sb.from('photos').update({ album_name: n.trim() }).eq('album_name', alb);
    if (error) return alert('Błąd: ' + error.message);
    if (typeof currentAlbum !== 'undefined' && currentAlbum === alb) currentAlbum = n.trim();
    await loadPhotos(n.trim());
    alert('Zmieniono nazwę albumu na: ' + n.trim());
  } else if (act === 'delete') {
    if (alb === 'Ogólny') return alert('Album systemowy "Ogólny" nie może zostać usunięty.');
    const items = allPhotos.filter(x => x.album_name === alb);
    if (!confirm('Usunąć cały album "' + alb + '" wraz ze wszystkimi zdjęciami (' + items.length + ' szt.)?')) return;
    const paths = items.map(x => x.storage_path).filter(Boolean);
    if (paths.length) await sb.storage.from('album-photos').remove(paths);
    const { error } = await sb.from('photos').delete().eq('album_name', alb);
    if (error) return alert('Błąd: ' + error.message);
    if (typeof currentAlbum !== 'undefined' && currentAlbum === alb) currentAlbum = 'Wszystkie';
    await loadPhotos();
    alert('Usunięto album: ' + alb);
  } else if (act === 'desc') {
    const sample = allPhotos.find(x => x.album_name === alb);
    const d = prompt('Wspólna legenda / opis dla wszystkich zdjęć w albumie "' + alb + '" (zostaw puste, aby wyczyścić):', sample?.description || '');
    if (d === null) return;
    const { error } = await sb.from('photos').update({ description: d.trim() }).eq('album_name', alb);
    if (error) return alert('Błąd zapisu opisu: ' + error.message);
    await loadPhotos(alb);
    alert('Zaktualizowano opis dla całego albumu: ' + alb);
  }
};

window.syncAlbumInlineBar = function() {
  const albSel = document.getElementById('albumSelect');
  const bar = document.getElementById('albumInlineActionBar');
  if (!albSel || !bar) return;
  const val = albSel.value;
  bar.style.display = (val && val !== '__NEW__') ? 'block' : 'none';
  const isSys = (val === 'Ogólny');
  const optRen = bar.querySelector('option[value="rename"]');
  const optDel = bar.querySelector('option[value="delete"]');
  if (optRen) optRen.disabled = isSys;
  if (optDel) optDel.disabled = isSys;
};

setInterval(() => {
  const oldBox = document.getElementById('manageAlbumBox');
  if (oldBox) oldBox.remove();
  const oldDesc = document.getElementById('newPhotoDesc');
  if (oldDesc && oldDesc.closest('.form-group')) oldDesc.closest('.form-group').style.display = 'none';

  const albSel = document.getElementById('albumSelect');
  if (albSel && !document.getElementById('albumInlineActionBar')) {
    albSel.insertAdjacentHTML('afterend', `
      <div id="albumInlineActionBar" style="margin-bottom:10px;">
        <select id="albumInlineActionSelect" onchange="handleAlbumInlineAction(this)" style="width:100%;padding:10px;border-radius:8px;background:#26201c;color:#d4af37;border:1px dashed #d4af37;font-weight:600;cursor:pointer;">
          <option value="">⚙️ Opcje dla wybranego folderu (Zmień nazwę / Usuń / Opis)...</option>
          <option value="rename">✏️ Zmień nazwę tego folderu</option>
          <option value="desc">📝 Edytuj wspólną legendę / opis folderu</option>
          <option value="delete">🗑️ Usuń cały ten folder ze zdjęciami</option>
        </select>
      </div>
    `);
    albSel.addEventListener('change', syncAlbumInlineBar);
    syncAlbumInlineBar();
  }
}, 400);
