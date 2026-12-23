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
    if (pageId !== 'home' && location.hash !== '#' + pageId) history.pushState({ page: pageId }, '', '#' + pageId);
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
    return '<div id="feed-item-' + idx + '" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">' + (ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : '') + '</strong>' + (ph ? '<button onclick="likePhotoFromFeed(' + ph.id + ', this)" style="background:' + (isLiked?'#b91c1c':'rgba(212,175,55,0.15)') + ';color:' + (isLiked?'#fff':'#d4af37') + ';border:1px solid #d4af37;border-radius:20px;padding:4px 12px;font-weight:700;cursor:pointer;">♥ ' + ph.likes + '</button>' : '') + '</div><img src="' + url + '" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#0e0c0b;">' + (ph && ph.description ? '<div style="padding:12px 14px;color:#eee;font-size:14px;line-height:1.4;">' + ph.description + '</div>' : '') + '</div>';
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const t = document.getElementById('feed-item-' + startIdx); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 30);
};
window.closeJagaFeed = function() { const b = document.getElementById('jagaZoomBox'); if (b) b.style.display = 'none'; document.body.style.overflow = ''; };
window.likePhotoFromFeed = async function(id, btn) { await likePhoto(id); const ph = allPhotos.find(x => x.id === id); if (ph && btn) { btn.style.background = '#b91c1c'; btn.style.color = '#fff'; btn.innerText = '♥ ' + ph.likes; } };

window.movePhoto = function(id, oldA) {
  let m = document.getElementById('jagaMoveModal');
  if (!m) {
    document.body.insertAdjacentHTML('beforeend', '<div id="jagaMoveModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:100005;align-items:center;justify-content:center;padding:16px;"><div style="background:#1e1916;border:1px solid #d4af37;border-radius:12px;padding:22px;max-width:400px;width:100%;color:#fff;"><h4 style="margin:0 0 12px 0;color:#d4af37;">Przenies zdjecie do folderu</h4><select id="jagaMoveSelect" onchange="document.getElementById(\'jagaMoveNewInp\').style.display=(this.value===\'__NEW__\'?\'block\':\'none\')" style="width:100%;padding:11px;border-radius:8px;background:#141110;color:#fff;border:1px solid #d4af37;margin-bottom:10px;"></select><input type="text" id="jagaMoveNewInp" placeholder="Nazwa nowego folderu..." style="display:none;width:100%;padding:11px;border-radius:8px;background:#141110;color:#fff;border:1px solid #d4af37;margin-bottom:12px;"><div style="display:flex;gap:8px;margin-top:8px;"><button type="button" id="jagaMoveConfirmBtn" style="flex:1;padding:10px;border-radius:8px;border:none;background:#d4af37;color:#141110;font-weight:700;cursor:pointer;">Przenies</button><button type="button" onclick="document.getElementById(\'jagaMoveModal\').style.display=\'none\'" style="flex:1;padding:10px;border-radius:8px;border:1px solid #666;background:transparent;color:#ccc;cursor:pointer;">Anuluj</button></div></div></div>');
    m = document.getElementById('jagaMoveModal');
  }
  const rest = [...new Set(allPhotos.map(x => x.album_name))].filter(a => a && a !== 'Ogólny').sort((a,b) => a.localeCompare(b, 'pl'));
  const albums = ['Ogólny', ...rest];
  const sel = document.getElementById('jagaMoveSelect');
  const inp = document.getElementById('jagaMoveNewInp');
  sel.innerHTML = albums.map(a => '<option value="' + a + '"' + (a === oldA ? ' selected' : '') + '>📁 ' + a + '</option>').join('') + '<option value="__NEW__">+ Utworz nowy folder...</option>';
  inp.style.display = 'none'; inp.value = '';
  m.style.display = 'flex';
  document.getElementById('jagaMoveConfirmBtn').onclick = async () => {
    const target = (sel.value === '__NEW__') ? inp.value.trim() : sel.value;
    if (!target) return alert('Wpisz nazwe nowego folderu!');
    if (target === oldA) { m.style.display = 'none'; return; }
    const { error } = await sb.from('photos').update({ album_name: target }).eq('id', id);
    if (error) return alert('Blad przenoszenia: ' + error.message);
    m.style.display = 'none';
    await loadPhotos(target);
  };
};

window.handleAlbumInlineAction = async function(sel) {
  const act = sel.value;
  sel.value = '';
  const albSel = document.getElementById('albumSelect');
  const alb = albSel ? albSel.value : '';
  if (!alb || alb === '__NEW__') return alert('Najpierw wybierz istniejacy album!');
  if (act === 'rename') {
    if (alb === 'Ogólny') return alert('Album Ogolny jest systemowy.');
    const n = prompt('Nowa nazwa dla folderu "' + alb + '":', alb);
    if (!n || !n.trim() || n.trim() === alb) return;
    const { error } = await sb.from('photos').update({ album_name: n.trim() }).eq('album_name', alb);
    if (error) return alert('Blad: ' + error.message);
    if (typeof currentAlbum !== 'undefined' && currentAlbum === alb) currentAlbum = n.trim();
    await loadPhotos(n.trim());
  } else if (act === 'delete') {
    if (alb === 'Ogólny') return alert('Album Ogolny jest systemowy.');
    const items = allPhotos.filter(x => x.album_name === alb);
    if (!confirm('Usunac caly folder "' + alb + '" ze zdjeciami (' + items.length + ' szt.)?')) return;
    const paths = items.map(x => x.storage_path).filter(Boolean);
    if (paths.length) await sb.storage.from('album-photos').remove(paths);
    const { error } = await sb.from('photos').delete().eq('album_name', alb);
    if (error) return alert('Blad: ' + error.message);
    if (typeof currentAlbum !== 'undefined' && currentAlbum === alb) currentAlbum = 'Wszystkie';
    await loadPhotos();
  } else if (act === 'desc') {
    const sample = allPhotos.find(x => x.album_name === alb);
    const d = prompt('Legenda / opis dla zdjec w folderze "' + alb + '":', sample?.description || '');
    if (d === null) return;
    const { error } = await sb.from('photos').update({ description: d.trim() }).eq('album_name', alb);
    if (error) return alert('Blad: ' + error.message);
    await loadPhotos(alb);
  }
};

window.syncAlbumInlineBar = function() {
  const albSel = document.getElementById('albumSelect');
  const bar = document.getElementById('albumInlineActionBar');
  if (!albSel || !bar) return;
  const val = albSel.value;
  bar.style.display = (val && val !== '__NEW__') ? 'block' : 'none';
  const isSys = (val === 'Ogólny');
  const r = bar.querySelector('option[value="rename"]');
  const d = bar.querySelector('option[value="delete"]');
  if (r) r.disabled = isSys;
  if (d) d.disabled = isSys;
};

setInterval(() => {
  const oldBox = document.getElementById('manageAlbumBox');
  if (oldBox) oldBox.remove();
  const oldDesc = document.getElementById('newPhotoDesc');
  if (oldDesc && oldDesc.closest('.form-group')) oldDesc.closest('.form-group').style.display = 'none';
  const albSel = document.getElementById('albumSelect');
  if (albSel && !document.getElementById('albumInlineActionBar')) {
    albSel.insertAdjacentHTML('afterend', '<div id="albumInlineActionBar" style="margin-bottom:10px;"><select id="albumInlineActionSelect" onchange="handleAlbumInlineAction(this)" style="width:100%;padding:10px;border-radius:8px;background:#26201c;color:#d4af37;border:1px dashed #d4af37;font-weight:600;cursor:pointer;"><option value="">⚙️ Opcje dla wybranego folderu...</option><option value="rename">✏️ Zmien nazwe albumu</option><option value="desc">📝 Korekta legenda / opis folderu</option><option value="delete">🗑️ Usun caly album</option></select></div>');
    albSel.addEventListener('change', syncAlbumInlineBar);
    syncAlbumInlineBar();
  }
}, 400);

window.syncAlbumInlineBar = function() {
  const albSel = document.getElementById('albumSelect');
  const bar = document.getElementById('albumInlineActionBar');
  const newInp = document.getElementById('newAlbumName');
  if (!albSel || !bar) return;
  const val = albSel.value;
  if (newInp) newInp.style.display = (val === '__NEW__') ? 'block' : 'none';
  bar.style.display = (val && val !== '__NEW__') ? 'block' : 'none';
  const isSys = (val === 'Ogólny');
  const r = bar.querySelector('option[value="rename"]');
  const d = bar.querySelector('option[value="delete"]');
  if (r) r.disabled = isSys;
  if (d) d.disabled = isSys;
};

setInterval(() => {
  const albSel = document.getElementById('albumSelect');
  const bar = document.getElementById('albumInlineActionBar');
  if (albSel && bar) syncAlbumInlineBar();
}, 300);

window.likePhoto = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const ph = allPhotos.find(x => x.id === id);
  if (!ph) return;
  if (liked.includes(id)) {
    liked = liked.filter(x => x !== id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    const nextLikes = Math.max(0, Number(ph.likes || 0) - 1);
    await sb.from('photos').update({ likes: nextLikes }).eq('id', id);
  } else {
    liked.push(id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    await sb.rpc('like_photo', { p_id: id });
  }
  await loadPhotos();
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const albums = ['Wszystkie', '👍 Ulubione', ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === '👍 Ulubione') flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const btnStyle = isL ? 'background:#dc2626 !important;color:#fff !important;border-color:#dc2626 !important;box-shadow:0 0 10px rgba(220,38,38,0.6);' : '';
    return '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button class="btn-like ' + (isL ? 'liked' : '') + '" style="' + btnStyle + '" onclick="likePhoto(' + p.id + ')">👍 ' + p.likes + '</button></div>' + (p.description ? '<div style="padding:0 12px 12px;font-size:0.83rem;color:#ddd;">' + p.description + '</div>' : '') + '</div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjęć w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaż więcej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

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
    return '<div id="feed-item-' + idx + '" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><img src="' + url + '" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#0e0c0b;"><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">' + (ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : '') + '</strong>' + (ph ? '<button onclick="likePhotoFromFeed(' + ph.id + ', this)" style="background:' + (isLiked?'#dc2626':'rgba(212,175,55,0.15)') + ';color:' + (isLiked?'#fff':'#d4af37') + ';border:1px solid ' + (isLiked?'#dc2626':'#d4af37') + ';border-radius:20px;padding:4px 12px;font-weight:700;cursor:pointer;">👍 ' + ph.likes + '</button>' : '') + '</div>' + (ph && ph.description ? '<div style="padding:0 14px 12px;color:#eee;font-size:14px;line-height:1.4;">' + ph.description + '</div>' : '') + '</div>';
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const t = document.getElementById('feed-item-' + startIdx); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 30);
};

window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const isL = liked.includes(id);
  if (ph && btn) {
    btn.style.background = isL ? '#dc2626' : 'rgba(212,175,55,0.15)';
    btn.style.borderColor = isL ? '#dc2626' : '#d4af37';
    btn.style.color = isL ? '#fff' : '#d4af37';
    btn.innerText = '👍 ' + ph.likes;
  }
};

window.addEventListener('load', () => {
  if (typeof renderAlbum === 'function' && typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();
});

window.likePhoto = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const ph = allPhotos.find(x => x.id === id);
  if (!ph) return;
  if (liked.includes(id)) {
    liked = liked.filter(x => x !== id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    await sb.rpc('unlike_photo', { p_id: id });
  } else {
    liked.push(id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    await sb.rpc('like_photo', { p_id: id });
  }
  await loadPhotos();
};

setTimeout(() => {
  if (typeof renderAlbum === 'function' && typeof allPhotos !== 'undefined') renderAlbum();
}, 600);

window.likePhoto = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const ph = allPhotos.find(x => x.id === id);
  if (!ph) return;
  if (liked.includes(id)) {
    liked = liked.filter(x => x !== id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Math.max(0, Number(ph.likes || 0) - 1);
    renderAlbum();
    await sb.rpc('unlike_photo', { p_id: id });
  } else {
    liked.push(id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Number(ph.likes || 0) + 1;
    renderAlbum();
    await sb.rpc('like_photo', { p_id: id });
  }
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const albums = ['Wszystkie', '👍 Ulubione', ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;loadPhotos()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === '👍 Ulubione') flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const btnStyle = isL ? 'background:#d4af37 !important;color:#141110 !important;border:1px solid #f3d06b !important;box-shadow:0 0 12px rgba(212,175,55,0.65);' : '';
    return '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button class="btn-like ' + (isL ? 'liked' : '') + '" style="' + btnStyle + '" onclick="likePhoto(' + p.id + ')">👍 ' + p.likes + '</button></div>' + (p.description ? '<div style="padding:0 12px 12px;font-size:0.83rem;color:#ddd;">' + p.description + '</div>' : '') + '</div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjęć w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaż więcej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const isL = liked.includes(id);
  if (ph && btn) {
    btn.style.background = isL ? '#d4af37' : 'rgba(212,175,55,0.15)';
    btn.style.borderColor = isL ? '#f3d06b' : '#d4af37';
    btn.style.boxShadow = isL ? '0 0 12px rgba(212,175,55,0.65)' : 'none';
    btn.style.color = isL ? '#141110' : '#d4af37';
    btn.innerText = '👍 ' + ph.likes;
  }
};

document.addEventListener('click', (e) => {
  if (e.target.closest('#nav-album, [onclick*="showPage(\'album\')"]')) {
    if (typeof loadPhotos === 'function') loadPhotos();
  }
});

window.likePhoto = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const ph = allPhotos.find(x => x.id === id);
  if (!ph) return;
  if (liked.includes(id)) {
    liked = liked.filter(x => x !== id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Math.max(0, Number(ph.likes || 0) - 1);
    renderAlbum();
    await sb.rpc('unlike_photo', { p_id: id });
  } else {
    liked.push(id);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Number(ph.likes || 0) + 1;
    renderAlbum();
    await sb.rpc('like_photo', { p_id: id });
  }
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const albums = ['Wszystkie', favTab, ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const btnNorm = 'background:rgba(197,155,72,0.14) !important;border:1px solid #C59B48 !important;color:#C59B48 !important;box-shadow:none !important;';
    const icoStyle = isL ? 'display:inline-block;filter:none;opacity:1;' : 'display:inline-block;filter:grayscale(1) brightness(1.1);opacity:0.55;';
    return '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button class="btn-like" style="' + btnNorm + '" onclick="likePhoto(' + p.id + ')"><span style="' + icoStyle + '">\uD83D\uDC4D</span> ' + p.likes + '</button></div>' + (p.description ? '<div style="padding:0 12px 12px;font-size:0.83rem;color:#ddd;">' + p.description + '</div>' : '') + '</div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaz wiecej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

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
    const isL = ph && liked.includes(ph.id);
    const icoStyle = isL ? 'display:inline-block;filter:none;opacity:1;' : 'display:inline-block;filter:grayscale(1) brightness(1.1);opacity:0.55;';
    return '<div id="feed-item-' + idx + '" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><img src="' + url + '" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#0e0c0b;"><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">' + (ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : '') + '</strong>' + (ph ? '<button onclick="likePhotoFromFeed(' + ph.id + ', this)" style="background:rgba(197,155,72,0.14);color:#C59B48;border:1px solid #C59B48;border-radius:20px;padding:4px 12px;font-weight:700;cursor:pointer;"><span style="' + icoStyle + '">\uD83D\uDC4D</span> ' + ph.likes + '</button>' : '') + '</div>' + (ph && ph.description ? '<div style="padding:0 14px 12px;color:#eee;font-size:14px;line-height:1.4;">' + ph.description + '</div>' : '') + '</div>';
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const t = document.getElementById('feed-item-' + startIdx); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 30);
};

window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const isL = liked.includes(id);
  const icoStyle = isL ? 'display:inline-block;filter:none;opacity:1;' : 'display:inline-block;filter:grayscale(1) brightness(1.1);opacity:0.55;';
  if (ph && btn) btn.innerHTML = '<span style="' + icoStyle + '">\uD83D\uDC4D</span> ' + ph.likes;
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const albums = ['Wszystkie', favTab, ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  const boxCss = 'background:rgba(197,155,72,0.14) !important;border:1px solid #C59B48 !important;color:#C59B48 !important;box-shadow:none !important;padding:5px 12px;border-radius:50px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:5px;';
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const thumbColor = isL ? '#facc15' : '#8a827a';
    const svgThumb = '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + thumbColor + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    return '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button type="button" style="' + boxCss + '" onclick="likePhoto(' + p.id + ')">' + svgThumb + '<span>' + p.likes + '</span></button></div>' + (p.description ? '<div style="padding:0 12px 12px;font-size:0.83rem;color:#ddd;">' + p.description + '</div>' : '') + '</div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaz wiecej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const isL = liked.includes(id);
  const thumbColor = isL ? '#facc15' : '#8a827a';
  const svgThumb = '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + thumbColor + '" style="display:inline-block;vertical-align:middle;margin-right:4px;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
  if (ph && btn) btn.innerHTML = svgThumb + ph.likes;
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const albums = ['Wszystkie', favTab, ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;-webkit-tap-highlight-color:transparent;';
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const thumbColor = isL ? '#facc15' : '#8a827a';
    const numColor = isL ? '#facc15' : '#C8BFB6';
    const svgThumb = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + thumbColor + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    return '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + numColor + ';" onclick="likePhoto(' + p.id + ')">' + svgThumb + '<span>' + p.likes + '</span></button></div>' + (p.description ? '<div style="padding:0 12px 12px;font-size:0.83rem;color:#ddd;">' + p.description + '</div>' : '') + '</div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaz wiecej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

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
  const flatBtn = 'background:transparent;border:none;outline:none;box-shadow:none;padding:4px 6px;font-weight:700;font-size:15px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
  feed.innerHTML = lbList.map((url, idx) => {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
    const isL = ph && liked.includes(ph.id);
    const thumbColor = isL ? '#facc15' : '#8a827a';
    const numColor = isL ? '#facc15' : '#C8BFB6';
    const svgThumb = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + thumbColor + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    return '<div id="feed-item-' + idx + '" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><img src="' + url + '" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#0e0c0b;"><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">' + (ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : '') + '</strong>' + (ph ? '<button type="button" onfocus="this.blur()" onclick="likePhotoFromFeed(' + ph.id + ', this)" style="' + flatBtn + 'color:' + numColor + ';">' + svgThumb + '<span>' + ph.likes + '</span></button>' : '') + '</div>' + (ph && ph.description ? '<div style="padding:0 14px 12px;color:#eee;font-size:14px;line-height:1.4;">' + ph.description + '</div>' : '') + '</div>';
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const t = document.getElementById('feed-item-' + startIdx); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 30);
};

window.likePhotoFromFeed = async function(id, btn) {
  await likePhoto(id);
  const ph = allPhotos.find(x => x.id === id);
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const isL = liked.includes(id);
  const thumbColor = isL ? '#facc15' : '#8a827a';
  const numColor = isL ? '#facc15' : '#C8BFB6';
  const svgThumb = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + thumbColor + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
  if (ph && btn) { btn.style.color = numColor; btn.innerHTML = svgThumb + '<span>' + ph.likes + '</span>'; }
};

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const albums = ['Wszystkie', favTab, ...new Set(allPhotos.map(p => p.album_name))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';visibleCount=24;renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  const shw = flt.slice(0, visibleCount);
  lbList = flt.map(p => p.image_url);
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  let out = shw.length ? shw.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
  if (flt.length > visibleCount) out += '<div style="grid-column:1/-1;text-align:center;margin-top:20px;"><button class="btn-card btn-card-outline" onclick="visibleCount+=24;renderAlbum()">Pokaz wiecej (' + shw.length + ' z ' + flt.length + ')</button></div>';
  grid.innerHTML = out;
};

window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const startIdx = (i + lbList.length) % lbList.length;
  let box = document.getElementById('jagaZoomBox');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', '<div id="jagaZoomBox" style="display:none;position:fixed;inset:0;background:#141110;z-index:99999;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:60px 12px 40px 12px;"><button onclick="closeJagaFeed()" style="position:fixed;top:12px;right:14px;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:8px 16px;font-weight:700;font-size:15px;z-index:100001;box-shadow:0 4px 12px rgba(0,0,0,0.5);cursor:pointer;">✕ Zamknij</button><div id="jagaFeedList" style="max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:24px;"></div></div>');
    box = document.getElementById('jagaZoomBox');
  }
  const feed = document.getElementById('jagaFeedList');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const flatBtn = 'background:transparent;border:none;outline:none;box-shadow:none;padding:4px 6px;font-weight:700;font-size:15px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
  feed.innerHTML = lbList.map((url, idx) => {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
    const isL = ph && liked.includes(ph.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const desc = (ph && ph.description && ph.description.trim()) ? ph.description : '<span style="color:#8a827a;font-style:italic;">Brak opisu</span>';
    return '<div id="feed-item-' + idx + '" style="background:#1e1916;border:1px solid rgba(212,175,55,0.4);border-radius:12px;overflow:hidden;"><div style="display:flex;align-items:stretch;background:#0e0c0b;"><div style="flex:1;min-width:0;display:flex;align-items:center;justify-content:center;"><img src="' + url + '" style="width:100%;max-height:76vh;object-fit:contain;display:block;"></div><div style="width:clamp(135px,34%,280px);flex-shrink:0;border-left:1px solid rgba(212,175,55,0.3);background:#181412;padding:12px;overflow-y:auto;max-height:76vh;color:#eee;font-size:14px;line-height:1.45;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;color:#d4af37;margin-bottom:6px;font-weight:700;">Opis</div>' + desc + '</div></div><div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(212,175,55,0.2);"><strong style="color:#d4af37;font-size:15px;">' + (ph ? 'Nr ' + ph.photo_number + ' • ' + ph.album_name : '') + '</strong>' + (ph ? '<button type="button" onfocus="this.blur()" onclick="likePhotoFromFeed(' + ph.id + ', this)" style="' + flatBtn + 'color:' + nc + ';">' + svg + '<span>' + ph.likes + '</span></button>' : '') + '</div></div>';
  }).join('');
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const t = document.getElementById('feed-item-' + startIdx); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 30);
};

window.switchAdmTab = function(n) {
  ['photos', 'blacklist', 'lock'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    const isAct = oc.includes("'" + n + "'") || oc.includes('"' + n + '"');
    btn.classList.toggle('btn-card-gold', isAct);
    btn.classList.toggle('btn-card-outline', !isAct);
  });
};

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.admin-tabs button');
  if (!btn) return;
  const bar = btn.closest('.admin-tabs');
  bar.querySelectorAll('button').forEach(b => {
    const active = (b === btn);
    b.classList.toggle('btn-card-gold', active);
    b.classList.toggle('btn-card-outline', !active);
    b.style.backgroundColor = active ? '#C59B48' : 'rgba(255, 255, 255, 0.03)';
    b.style.color = active ? '#1A1614' : '#F9F6F0';
  });
});

window.getVisitorIP = async function() {
  try {
    const r = await fetch('https://ipify.org');
    const j = await r.json();
    return j.ip || 'nieznane';
  } catch (e) { return 'nieznane'; }
};

window.loadReviews = async function() {
  const mount = document.getElementById('opinieMount');
  if (!mount || typeof sb === 'undefined') return;
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!sess.session;
  const { data: revs } = await sb.from('reviews').select('*').eq('is_spam', false).order('created_at', { ascending: false });
  const list = revs || [];
  const formHtml = '<div style="background:#241F1C;border:1px solid #C59B48;border-radius:12px;padding:24px;margin-bottom:32px;color:#F9F6F0;"><h3 style="font-family:var(--font-serif);color:#C59B48;margin-bottom:14px;">Dodaj swoją opinię</h3><div style="display:grid;grid-template-columns:1fr 180px;gap:12px;margin-bottom:12px;"><input type="text" id="revAuthor" placeholder="Twoje imię" maxlength="50" style="padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;"><select id="revRating" style="padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#facc15;font-weight:700;"><option value="5">★★★★★ (5/5)</option><option value="4">★★★★☆ (4/5)</option><option value="3">★★★☆☆ (3/5)</option><option value="2">★★☆☆☆ (2/5)</option><option value="1">★☆☆☆☆ (1/5)</option></select></div><textarea id="revText" rows="3" placeholder="Napisz kilka słów o swojej fryzurze i wizycie..." maxlength="800" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:12px;font-family:inherit;"></textarea><button type="button" id="btnSendReview" onclick="submitReview()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">Opublikuj opinię</button></div>';
  const cardsHtml = list.length ? list.map(r => {
    const stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
    const dt = new Date(r.created_at).toLocaleDateString('pl-PL');
    const admBar = isAdm ? '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(255,255,255,0.15);display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#aaa;"><span>IP: ' + (r.author_ip || 'brak') + '</span><button type="button" onclick="markReviewSpam(' + r.id + ',\'' + (r.author_ip || '').replace(/'/g, '') + '\')" style="background:#b91c1c;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-weight:700;cursor:pointer;">🚫 Spam i blokuj IP</button></div>' : '';
    return '<div style="background:#fff;border:1px solid rgba(197,155,72,0.4);border-left:4px solid #C59B48;border-radius:10px;padding:18px 20px;margin-bottom:16px;box-shadow:0 4px 14px rgba(0,0,0,0.05);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><strong style="font-size:1.05rem;color:#241C18;">' + r.author_name.replace(/</g, '&lt;') + '</strong><span style="color:#d97706;font-size:1.1rem;letter-spacing:1px;">' + stars + '</span></div><div style="font-size:0.8rem;color:#777;margin-bottom:8px;">' + dt + '</div><p style="color:#333;margin:0;white-space:pre-line;">' + r.comment.replace(/</g, '&lt;') + '</p>' + admBar + '</div>';
  }).join('') : '<p style="text-align:center;color:#5C524B;padding:20px;">Brak jeszcze opinii. Bądź pierwszą osobą, która doda swój komentarz!</p>';
  mount.innerHTML = formHtml + '<div>' + cardsHtml + '</div>';
};

window.submitReview = async function() {
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie...'; }
  const ip = await getVisitorIP();
  const { data: banned } = await sb.from('blacklist').select('id').eq('ip_or_id', ip).maybeSingle();
  if (banned) {
    if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
    return alert('Dodawanie opinii z tego adresu IP zostało zablokowane przez administratora.');
  }
  const { error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: ip, is_spam: false });
  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.markReviewSpam = async function(id, ip) {
  if (!confirm('Przenieść tę opinię do SPAMU i zablokować adres IP (' + ip + ')?')) return;
  await sb.from('reviews').update({ is_spam: true }).eq('id', id);
  if (ip && ip !== 'nieznane') {
    const { data: ex } = await sb.from('blacklist').select('id').eq('ip_or_id', ip).maybeSingle();
    if (!ex) await sb.from('blacklist').insert({ ip_or_id: ip, reason: 'Spam w opiniach' });
  }
  await loadReviews();
  if (typeof loadSpamReviews === 'function') loadSpamReviews();
  if (typeof loadBlacklist === 'function') loadBlacklist();
  alert('Opinia przeniesiona do SPAMU, a adres IP został zablokowany!');
};

window.restoreSpamReview = async function(id) {
  await sb.from('reviews').update({ is_spam: false }).eq('id', id);
  loadSpamReviews();
  loadReviews();
};

window.deleteSpamReview = async function(id) {
  if (!confirm('Usunąć trwale tę opinię ze spamu?')) return;
  await sb.from('reviews').delete().eq('id', id);
  loadSpamReviews();
};

window.loadSpamReviews = async function() {
  const blTab = document.getElementById('admTab-blacklist');
  if (!blTab || typeof sb === 'undefined') return;
  let box = document.getElementById('adminSpamReviewsBox');
  if (!box) {
    blTab.insertAdjacentHTML('beforeend', '<hr style="border-color:rgba(212,175,55,0.3);margin:24px 0;"><h3 style="color:#d4af37;margin-bottom:10px;">Opinie oznaczone jako SPAM</h3><div id="adminSpamReviewsBox"></div>');
    box = document.getElementById('adminSpamReviewsBox');
  }
  const { data } = await sb.from('reviews').select('*').eq('is_spam', true).order('created_at', { ascending: false });
  box.innerHTML = (data && data.length) ? data.map(r => '<div style="padding:10px;border:1px solid #444;border-radius:8px;margin-bottom:8px;background:#141110;"><div style="display:flex;justify-content:space-between;font-size:13px;color:#d4af37;"><strong>' + r.author_name + ' (IP: ' + (r.author_ip || '-') + ')</strong><div><button onclick="restoreSpamReview(' + r.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:4px;padding:3px 8px;margin-right:6px;cursor:pointer;">Przywróć</button><button onclick="deleteSpamReview(' + r.id + ')" style="background:#b91c1c;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;">Usuń</button></div></div><div style="font-size:13px;color:#ccc;margin-top:6px;">' + r.comment + '</div></div>').join('') : '<p style="color:#888;font-size:14px;">Brak opinii w folderze SPAM.</p>';
};

window.addEventListener('load', () => { loadReviews(); loadSpamReviews(); });
document.addEventListener('click', (e) => {
  if (e.target.closest('#nav-opinie, [onclick*="showPage(\'opinie\')"]')) loadReviews();
  if (e.target.closest('[onclick*="switchAdmTab(\'blacklist\')"]')) loadSpamReviews();
});

window.toggleReviewForm = function(editId) {
  const box = document.getElementById('revFormBox');
  if (!box) return;
  if (editId) {
    const r = (window._allReviews || []).find(x => x.id === editId);
    if (!r) return;
    window._editingRevId = editId;
    document.getElementById('revAuthor').value = r.author_name;
    document.getElementById('revRating').value = String(r.rating || 5);
    document.getElementById('revText').value = r.comment;
    document.getElementById('revFormTitle').innerText = 'Edytuj swoją opinię';
    document.getElementById('btnSendReview').innerText = 'Zapisz zmiany';
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  window._editingRevId = null;
  document.getElementById('revAuthor').value = '';
  document.getElementById('revRating').value = '5';
  document.getElementById('revText').value = '';
  document.getElementById('revFormTitle').innerText = 'Dodaj swoją opinię';
  document.getElementById('btnSendReview').innerText = 'Opublikuj opinię';
  box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
};

window.loadReviews = async function() {
  const mount = document.getElementById('opinieMount');
  if (!mount || typeof sb === 'undefined') return;
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!sess.session;
  const { data: revs } = await sb.from('reviews').select('*').eq('is_spam', false).order('created_at', { ascending: false });
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const raw = revs || [];
  const mine = raw.filter(r => myIds.includes(r.id));
  const others = raw.filter(r => !myIds.includes(r.id));
  const list = [...mine, ...others];
  window._allReviews = list;

  const topTabs = '<div style="display:flex;justify-content:center;gap:12px;margin-bottom:20px;"><button type="button" onclick="toggleReviewForm()" class="btn-card btn-card-gold" style="cursor:pointer;">➕ Dodaj opinię</button></div>';
  const formHtml = '<div id="revFormBox" style="display:none;background:#241F1C;border:1px solid #C59B48;border-radius:12px;padding:22px;margin-bottom:24px;color:#F9F6F0;"><h3 id="revFormTitle" style="font-family:var(--font-serif);color:#C59B48;margin-bottom:14px;">Dodaj swoją opinię</h3><div style="display:grid;grid-template-columns:1fr 180px;gap:12px;margin-bottom:12px;"><input type="text" id="revAuthor" placeholder="Twoje imię" maxlength="50" style="padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;"><select id="revRating" style="padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#facc15;font-weight:700;"><option value="5">★★★★★ (5/5)</option><option value="4">★★★★☆ (4/5)</option><option value="3">★★★☆☆ (3/5)</option><option value="2">★★☆☆☆ (2/5)</option><option value="1">★☆☆☆☆ (1/5)</option></select></div><textarea id="revText" rows="3" placeholder="Napisz kilka słów o swojej fryzurze i wizycie..." maxlength="800" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:12px;font-family:inherit;"></textarea><div style="display:flex;gap:10px;"><button type="button" id="btnSendReview" onclick="submitReview()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Opublikuj opinię</button><button type="button" onclick="document.getElementById(\'revFormBox\').style.display=\'none\'" class="btn-card btn-card-outline" style="cursor:pointer;">Anuluj</button></div></div>';

  const cardsHtml = list.length ? list.map(r => {
    const isMine = myIds.includes(r.id);
    const stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
    const dt = new Date(r.created_at).toLocaleDateString('pl-PL');
    const mineBadge = isMine ? ' <span style="background:#C59B48;color:#141110;font-size:11px;padding:2px 7px;border-radius:4px;margin-left:6px;font-weight:700;">Twoja opinia</span>' : '';
    const editBtn = isMine ? '<button type="button" onclick="toggleReviewForm(' + r.id + ')" style="background:#241F1C;color:#C59B48;border:1px solid #C59B48;border-radius:6px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">✏️ Edytuj</button>' : '<span></span>';
    const admBtn = isAdm ? '<button type="button" onclick="markReviewSpam(' + r.id + ',\'' + (r.author_ip || '').replace(/'/g, '') + '\')" style="background:#b91c1c;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;">🚫 Spam i blokuj IP (' + (r.author_ip || '?') + ')</button>' : '';
    return '<div style="background:#fff;border:1px solid rgba(197,155,72,0.45);border-left:4px solid #C59B48;border-radius:10px;padding:16px 18px;margin-bottom:14px;box-shadow:0 4px 14px rgba(0,0,0,0.05);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="font-size:1.05rem;color:#241C18;">' + r.author_name.replace(/</g, '&lt;') + mineBadge + '</strong><span style="color:#d97706;font-size:1.1rem;letter-spacing:1px;">' + stars + '</span></div><div style="font-size:0.8rem;color:#777;margin-bottom:8px;">' + dt + '</div><p style="color:#333;margin:0 0 10px 0;white-space:pre-line;">' + r.comment.replace(/</g, '&lt;') + '</p><div style="display:flex;justify-content:flex-end;align-items:center;">' + editBtn + admBtn + '</div></div>';
  }).join('') : '<p style="text-align:center;color:#5C524B;padding:20px;">Brak jeszcze opinii. Kliknij „Dodaj opinię”, aby dodać pierwszy wpis!</p>';

  mount.innerHTML = topTabs + formHtml + '<div style="max-height:58vh;overflow-y:auto;padding-right:6px;">' + cardsHtml + '</div>';
};

window.submitReview = async function() {
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  const ip = await getVisitorIP();
  const { data: banned } = await sb.from('blacklist').select('id').eq('ip_or_id', ip).maybeSingle();
  if (banned) {
    if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
    return alert('Dodawanie i edycja opinii z tego adresu IP zostały zablokowane.');
  }
  if (window._editingRevId) {
    const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', window._editingRevId);
    if (btn) btn.disabled = false;
    if (error) return alert('Nie udało się zapisać zmian: ' + error.message);
    window._editingRevId = null;
    await loadReviews();
    alert('Twoja opinia została zaktualizowana!');
    return;
  }
  const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: ip, is_spam: false }).select('id').single();
  if (btn) btn.disabled = false;
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
  }
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

setTimeout(() => { if (typeof loadReviews === 'function') loadReviews(); }, 300);

setInterval(() => {
  const m = document.getElementById('opinieMount');
  if (m && !m.innerHTML.trim() && typeof loadReviews === 'function') loadReviews();
}, 400);

setInterval(() => {
  if (!document.getElementById('page-opinie')) {
    const ftr = document.querySelector('footer');
    if (ftr) {
      ftr.insertAdjacentHTML('beforebegin', '<section id="page-opinie" class="page-view"><div class="subpage-content"><div class="container"><div class="section-header"><h2>Opinie Klientek</h2><p>Podziel się swoją opinią o wizycie w Jaga-Studio Splotów w Bielawie.</p></div><div id="opinieMount"></div><div class="bottom-return"><a class="btn-return-bottom" onclick="showPage(\'home\')">← Powrót do wizytówki</a></div></div></div></section>');
      if (location.hash === '#opinie' && typeof showPage === 'function') showPage('opinie');
    }
  }
  const pg = document.getElementById('page-opinie');
  const nav = document.getElementById('nav-opinie');
  if (pg && nav && nav.classList.contains('active-link') && !pg.classList.contains('active')) {
    pg.classList.add('active');
    pg.style.display = 'flex';
  }
  const m = document.getElementById('opinieMount');
  if (m && !m.innerHTML.trim() && typeof loadReviews === 'function') loadReviews();
}, 300);

window.deletePublicReview = async function(id) {
  if (!confirm('Czy na pewno usunąć tę opinię (bez blokowania IP)?')) return;
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) return alert('Błąd usuwania: ' + error.message);
  await loadReviews();
};

const _origLoadReviews = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviews();
  const { data: sess } = await sb.auth.getSession();
  if (!sess.session) return;
  document.querySelectorAll('#opinieMount button[onclick^="markReviewSpam("]').forEach(btn => {
    if (btn.parentElement.querySelector('.btn-del-rev-plain')) return;
    const m = btn.getAttribute('onclick').match(/markReviewSpam\((\d+)/);
    if (!m) return;
    btn.insertAdjacentHTML('beforebegin', '<button type="button" class="btn-del-rev-plain" onclick="deletePublicReview(' + m[1] + ')" style="background:#444;color:#fff;border:1px solid #777;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;">🗑️ Usuń</button>');
  });
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) return alert('Nie udało się usunąć opinii: ' + error.message);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  myIds = myIds.filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  await loadReviews();
};

const _baseToggleForm = window.toggleReviewForm;
window.toggleReviewForm = function(editId) {
  if (!editId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) {
      return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
    }
  }
  _baseToggleForm(editId);
};

const _baseSubmitRev = window.submitReview;
window.submitReview = async function() {
  if (!window._editingRevId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) {
      return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
    }
  }
  await _baseSubmitRev();
};

window.markReviewSpam = async function(id, ip) {
  if (!confirm('Przenieść WSZYSTKIE opinie tego klienta do SPAMU i zablokować adres IP (' + ip + ')?')) return;
  if (ip && ip !== 'nieznane') {
    await sb.from('reviews').update({ is_spam: true }).eq('author_ip', ip);
    const { data: ex } = await sb.from('blacklist').select('id').eq('ip_or_id', ip).maybeSingle();
    if (!ex) await sb.from('blacklist').insert({ ip_or_id: ip, reason: 'Spam w opiniach' });
  } else {
    await sb.from('reviews').update({ is_spam: true }).eq('id', id);
  }
  await loadReviews();
  if (typeof loadSpamReviews === 'function') loadSpamReviews();
  if (typeof loadBlacklist === 'function') loadBlacklist();
  alert('Wszystkie opinie tego klienta trafiły do SPAMU, a IP zostało zablokowane!');
};

const _prevLoadRev2 = window.loadReviews;
window.loadReviews = async function() {
  await _prevLoadRev2();
  document.querySelectorAll('#opinieMount button[onclick^="toggleReviewForm("]').forEach(editBtn => {
    if (editBtn.parentElement.querySelector('.btn-del-own-rev')) return;
    const m = editBtn.getAttribute('onclick').match(/toggleReviewForm\((\d+)\)/);
    if (!m) return;
    editBtn.insertAdjacentHTML('afterend', '<button type="button" class="btn-del-own-rev" onclick="deleteOwnReview(' + m[1] + ')" style="background:#7f1d1d;color:#fff;border:1px solid #ef4444;border-radius:6px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;">🗑️ Usuń</button>');
  });
};

setInterval(() => {
  if (document.getElementById('homeBtnOpinie')) return;
  const albBtn = Array.from(document.querySelectorAll('#page-home a, #page-home button')).find(el => /Zobacz Album/i.test(el.textContent));
  if (albBtn) {
    albBtn.insertAdjacentHTML('afterend', '<a id="homeBtnOpinie" class="btn-card btn-card-outline" onclick="showPage(\'opinie\')" style="cursor:pointer;">Opinie Klientek <span>→</span></a>');
  }
}, 300);

window.setReviewStars = function(val) {
  const inp = document.getElementById('revRating');
  if (inp) inp.value = String(val);
  document.querySelectorAll('#revStarPicker span').forEach(s => {
    const n = Number(s.getAttribute('data-v'));
    s.style.color = (n <= val) ? '#facc15' : '#57504a';
  });
};

setInterval(() => {
  const sel = document.getElementById('revRating');
  if (!sel || sel.tagName !== 'SELECT') return;
  const grid = sel.parentElement;
  if (grid) { grid.style.display = 'flex'; grid.style.flexDirection = 'column'; grid.style.gap = '10px'; }
  const cur = Number(sel.value || 5);
  sel.outerHTML = '<input type="hidden" id="revRating" value="' + cur + '"><div id="revStarPicker" style="display:flex;align-items:center;justify-content:space-between;background:#141110;border:1px solid rgba(197,155,72,0.4);border-radius:8px;padding:8px 14px;"><span style="font-size:13px;color:#C8BFB6;">Ocena:</span><div style="display:flex;gap:6px;">' + [1,2,3,4,5].map(v => '<span data-v="' + v + '" onclick="setReviewStars(' + v + ')" style="font-size:26px;line-height:1;cursor:pointer;color:' + (v<=cur?'#facc15':'#57504a') + ';user-select:none;">★</span>').join('') + '</div></div>';
}, 250);

const _starToggleHook = window.toggleReviewForm;
window.toggleReviewForm = function(editId) {
  _starToggleHook(editId);
  const v = Number(document.getElementById('revRating')?.value || 5);
  setReviewStars(v);
};

setInterval(() => {
  const isDesktop = window.innerWidth > 900;
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    const t = el.textContent.trim();
    if (/Zobacz Album Splotów/i.test(t) || el.id === 'homeBtnOpinie') {
      el.style.display = isDesktop ? 'none' : (el.id === 'homeBtnOpinie' ? 'flex' : 'none');
    }
  });
}, 300);

setInterval(() => {
  const isDesktop = window.innerWidth > 900;
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    const t = el.textContent.trim();
    if (/Zobacz Album/i.test(t) || el.id === 'homeBtnOpinie') {
      el.style.setProperty('display', isDesktop ? 'none' : (el.id === 'homeBtnOpinie' ? 'flex' : 'none'), 'important');
    }
  });
}, 250);

window.getDeviceId = function() {
  let id = localStorage.getItem('jaga_device_id');
  if (!id) {
    id = 'DEV-' + Math.random().toString(36).substring(2, 10).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('jaga_device_id', id);
  }
  return id;
};

window.getVisitorIP = async function() {
  const urls = ['https://ipify.org', 'https://ipify.org', 'https://ipapi.co'];
  for (const u of urls) {
    try {
      const r = await fetch(u, { cache: 'no-store' });
      const j = await r.json();
      if (j && j.ip) return j.ip;
    } catch (e) {}
  }
  return getDeviceId();
};

window.checkFullSiteBan = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  if (sess && sess.session) return false;
  const devId = getDeviceId();
  const ip = await getVisitorIP();
  const checks = [devId, ip].filter(Boolean);
  const { data } = await sb.from('blacklist').select('id').in('ip_or_id', checks).limit(1);
  if (data && data.length > 0) {
    document.body.innerHTML = '<div style="position:fixed;inset:0;background:#0e0c0b;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:999999;font-family:sans-serif;"><h2 style="margin-bottom:12px;">Dostęp zablokowany</h2><p style="color:#aaa;max-width:420px;">Twój dostęp do strony Jaga-Studio Splotów został trwale zablokowany przez administratora.</p></div>';
    return true;
  }
  return false;
};

window.addEventListener('load', () => { checkFullSiteBan(); });

const _prevSubmit3 = window.submitReview;
window.submitReview = async function() {
  if (await checkFullSiteBan()) return;
  const ip = await getVisitorIP();
  const devId = getDeviceId();
  const tag = (ip && ip !== devId) ? (ip + ' | ' + devId) : devId;
  window._forceAuthorTag = tag;
  const origGetIp = window.getVisitorIP;
  window.getVisitorIP = async () => tag;
  await _prevSubmit3();
  window.getVisitorIP = origGetIp;
};

window.markReviewSpam = async function(id, rawTag) {
  if (!confirm('Zablokować całkowicie tego klienta (nie wejdzie już na stronę) i przenieść wszystkie jego opinie do SPAMU?')) return;
  const parts = String(rawTag || '').split('|').map(s => s.trim()).filter(s => s && s !== 'nieznane');
  if (parts.length) {
    for (const token of parts) {
      await sb.from('reviews').update({ is_spam: true }).ilike('author_ip', '%' + token + '%');
      const { data: ex } = await sb.from('blacklist').select('id').eq('ip_or_id', token).maybeSingle();
      if (!ex) await sb.from('blacklist').insert({ ip_or_id: token, reason: 'Spam w opiniach' });
    }
  } else {
    await sb.from('reviews').update({ is_spam: true }).eq('id', id);
  }
  await loadReviews();
  if (typeof loadSpamReviews === 'function') loadSpamReviews();
  if (typeof loadBlacklist === 'function') loadBlacklist();
  alert('Klient został całkowicie zablokowany (IP + Urządzenie), a wszystkie jego opinie trafiły do SPAMU!');
};

window.getVisitorIP = async function() {
  const endpoints = [
    'https://ipify.org',
    'https://ipify.org',
    'https://ipapi.co'
  ];
  for (const u of endpoints) {
    try {
      const r = await fetch(u, { cache: 'no-store' });
      const j = await r.json();
      if (j && j.ip) return j.ip;
    } catch (e) {}
  }
  return getDeviceId();
};

window.checkFullSiteBan = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  if (sess && sess.session) return false;
  const devId = getDeviceId();
  const ip = await getVisitorIP();
  const checks = [...new Set([devId, ip])].filter(Boolean);
  const { data } = await sb.from('blacklist').select('id').in('ip_or_id', checks).limit(1);
  if (data && data.length > 0) {
    document.body.innerHTML = '<div style="position:fixed;inset:0;background:#0e0c0b;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:999999;font-family:sans-serif;"><h2 style="margin-bottom:12px;">Dostęp zablokowany</h2><p style="color:#aaa;max-width:420px;">Twój dostęp do strony Jaga-Studio Splotów został trwale zablokowany przez administratora.</p></div>';
    return true;
  }
  return false;
};

checkFullSiteBan();

window.getClientFingerprint = function() {
  let id = localStorage.getItem('jaga_fp_id');
  if (!id) {
    const m = document.cookie.match(/jaga_fp_id=([^;]+)/);
    if (m) id = m[1];
  }
  if (!id) {
    id = 'DEV-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
  }
  localStorage.setItem('jaga_fp_id', id);
  document.cookie = 'jaga_fp_id=' + id + ';path=/;max-age=31536000';
  return id;
};

window.checkFullSiteBan = async function() {
  if (typeof sb === 'undefined') return false;
  try {
    const { data: sess } = await sb.auth.getSession();
    if (sess && sess.session) return false;
    const fp = getClientFingerprint();
    const { data } = await sb.from('blacklist').select('id').eq('ip_or_id', fp).limit(1);
    if (data && data.length > 0) {
      document.body.innerHTML = '<div style="position:fixed;inset:0;background:#0e0c0b;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:999999;font-family:sans-serif;"><h2 style="margin-bottom:12px;">Dostęp zablokowany</h2><p style="color:#aaa;max-width:420px;">Twój dostęp do strony Jaga-Studio Splotów został trwale zablokowany przez administratora.</p></div>';
      return true;
    }
  } catch (e) {}
  return false;
};

window.submitReview = async function() {
  if (await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (!window._editingRevId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  const fp = getClientFingerprint();
  if (window._editingRevId) {
    const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', window._editingRevId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);
    window._editingRevId = null;
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }
  const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
  }
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.markReviewSpam = async function(id, fp) {
  if (!confirm('Zablokować całkowicie tego klienta (' + fp + ') i przenieść wszystkie jego opinie do SPAMU?')) return;
  if (fp && fp !== 'nieznane' && fp !== '?') {
    await sb.from('reviews').update({ is_spam: true }).eq('author_ip', fp);
    const { data: ex } = await sb.from('blacklist').select('id').eq('ip_or_id', fp).maybeSingle();
    if (!ex) await sb.from('blacklist').insert({ ip_or_id: fp, reason: 'Spam w opiniach' });
  } else {
    await sb.from('reviews').update({ is_spam: true }).eq('id', id);
  }
  await loadReviews();
  if (typeof loadSpamReviews === 'function') loadSpamReviews();
  if (typeof loadBlacklist === 'function') loadBlacklist();
  alert('Klient zablokowany, a wszystkie jego opinie przeniesione do SPAMU!');
};

setInterval(() => { checkFullSiteBan(); }, 3000);

window.getClientFingerprint = function() {
  try {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('JagaSploty2026', 2, 2);
    const raw = [
      navigator.userAgent,
      screen.width + 'x' + screen.height + 'x' + screen.colorDepth,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      navigator.hardwareConcurrency || '',
      navigator.deviceMemory || '',
      c.toDataURL().slice(-64)
    ].join('|');
    let h = 0;
    for (let i = 0; i < raw.length; i++) { h = ((h << 5) - h) + raw.charCodeAt(i); h |= 0; }
    return 'HW-' + Math.abs(h).toString(36).toUpperCase();
  } catch (e) {
    return 'HW-FALLBACK';
  }
};

window.checkFullSiteBan = async function() {
  if (typeof sb === 'undefined') return false;
  try {
    const { data: sess } = await sb.auth.getSession();
    if (sess && sess.session) return false;
    const hw = getClientFingerprint();
    const { data } = await sb.from('blacklist').select('id').ilike('ip_or_id', '%' + hw + '%').limit(1);
    if (data && data.length > 0) {
      document.body.innerHTML = '<div style="position:fixed;inset:0;background:#0e0c0b;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:999999;font-family:sans-serif;"><h2 style="margin-bottom:12px;">Dostęp zablokowany</h2><p style="color:#aaa;max-width:420px;">Twój dostęp do strony Jaga-Studio Splotów został trwale zablokowany przez administratora.</p></div>';
      return true;
    }
  } catch (e) {}
  return false;
};

window.markReviewSpam = async function(id, rawTag) {
  if (!confirm('Zablokować całkowicie tego klienta i przenieść wszystkie jego opinie do SPAMU?')) return;
  const parts = String(rawTag || '').split('|').map(s => s.trim()).filter(s => s && s !== 'nieznane' && s !== '?');
  if (parts.length) {
    for (const token of parts) {
      await sb.from('reviews').update({ is_spam: true }).ilike('author_ip', '%' + token + '%');
      const { data: ex } = await sb.from('blacklist').select('id').eq('ip_or_id', token).maybeSingle();
      if (!ex) await sb.from('blacklist').insert({ ip_or_id: token, reason: 'Spam w opiniach' });
    }
  } else {
    await sb.from('reviews').update({ is_spam: true }).eq('id', id);
  }
  await loadReviews();
  if (typeof loadSpamReviews === 'function') loadSpamReviews();
  if (typeof loadBlacklist === 'function') loadBlacklist();
  alert('Klient zablokowany na stałe (IP + Odcisk urządzenia), a wszystkie jego opinie przeniesione do SPAMU!');
};

setInterval(() => { checkFullSiteBan(); }, 2000);
checkFullSiteBan();

window.checkFullSiteBan = async function() {
  if (typeof sb === 'undefined') return false;
  try {
    const { data: sess } = await sb.auth.getSession();
    if (sess && sess.session) return false;
    const hw = getClientFingerprint();
    const { data: isBanned } = await sb.rpc('check_am_i_banned', { p_hw: hw });
    if (isBanned === true) {
      document.body.innerHTML = '<div style="position:fixed;inset:0;background:#0e0c0b;color:#d4af37;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:999999;font-family:sans-serif;"><h2 style="margin-bottom:12px;">Dostęp zablokowany</h2><p style="color:#aaa;max-width:420px;">Twój dostęp do strony Jaga-Studio Splotów został trwale zablokowany przez administratora.</p></div>';
      return true;
    }
  } catch (e) {}
  return false;
};

checkFullSiteBan();

window._plBadWords = JSON.parse(localStorage.getItem('jaga_badwords_cache') || '[]');
(async () => {
  try {
    if (window._plBadWords.length > 50) return;
    const urls = [
      'https://githubusercontent.com',
      'https://githubusercontent.com'
    ];
    let collected = new Set();
    for (const u of urls) {
      try {
        const r = await fetch(u);
        if (!r.ok) continue;
        const t = await r.text();
        t.split(/\r?\n/).map(w => w.trim().toLowerCase()).filter(w => w.length >= 3).forEach(w => collected.add(w));
      } catch (e) {}
    }
    if (collected.size > 0) {
      window._plBadWords = [...collected];
      localStorage.setItem('jaga_badwords_cache', JSON.stringify(window._plBadWords));
    }
  } catch (e) {}
})();

window.hasProfanity = function(text) {
  const raw = String(text || '').toLowerCase();
  const map = { 'ą':'a','ć':'c','ę':'e','ł':'l','ń':'n','ó':'o','ś':'s','ź':'z','ż':'z','4':'a','3':'e','1':'i','0':'o','5':'s','7':'t','@':'a','$':'s' };
  const norm = raw.split('').map(c => map[c] || c).join('').replace(/[^a-z]/g, '');
  const rx = /(kurw|chuj|huj|pierdol|pierdal|jebac|jebal|jebie|jebany|jebana|jebane|skurw|pizd|kutas|dziwk|szmat|sukinsyn|zjeb|pojeb|odpierd|wypierd|spierd|zapierd|rozpierd|wpierd|fuck|shit|bitch|cunt|asshole|whore)/;
  if (rx.test(norm)) return true;
  const words = raw.split(/[^a-ząćęłńóśźż0-9]+/).filter(Boolean);
  if (window._plBadWords && window._plBadWords.length) {
    for (const w of words) {
      if (window._plBadWords.includes(w)) return true;
    }
  }
  return false;
};

const _profDictSubmit = window.submitReview;
window.submitReview = async function() {
  const name = document.getElementById('revAuthor')?.value || '';
  const comment = document.getElementById('revText')?.value || '';
  if (hasProfanity(name) || hasProfanity(comment)) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  await _profDictSubmit();
};

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

window.syncAdminDeviceSession = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  const hw = getClientFingerprint();
  if (!sess || !sess.session) {
    if (window._jagaPushChannel) { sb.removeChannel(window._jagaPushChannel); window._jagaPushChannel = null; }
    return false;
  }
  const { data: allDevs } = await sb.from('admin_devices').select('*').order('created_at', { ascending: true });
  const list = allDevs || [];
  if (!list.find(d => d.device_hw === hw)) {
    if (list.length >= 3) {
      alert('Osiągnięto limit maksymalnie 3 zalogowanych urządzeń Admina! Wyloguj jedno ze starych urządzeń.');
      await sb.auth.signOut();
      location.reload();
      return false;
    }
    const label = (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Telefon' : 'Komputer') + ' (' + new Date().toLocaleDateString('pl-PL') + ')';
    await sb.from('admin_devices').insert({ device_hw: hw, device_label: label });
  }
  if (typeof renderAdminDevicesList === 'function') renderAdminDevicesList();
  return true;
};

window.removeAdminPushDevice = async function(id, hw) {
  if (!confirm('Odłączyć to urządzenie Admina?')) return;
  await sb.from('admin_devices').delete().eq('id', id);
  if (hw === getClientFingerprint()) { await sb.auth.signOut(); location.reload(); return; }
  if (typeof renderAdminDevicesList === 'function') renderAdminDevicesList();
};

window.renderAdminDevicesList = async function() {
  const box = document.getElementById('adminDevicesListBox');
  if (!box || typeof sb === 'undefined') return;
  const { data } = await sb.from('admin_devices').select('*').order('created_at', { ascending: true });
  const myHw = getClientFingerprint();
  box.innerHTML = (data && data.length) ? data.map(d => '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid rgba(212,175,55,0.3);border-radius:8px;margin-bottom:6px;background:#141110;font-size:13px;"><span>📱 <strong>' + d.device_label + '</strong>' + (d.device_hw === myHw ? ' <span style="color:#4ade80;">(To urządzenie)</span>' : '') + '</span><button type="button" onclick="removeAdminPushDevice(' + d.id + ',\'' + d.device_hw + '\')" style="background:#7f1d1d;color:#fff;border:none;border-radius:5px;padding:4px 8px;cursor:pointer;">Wyloguj</button></div>').join('') : '<p style="color:#888;font-size:13px;">Brak aktywnych urządzeń.</p>';
};

window.sendNativeAdminNotification = async function(rev) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const title = 'Nowa opinia: ' + rev.author_name + ' (' + (rev.rating || 5) + '/5 ★)';
  const opts = { body: rev.comment, tag: 'jaga-rev-' + rev.id, renotify: true };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return; }
  } catch (e) {}
  try { new Notification(title, opts); } catch (e) {}
};

window.enableBrowserPushPermission = async function() {
  if (!('Notification' in window)) return alert('Ta przeglądarka nie obsługuje powiadomień.');
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    await sendNativeAdminNotification({ id: 0, author_name: 'Test', rating: 5, comment: 'Powiadomienia o nowych opiniach działają!' });
  } else {
    alert('Zezwól na powiadomienia w ustawieniach przeglądarki.');
  }
};

window.initAdminRealtimePush = async function() {
  const ok = await syncAdminDeviceSession();
  if (!ok || window._jagaPushChannel) return;
  window._jagaPushChannel = sb.channel('jaga-reviews-silent-push')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reviews' }, async payload => {
      const { data: sess } = await sb.auth.getSession();
      if (!sess || !sess.session) return;
      if (payload && payload.new && !payload.new.is_spam) {
        await sendNativeAdminNotification(payload.new);
        if (typeof loadReviews === 'function') loadReviews();
      }
    })
    .subscribe();
};

window.addEventListener('load', () => {
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('btnEnableAdminPush')) {
    lockTab.insertAdjacentHTML('beforeend', '<hr style="border-color:rgba(212,175,55,0.3);margin:25px 0;"><h3>🔔 Powiadomienia o opiniach (zalogowane urządzenia: max 3)</h3><p style="font-size:13px;color:#bbb;margin-bottom:10px;">Powiadomienia przychodzą na pasek telefonu/komputera tylko gdy jesteś zalogowany jako Admin. Wylogowanie wyłącza powiadomienia.</p><button type="button" id="btnEnableAdminPush" onclick="enableBrowserPushPermission()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;margin-bottom:12px;">🔔 Zezwól na powiadomienia na tym urządzeniu</button><div id="adminDevicesListBox"></div>');
  }
  if (typeof sb !== 'undefined') {
    sb.auth.onAuthStateChange(async (ev) => {
      if (ev === 'SIGNED_OUT') {
        const hw = getClientFingerprint();
        try { await sb.from('admin_devices').delete().eq('device_hw', hw); } catch (e) {}
        if (window._jagaPushChannel) { sb.removeChannel(window._jagaPushChannel); window._jagaPushChannel = null; }
      } else if (ev === 'SIGNED_IN') {
        initAdminRealtimePush();
      }
    });
  }
  initAdminRealtimePush();
});

window.sendReviewEmailAlert = async function(author, rating, comment) {
  try {
    const enabled = localStorage.getItem('jaga_mail_notify_disabled') !== '1';
    if (!enabled) return;
    let targetEmail = 'adziuniek@gmail.com';
    if (typeof sb !== 'undefined') {
      const { data: st } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
      if (st && st.contact_email && st.contact_email.includes('@')) targetEmail = st.contact_email.trim();
    }
    await fetch('https://formsubmit.co' + encodeURIComponent(targetEmail), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: 'Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)',
        Autor: author,
        Ocena: '★'.repeat(rating) + ' (' + rating + '/5)',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
  } catch (e) {}
};

const _mailOrigSubmit = window.submitReview;
window.submitReview = async function() {
  const isNew = !window._editingRevId;
  const author = document.getElementById('revAuthor')?.value.trim() || '';
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim() || '';
  const beforeCount = (window._allReviews || []).length;
  await _mailOrigSubmit();
  const afterCount = (window._allReviews || []).length;
  if (isNew && afterCount > beforeCount) {
    sendReviewEmailAlert(author, rating, comment);
  }
};

window.sendReviewEmailAlert = async function(author, rating, comment, isTest) {
  try {
    let targetEmail = 'adziuniek@gmail.com';
    if (typeof sb !== 'undefined') {
      const { data: st } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
      if (st && st.contact_email && st.contact_email.includes('@')) targetEmail = st.contact_email.trim();
    }
    const res = await fetch('https://formsubmit.co' + encodeURIComponent(targetEmail), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: isTest ? 'Test powiadomien - Jaga-Studio Splotow' : ('Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)'),
        _captcha: 'false',
        Autor: author,
        Ocena: '★'.repeat(rating) + ' (' + rating + '/5)',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    if (isTest) {
      if (res.ok) alert('Wysłano wiadomość na adres: ' + targetEmail + '\nSprawdź skrzynkę (również folder SPAM) i kliknij przycisk Activate Form!');
      else alert('Błąd wysyłki testowej. Sprawdź poprawność adresu e-mail.');
    }
  } catch (e) {
    if (isTest) alert('Błąd połączenia z serwerem pocztowym.');
  }
};

setInterval(() => {
  const pushBtn = document.getElementById('btnEnableAdminPush');
  if (pushBtn && !document.getElementById('btnTestEmailAlert')) {
    pushBtn.insertAdjacentHTML('afterend', '<button type="button" id="btnTestEmailAlert" onclick="sendReviewEmailAlert(\'Test Admin\', 5, \'Test powiadomień e-mail o nowych opiniach\', true)" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;margin-bottom:12px;">📧 Wyślij testowy e-mail (aktywacja powiadomień)</button>');
  }
}, 400);

window.sendReviewEmailAlert = async function(author, rating, comment, isTest) {
  try {
    let targetEmail = 'adziuniek@gmail.com';
    if (typeof sb !== 'undefined') {
      const { data: st } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
      if (st && st.contact_email && st.contact_email.includes('@')) targetEmail = st.contact_email.trim();
    }
    const endpoint = 'https://' + 'formsubmit.co' + '/ajax/' + encodeURIComponent(targetEmail);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: isTest ? 'Test powiadomien - Jaga-Studio Splotow' : ('Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)'),
        _captcha: 'false',
        Autor: author,
        Ocena: '★'.repeat(rating) + ' (' + rating + '/5)',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    const txt = await res.text();
    if (isTest) {
      alert('Status: ' + res.status + '\nAdres: ' + targetEmail + '\nOdpowiedź serwera: ' + txt);
    }
  } catch (e) {
    if (isTest) alert('Błąd połączenia: ' + e.message);
  }
};

window.sendReviewEmailAlert = async function(author, rating, comment, isTest) {
  let targetEmail = 'adziuniek@gmail.com';
  try {
    if (typeof sb !== 'undefined') {
      const { data: st } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
      if (st && st.contact_email && st.contact_email.includes('@')) targetEmail = st.contact_email.trim();
    }
  } catch (e) {}
  const endpoint = 'https://' + 'formsubmit.co' + '/ajax/' + encodeURIComponent(targetEmail);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: isTest ? 'Test powiadomien - Jaga-Studio Splotow' : ('Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)'),
        _captcha: 'false',
        _template: 'table',
        Autor: author,
        Ocena: rating + '/5',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    if (isTest) {
      const txt = await res.text();
      alert('Wysłano na: ' + targetEmail + '\nStatus: ' + res.status + '\nOdpowiedź: ' + txt);
    }
  } catch (e) {
    if (isTest) alert('Błąd wysyłki: ' + e.message);
  }
};

window.submitReview = async function() {
  if (typeof checkFullSiteBan === 'function' && await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (typeof hasProfanity === 'function' && (hasProfanity(name) || hasProfanity(comment))) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  if (!window._editingRevId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  const fp = (typeof getClientFingerprint === 'function') ? getClientFingerprint() : 'DEV-UNKNOWN';
  if (window._editingRevId) {
    const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', window._editingRevId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);
    window._editingRevId = null;
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }
  const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
  }
  await sendReviewEmailAlert(name, rating, comment, false);
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.getActiveNotifyEmail = async function() {
  const admVal = document.getElementById('admEmailInput')?.value.trim();
  if (admVal && admVal.includes('@')) return admVal;
  try {
    if (typeof sb !== 'undefined') {
      const { data: st } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
      if (st && st.contact_email && st.contact_email.includes('@')) return st.contact_email.trim();
    }
  } catch (e) {}
  const mailLink = document.querySelector('a[href^="mailto:"]');
  if (mailLink) {
    const raw = mailLink.getAttribute('href').replace(/^mailto:/i, '').split('?')[0].trim();
    if (raw && raw.includes('@')) return raw;
  }
  return 'agnieszka.afro.loki@onet.pl';
};

window.sendReviewEmailAlert = async function(author, rating, comment, isTest) {
  const targetEmail = await getActiveNotifyEmail();
  const endpoint = 'https://' + 'formsubmit.co' + '/ajax/' + encodeURIComponent(targetEmail);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: isTest ? 'Aktywacja powiadomien - Jaga-Studio Splotow' : ('Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)'),
        _captcha: 'false',
        _template: 'table',
        Autor: author,
        Ocena: rating + '/5',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    if (isTest) {
      alert('Wysłano aktywację na: ' + targetEmail + '\nWejdź na tę skrzynkę (sprawdź też SPAM) i kliknij przycisk "Activate Form", aby otrzymywać powiadomienia o opiniach.');
    }
  } catch (e) {
    if (isTest) alert('Błąd połączenia: ' + e.message);
  }
};

window.saveContactSettings = async function() {
  const phone = document.getElementById('admPhoneInput')?.value.trim();
  const email = document.getElementById('admEmailInput')?.value.trim();
  if (!phone || !email) return alert('Wpisz numer telefonu oraz adres e-mail!');
  const { error } = await sb.from('site_settings').update({ contact_phone: phone, contact_email: email }).eq('id', 1);
  if (error) return alert('Błąd zapisu: ' + error.message);
  applyContactData(phone, email);
  await sendReviewEmailAlert('System Jaga-Studio', 5, 'Aktywacja powiadomien dla nowego adresu: ' + email, true);
};

window.sendReviewEmailAlert = async function(author, rating, comment, isTest) {
  const targetEmail = await getActiveNotifyEmail();
  const endpoint = 'https://formsubmit.co' + encodeURIComponent(targetEmail);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: isTest ? 'Aktywacja powiadomien - Jaga-Studio Splotow' : ('Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)'),
        _captcha: 'false',
        _template: 'table',
        Autor: author,
        Ocena: rating + '/5',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (isTest) {
      alert('Wysłano na: ' + targetEmail + '\nStatus: ' + (data.success || res.status) + '\nSprawdź Gmaila (także zakładkę Oferty/Spam) i kliknij "Activate Form".');
    }
  } catch (e) {
    if (isTest) alert('Błąd połączenia: ' + e.message);
  }
};

window.activateFormSubmitDirect = async function() {
  const targetEmail = await getActiveNotifyEmail();
  const f = document.createElement('form');
  f.method = 'POST';
  f.action = 'https://formsubmit.co' + encodeURIComponent(targetEmail);
  f.target = '_blank';
  const fields = { _subject: 'Aktywacja - Jaga-Studio Splotow', _captcha: 'false', Wiadomosc: 'Aktywacja dla: ' + targetEmail };
  for (const [k, v] of Object.entries(fields)) {
    const inp = document.createElement('input');
    inp.type = 'hidden'; inp.name = k; inp.value = v;
    f.appendChild(inp);
  }
  document.body.appendChild(f); f.submit(); f.remove();
};

window._lastKnownRevId = Number(localStorage.getItem('jaga_last_rev_id') || 0);
window.pollNewReviewsFast = async function() {
  if (typeof sb === 'undefined') return;
  const { data: sess } = await sb.auth.getSession();
  if (!sess || !sess.session) return;
  const { data: latest } = await sb.from('reviews').select('*').eq('is_spam', false).order('id', { ascending: false }).limit(1).maybeSingle();
  if (!latest) return;
  if (window._lastKnownRevId === 0) {
    window._lastKnownRevId = latest.id;
    localStorage.setItem('jaga_last_rev_id', String(latest.id));
    return;
  }
  if (latest.id > window._lastKnownRevId) {
    window._lastKnownRevId = latest.id;
    localStorage.setItem('jaga_last_rev_id', String(latest.id));
    await sendNativeAdminNotification(latest);
    if (typeof loadReviews === 'function') loadReviews();
  }
};

setInterval(pollNewReviewsFast, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pollNewReviewsFast(); });

window.sendReviewEmailAlert = async function(author, rating, comment, isTest, actionType) {
  const targetEmail = await getActiveNotifyEmail();
  const endpoint = 'https://' + 'formsubmit.co' + '/ajax/' + encodeURIComponent(targetEmail);
  const subjects = {
    new: 'Nowa opinia na stronie Jaga-Studio Splotow (' + rating + '/5)',
    edit: 'EDYCJA opinii na stronie Jaga-Studio Splotow (' + rating + '/5)',
    delete: 'USUNIECIE opinii przez klienta - Jaga-Studio Splotow'
  };
  const subj = isTest ? 'Aktywacja powiadomien - Jaga-Studio Splotow' : (subjects[actionType] || subjects.new);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: subj,
        _captcha: 'false',
        _template: 'table',
        Zdarzenie: isTest ? 'Test' : (actionType === 'edit' ? 'Klient edytowal opinie' : (actionType === 'delete' ? 'Klient usunal opinie' : 'Nowa opinia')),
        Autor: author,
        Ocena: rating + '/5',
        Tresc_opinii: comment,
        Strona: 'https://jaga-sploty.pl'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (isTest) {
      alert('Wysłano na: ' + targetEmail + '\nStatus: ' + (data.success || res.status) + '\nSprawdź Gmaila i kliknij "Activate Form".');
    }
  } catch (e) {
    if (isTest) alert('Błąd połączenia: ' + e.message);
  }
};

window.submitReview = async function() {
  if (typeof checkFullSiteBan === 'function' && await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (typeof hasProfanity === 'function' && (hasProfanity(name) || hasProfanity(comment))) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  if (!window._editingRevId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  const fp = (typeof getClientFingerprint === 'function') ? getClientFingerprint() : 'DEV-UNKNOWN';
  if (window._editingRevId) {
    const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', window._editingRevId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);
    window._editingRevId = null;
    await sendReviewEmailAlert(name, rating, comment, false, 'edit');
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }
  const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
  }
  await sendReviewEmailAlert(name, rating, comment, false, 'new');
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) return alert('Nie udało się usunąć opinii: ' + error.message);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  myIds = myIds.filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  if (rev) await sendReviewEmailAlert(rev.author_name, rev.rating || 5, rev.comment, false, 'delete');
  await loadReviews();
};

window._isSubmittingRev = false;
window.submitReview = async function() {
  if (window._isSubmittingRev) return;
  if (typeof checkFullSiteBan === 'function' && await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (typeof hasProfanity === 'function' && (hasProfanity(name) || hasProfanity(comment))) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  const editId = window._editingRevId;
  if (!editId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  window._isSubmittingRev = true;
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  try {
    if (editId) {
      const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', editId);
      if (error) return alert('Błąd zapisu: ' + error.message);
      window._editingRevId = null;
      await sendReviewEmailAlert(name, rating, comment, false, 'edit');
      await loadReviews();
      return alert('Twoja opinia została zaktualizowana!');
    }
    const fp = (typeof getClientFingerprint === 'function') ? getClientFingerprint() : 'DEV-UNKNOWN';
    const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
    if (error) return alert('Nie udało się dodać opinii: ' + error.message);
    if (ins && ins.id) {
      const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
      if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
    }
    await sendReviewEmailAlert(name, rating, comment, false, 'new');
    await loadReviews();
    alert('Dziękujemy za dodanie opinii!');
  } finally {
    window._isSubmittingRev = false;
    if (btn) { btn.disabled = false; btn.innerText = editId ? 'Zapisz zmiany' : 'Opublikuj opinię'; }
  }
};

window._isSubmittingRev = false;
window.submitReview = async function() {
  if (window._isSubmittingRev) return;
  if (typeof checkFullSiteBan === 'function' && await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (typeof hasProfanity === 'function' && (hasProfanity(name) || hasProfanity(comment))) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  const editId = window._editingRevId;
  if (!editId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  window._isSubmittingRev = true;
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  try {
    if (editId) {
      const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', editId);
      if (error) return alert('Błąd zapisu: ' + error.message);
      window._editingRevId = null;
      const box = document.getElementById('revFormBox');
      if (box) box.style.display = 'none';
      await sendReviewEmailAlert(name, rating, comment, false, 'edit');
      await loadReviews();
      alert('Twoja opinia została zaktualizowana!');
      return;
    }
    const fp = (typeof getClientFingerprint === 'function') ? getClientFingerprint() : 'DEV-UNKNOWN';
    const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
    if (error) return alert('Nie udało się dodać opinii: ' + error.message);
    if (ins && ins.id) {
      const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
      if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
    }
    const box = document.getElementById('revFormBox');
    if (box) box.style.display = 'none';
    await sendReviewEmailAlert(name, rating, comment, false, 'new');
    await loadReviews();
    alert('Dziękujemy za dodanie opinii!');
  } finally {
    window._isSubmittingRev = false;
    if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  }
};

window._isSubmittingRev = false;
window.submitReview = async function() {
  if (window._isSubmittingRev) return;
  if (typeof checkFullSiteBan === 'function' && await checkFullSiteBan()) return;
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  if (typeof hasProfanity === 'function' && (hasProfanity(name) || hasProfanity(comment))) {
    return alert('Opinia lub podpis zawiera niedozwolone słowa (wulgaryzmy). Popraw treść przed publikacją.');
  }
  const editId = window._editingRevId;
  if (!editId) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
    if (activeMine.length >= 3) return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  window._isSubmittingRev = true;
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
  try {
    if (editId) {
      const { error } = await sb.from('reviews').update({ author_name: name, rating, comment }).eq('id', editId);
      if (error) return alert('Błąd zapisu: ' + error.message);
      window._editingRevId = null;
      const box = document.getElementById('revFormBox');
      if (box) box.style.display = 'none';
      const localItem = (window._allReviews || []).find(r => r.id === editId);
      if (localItem) { localItem.author_name = name; localItem.rating = rating; localItem.comment = comment; }
      await loadReviews();
      sendReviewEmailAlert(name, rating, comment, false, 'edit');
      alert('Twoja opinia została zaktualizowana!');
      return;
    }
    const fp = (typeof getClientFingerprint === 'function') ? getClientFingerprint() : 'DEV-UNKNOWN';
    const { data: ins, error } = await sb.from('reviews').insert({ author_name: name, rating, comment, author_ip: fp, is_spam: false }).select('id').single();
    if (error) return alert('Nie udało się dodać opinii: ' + error.message);
    if (ins && ins.id) {
      const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
      if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
    }
    const box = document.getElementById('revFormBox');
    if (box) box.style.display = 'none';
    await loadReviews();
    sendReviewEmailAlert(name, rating, comment, false, 'new');
    alert('Dziękujemy za dodanie opinii!');
  } finally {
    window._isSubmittingRev = false;
    if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  }
};

const _prevEditToggle = window.toggleReviewForm;
window.toggleReviewForm = function(editId) {
  _prevEditToggle(editId);
  if (editId) {
    setTimeout(() => {
      const txt = document.getElementById('revText');
      if (txt) {
        txt.focus();
        const len = txt.value.length;
        txt.setSelectionRange(len, len);
      }
    }, 80);
  }
};

window.toggleReviewForm = function(editId) {
  const box = document.getElementById('revFormBox');
  const txt = document.getElementById('revText');
  if (!box) return;
  if (editId) {
    const r = (window._allReviews || []).find(x => x.id === editId);
    if (!r) return;
    window._editingRevId = editId;
    document.getElementById('revAuthor').value = r.author_name;
    document.getElementById('revRating').value = String(r.rating || 5);
    if (typeof setReviewStars === 'function') setReviewStars(Number(r.rating || 5));
    txt.value = r.comment;
    document.getElementById('revFormTitle').innerText = 'Edytuj swoją opinię';
    document.getElementById('btnSendReview').innerText = 'Zapisz zmiany';
    box.style.display = 'block';
    txt.focus();
    const len = txt.value.length;
    txt.setSelectionRange(len, len);
    box.scrollIntoView({ behavior: 'instant', block: 'center' });
    return;
  }
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const activeMine = (window._allReviews || []).filter(r => myIds.includes(r.id));
  if (activeMine.length >= 3) {
    return alert('Osiągnięto limit maksymalnie 3 opinii.\nMożesz edytować lub usunąć jedną ze swoich poprzednich opinii.');
  }
  window._editingRevId = null;
  document.getElementById('revAuthor').value = '';
  document.getElementById('revRating').value = '5';
  if (typeof setReviewStars === 'function') setReviewStars(5);
  txt.value = '';
  document.getElementById('revFormTitle').innerText = 'Dodaj swoją opinię';
  document.getElementById('btnSendReview').innerText = 'Opublikuj opinię';
  box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
};

window.replyToReview = async function(id) {
  const rev = (window._allReviews || []).find(x => x.id === id);
  if (!rev) return;
  const txt = prompt('Odpowiedź Jaga-Studio Splotów pod opinią od ' + rev.author_name + ' (zostaw puste, aby usunąć odpowiedź):', rev.admin_reply || '');
  if (txt === null) return;
  const val = txt.trim() || null;
  const { error } = await sb.from('reviews').update({ admin_reply: val }).eq('id', id);
  if (error) return alert('Błąd zapisu odpowiedzi: ' + error.message);
  rev.admin_reply = val;
  await loadReviews();
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) return alert('Nie udało się usunąć opinii: ' + error.message);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  myIds = myIds.filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  if (rev) await sendReviewEmailAlert(rev.author_name, rev.rating || 5, rev.comment, false, 'delete');
  await loadReviews();
  alert('Twoja opinia została usunięta.');
};

const _prevSubmitWait = window.submitReview;
window.submitReview = async function() {
  const wasEdit = !!window._editingRevId;
  const origAlert = window.alert;
  let pendingMsg = null;
  window.alert = function(m) { pendingMsg = m; };
  try {
    await _prevSubmitWait();
  } finally {
    window.alert = origAlert;
  }
  if (pendingMsg) {
    if (wasEdit && pendingMsg.includes('zaktualizowana')) {
      const name = document.getElementById('revAuthor')?.value.trim() || '';
      const rating = Number(document.getElementById('revRating')?.value || 5);
      const comment = document.getElementById('revText')?.value.trim() || '';
      await sendReviewEmailAlert(name, rating, comment, false, 'edit');
    }
    alert(pendingMsg);
  }
};

const _prevLoadWithReply = window.loadReviews;
window.loadReviews = async function() {
  await _prevLoadWithReply();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, idx) => {
    const r = list[idx];
    if (!r) return;
    if (r.admin_reply && !card.querySelector('.admin-reply-box')) {
      const p = card.querySelector('p');
      if (p) p.insertAdjacentHTML('afterend', '<div class="admin-reply-box" style="background:#F9F6F0;border-left:3px solid #C59B48;border-radius:6px;padding:10px 14px;margin:8px 0 10px 12px;font-size:0.9rem;color:#241C18;"><strong style="color:#9a7328;display:block;font-size:0.8rem;margin-bottom:3px;">💬 Odpowiedź Jaga-Studio Splotów:</strong><span style="white-space:pre-line;">' + r.admin_reply.replace(/</g, '&lt;') + '</span></div>');
    }
    if (isAdm && !card.querySelector('.btn-reply-rev')) {
      const bar = card.querySelector('div:last-child');
      if (bar) bar.insertAdjacentHTML('afterbegin', '<button type="button" class="btn-reply-rev" onclick="replyToReview(' + r.id + ')" style="background:#C59B48;color:#141110;border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-right:auto;">💬 ' + (r.admin_reply ? 'Edytuj odpowiedź' : 'Odpowiedz') + '</button>');
    }
  });
};

window.parseReviewThread = function(raw) {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr;
  } catch (e) {}
  return [{ role: 'admin', text: String(raw), date: '' }];
};

window.quickReplyReview = async function(id) {
  const rev = (window._allReviews || []).find(x => x.id === id);
  if (!rev) return;
  const msg = 'Dziękuję. Po szerszy komentarz zapraszam na prv. Z poważaniem Jaga-Sploty';
  const thread = parseReviewThread(rev.admin_reply);
  thread.push({ role: 'admin', text: msg, date: new Date().toLocaleDateString('pl-PL') });
  const serialized = JSON.stringify(thread);
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', id);
  if (error) return alert('Błąd zapisu: ' + error.message);
  rev.admin_reply = serialized;
  await loadReviews();
};

window.replyToReview = async function(id, isClient) {
  const rev = (window._allReviews || []).find(x => x.id === id);
  if (!rev) return;
  const label = isClient ? 'Twoja odpowiedź do Jaga-Studio Splotów:' : ('Odpowiedź Admina do ' + rev.author_name + ' (wpisz CZYŚĆ aby usunąć cały wątek):');
  const txt = prompt(label, '');
  if (txt === null || !txt.trim()) return;
  if (!isClient && txt.trim().toUpperCase() === 'CZYŚĆ') {
    await sb.from('reviews').update({ admin_reply: null }).eq('id', id);
    rev.admin_reply = null;
    await loadReviews();
    return;
  }
  if (typeof hasProfanity === 'function' && hasProfanity(txt)) {
    return alert('Wiadomość zawiera niedozwolone słowa.');
  }
  const thread = parseReviewThread(rev.admin_reply);
  thread.push({
    role: isClient ? 'client' : 'admin',
    author: isClient ? rev.author_name : 'Jaga-Studio Splotów',
    text: txt.trim(),
    date: new Date().toLocaleDateString('pl-PL')
  });
  const serialized = JSON.stringify(thread);
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', id);
  if (error) return alert('Błąd zapisu: ' + error.message);
  rev.admin_reply = serialized;
  await loadReviews();
  if (isClient) {
    await sendReviewEmailAlert(rev.author_name, rev.rating || 5, 'Odpowiedź klienta w wątku: ' + txt.trim(), false, 'reply');
  }
};

const _prevMailAlert = window.sendReviewEmailAlert;
window.sendReviewEmailAlert = async function(author, rating, comment, isTest, actionType) {
  if (actionType === 'reply') {
    const targetEmail = await getActiveNotifyEmail();
    await fetch('https://' + 'formsubmit.co' + '/ajax/' + encodeURIComponent(targetEmail), {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: 'ODPOWIEDZ klienta w watku opinii - Jaga-Studio Splotow',
        _captcha: 'false',
        _template: 'table',
        Zdarzenie: 'Klient odpowiedzial pod opinia',
        Autor: author,
        Tresc: comment,
        Czas: new Date().toLocaleTimeString('pl-PL')
      })
    }).catch(() => {});
    return;
  }
  return _prevMailAlert(author, rating, comment, isTest, actionType);
};

const _prevThreadLoad = window.loadReviews;
window.loadReviews = async function() {
  await _prevThreadLoad();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, idx) => {
    const r = list[idx];
    if (!r) return;
    card.querySelectorAll('.admin-reply-box, .btn-reply-rev, .btn-quick-rev, .btn-client-reply').forEach(el => el.remove());
    const thread = parseReviewThread(r.admin_reply);
    if (thread.length > 0) {
      const p = card.querySelector('p');
      const threadHtml = thread.map(m => {
        const isA = m.role === 'admin';
        const bg = isA ? '#F9F6F0' : '#EFE9DF';
        const border = isA ? '#C59B48' : '#78716C';
        const title = isA ? '💬 Jaga-Studio Splotów' : ('↩️ ' + (m.author || r.author_name).replace(/</g, '&lt;'));
        return '<div style="background:' + bg + ';border-left:3px solid ' + border + ';border-radius:6px;padding:8px 12px;margin-top:6px;font-size:0.88rem;color:#241C18;"><div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:2px;"><strong style="color:' + (isA ? '#9a7328' : '#44403C') + ';">' + title + '</strong><span style="color:#888;">' + (m.date || '') + '</span></div><div style="white-space:pre-line;">' + String(m.text || '').replace(/</g, '&lt;') + '</div></div>';
      }).join('');
      if (p) p.insertAdjacentHTML('afterend', '<div class="admin-reply-box" style="margin:6px 0 10px 12px;">' + threadHtml + '</div>');
    }
    const bar = card.querySelector('div:last-child');
    if (bar) {
      if (isAdm) {
        bar.insertAdjacentHTML('afterbegin', '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-right:auto;"><button type="button" class="btn-quick-rev" onclick="quickReplyReview(' + r.id + ')" style="background:#C59B48;color:#141110;border:none;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">⚡ Dziękuję / Prv</button><button type="button" class="btn-reply-rev" onclick="replyToReview(' + r.id + ', false)" style="background:#241F1C;color:#C59B48;border:1px solid #C59B48;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">💬 Odpisz</button></div>');
      } else if (myIds.includes(r.id) && thread.length > 0) {
        bar.insertAdjacentHTML('afterbegin', '<button type="button" class="btn-client-reply" onclick="replyToReview(' + r.id + ', true)" style="background:#EFE9DF;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-right:auto;">↩️ Odpowiedz</button>');
      }
    }
  });
};

window.sendReviewEmailAlert = async function(author, rating, comment, isTest, actionType) {
  const targetEmail = await getActiveNotifyEmail();
  const endpoint = 'https://formsubmit.co' + encodeURIComponent(targetEmail);
  const mapTitle = {
    new: 'Nowa opinia (' + rating + '/5) - Jaga-Studio Splotow',
    edit: 'EDYCJA opinii (' + rating + '/5) - Jaga-Studio Splotow',
    delete: 'USUNIECIE opinii przez klienta - Jaga-Studio Splotow',
    reply: 'ODPOWIEDZ w watku opinii - Jaga-Studio Splotow'
  };
  const subj = isTest ? 'Aktywacja powiadomien - Jaga-Studio Splotow' : (mapTitle[actionType] || mapTitle.new);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: subj,
        _captcha: 'false',
        _template: 'table',
        Zdarzenie: actionType || 'new',
        Autor: author,
        Ocena: rating + '/5',
        Tresc: comment,
        Godzina: new Date().toLocaleTimeString('pl-PL')
      })
    });
    if (isTest) {
      alert('Wysłano na: ' + targetEmail + '\nStatus: ' + res.status + '\nSprawdź Gmaila i kliknij Activate Form.');
    }
  } catch (e) {
    if (isTest) alert('Błąd wysyłki: ' + e.message);
  }
};

window.loadReviews = async function() {
  const mount = document.getElementById('opinieMount');
  if (!mount || typeof sb === 'undefined') return;
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  const { data: revs } = await sb.from('reviews').select('*').eq('is_spam', false).order('created_at', { ascending: false });
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const raw = revs || [];
  const list = [...raw.filter(r => myIds.includes(r.id)), ...raw.filter(r => !myIds.includes(r.id))];
  window._allReviews = list;
  window._lastReviewsHash = JSON.stringify(list.map(x => [x.id, x.author_name, x.rating, x.comment, x.admin_reply]));

  const topTabs = '<div style="display:flex;justify-content:center;gap:12px;margin-bottom:20px;"><button type="button" onclick="toggleReviewForm()" class="btn-card btn-card-gold" style="cursor:pointer;">➕ Dodaj opinię</button></div>';
  const curVal = Number(document.getElementById('revRating')?.value || 5);
  const starsPick = '<input type="hidden" id="revRating" value="' + curVal + '"><div id="revStarPicker" style="display:flex;align-items:center;justify-content:space-between;background:#141110;border:1px solid rgba(197,155,72,0.4);border-radius:8px;padding:8px 14px;margin-bottom:12px;"><span style="font-size:13px;color:#C8BFB6;">Ocena:</span><div style="display:flex;gap:6px;">' + [1,2,3,4,5].map(v => '<span data-v="' + v + '" onclick="setReviewStars(' + v + ')" style="font-size:26px;line-height:1;cursor:pointer;color:' + (v<=curVal?'#facc15':'#57504a') + ';user-select:none;">★</span>').join('') + '</div></div>';
  const formHtml = '<div id="revFormBox" style="display:none;background:#241F1C;border:1px solid #C59B48;border-radius:12px;padding:22px;margin-bottom:24px;color:#F9F6F0;"><h3 id="revFormTitle" style="font-family:var(--font-serif);color:#C59B48;margin-bottom:14px;">Dodaj swoją opinię</h3><input type="text" id="revAuthor" placeholder="Twoje imię" maxlength="50" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:10px;">' + starsPick + '<textarea id="revText" rows="3" placeholder="Napisz kilka słów o swojej fryzurze i wizycie..." maxlength="800" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:12px;font-family:inherit;"></textarea><div style="display:flex;gap:10px;"><button type="button" id="btnSendReview" onclick="submitReview()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Opublikuj opinię</button><button type="button" onclick="document.getElementById(\'revFormBox\').style.display=\'none\'" class="btn-card btn-card-outline" style="cursor:pointer;">Anuluj</button></div></div>';

  const cardsHtml = list.length ? list.map(r => {
    const isMine = myIds.includes(r.id);
    const stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
    const dt = new Date(r.created_at).toLocaleDateString('pl-PL');
    const mineBadge = isMine ? ' <span style="background:#C59B48;color:#141110;font-size:11px;padding:2px 7px;border-radius:4px;margin-left:6px;font-weight:700;">Twoja opinia</span>' : '';
    const thread = parseReviewThread(r.admin_reply);
    const threadHtml = thread.length ? '<div style="margin:8px 0 10px 12px;">' + thread.map(m => {
      const isA = m.role === 'admin';
      const title = isA ? '💬 Jaga-Studio Splotów' : ('↩️ ' + String(m.author || r.author_name).replace(/</g, '&lt;'));
      return '<div style="background:' + (isA ? '#F9F6F0' : '#EFE9DF') + ';border-left:3px solid ' + (isA ? '#C59B48' : '#78716C') + ';border-radius:6px;padding:8px 12px;margin-top:6px;font-size:0.88rem;color:#241C18;"><div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:2px;"><strong style="color:' + (isA ? '#9a7328' : '#44403C') + ';">' + title + '</strong><span style="color:#888;">' + (m.date || '') + '</span></div><div style="white-space:pre-line;">' + String(m.text || '').replace(/</g, '&lt;') + '</div></div>';
    }).join('') + '</div>' : '';

    let leftBtns = '';
    if (isAdm) {
      leftBtns = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-right:auto;"><button type="button" onclick="quickReplyReview(' + r.id + ')" style="background:#C59B48;color:#141110;border:none;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">⚡ Dziękuję / Prv</button><button type="button" onclick="replyToReview(' + r.id + ', false)" style="background:#241F1C;color:#C59B48;border:1px solid #C59B48;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">💬 Odpisz</button></div>';
    } else if (isMine && thread.length > 0) {
      leftBtns = '<button type="button" onclick="replyToReview(' + r.id + ', true)" style="background:#EFE9DF;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-right:auto;">↩️ Odpowiedz</button>';
    }
    const rightBtns = (isMine ? '<button type="button" onclick="toggleReviewForm(' + r.id + ')" style="background:#241F1C;color:#C59B48;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">✏️ Edytuj</button><button type="button" onclick="deleteOwnReview(' + r.id + ')" style="background:#7f1d1d;color:#fff;border:1px solid #ef4444;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-left:6px;">🗑️ Usuń</button>' : '')
      + (isAdm ? '<button type="button" onclick="deletePublicReview(' + r.id + ')" style="background:#444;color:#fff;border:1px solid #777;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;margin-left:6px;">🗑️ Usuń</button><button type="button" onclick="markReviewSpam(' + r.id + ',\'' + (r.author_ip || '').replace(/'/g, '') + '\')" style="background:#b91c1c;color:#fff;border:none;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;margin-left:6px;">🚫 Spam (' + (r.author_ip || '?') + ')</button>' : '');

    return '<div style="background:#fff;border:1px solid rgba(197,155,72,0.45);border-left:4px solid #C59B48;border-radius:10px;padding:16px 18px;margin-bottom:14px;box-shadow:0 4px 14px rgba(0,0,0,0.05);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="font-size:1.05rem;color:#241C18;">' + r.author_name.replace(/</g, '&lt;') + mineBadge + '</strong><span style="color:#d97706;font-size:1.1rem;letter-spacing:1px;">' + stars + '</span></div><div style="font-size:0.8rem;color:#777;margin-bottom:8px;">' + dt + '</div><p style="color:#333;margin:0 0 8px 0;white-space:pre-line;">' + r.comment.replace(/</g, '&lt;') + '</p>' + threadHtml + '<div style="display:flex;justify-content:flex-end;align-items:center;flex-wrap:wrap;gap:6px;margin-top:8px;">' + leftBtns + rightBtns + '</div></div>';
  }).join('') : '<p style="text-align:center;color:#5C524B;padding:20px;">Brak jeszcze opinii. Kliknij „Dodaj opinię”, aby dodać pierwszy wpis!</p>';

  mount.innerHTML = topTabs + formHtml + '<div style="max-height:60vh;overflow-y:auto;padding-right:6px;">' + cardsHtml + '</div>';
};

setInterval(async () => {
  const pg = document.getElementById('page-opinie');
  const box = document.getElementById('revFormBox');
  if (!pg || !pg.classList.contains('active') || (box && box.style.display === 'block')) return;
  if (typeof sb === 'undefined') return;
  const { data: revs } = await sb.from('reviews').select('id,author_name,rating,comment,admin_reply').eq('is_spam', false).order('created_at', { ascending: false });
  if (!revs) return;
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const sorted = [...revs.filter(r => myIds.includes(r.id)), ...revs.filter(r => !myIds.includes(r.id))];
  const h = JSON.stringify(sorted.map(x => [x.id, x.author_name, x.rating, x.comment, x.admin_reply]));
  if (window._lastReviewsHash && h !== window._lastReviewsHash) loadReviews();
}, 6000);

window.visibleCount = 999999;

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const albums = ['Wszystkie', favTab, ...new Set(allPhotos.map(p => p.album_name).filter(Boolean))];
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else if (currentAlbum !== 'Wszystkie') flt = allPhotos.filter(p => p.album_name === currentAlbum);
  lbList = flt.map(p => p.image_url);
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

if (typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();

window.currentAlbum = 'Ogólny';
window.visibleCount = 999999;

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) {
    currentAlbum = 'Ogólny';
  }
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = allPhotos;
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id));
  else flt = allPhotos.filter(p => p.album_name === currentAlbum);
  lbList = flt.map(p => p.image_url);
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">Nr ' + p.photo_number + ' • ' + p.album_name + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

document.addEventListener('click', (e) => {
  if (e.target.closest('#nav-album, [onclick*="showPage(\'album\')"]')) {
    currentAlbum = 'Ogólny';
    if (typeof renderAlbum === 'function') renderAlbum();
  }
});

if (typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid) return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) {
    currentAlbum = 'Ogólny';
  }
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = activeSearchQuery;
  let flt = [];
  if (q.length > 0) {
    flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  } else if (currentAlbum === favTab) {
    flt = allPhotos
      .filter(p => liked.includes(p.id))
      .sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  } else {
    flt = allPhotos
      .filter(p => p.album_name === currentAlbum)
      .sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  }
  lbList = flt.map(p => p.image_url);
  const totalInAlbum = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const counterLabel = (q.length > 0 || currentAlbum === favTab)
      ? ('Nr ' + p.photo_number + ' • ' + p.album_name)
      : ('Nr ' + (i + 1) + ' z ' + totalInAlbum + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + counterLabel + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

if (typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();

window.currentAlbum = 'Ogólny';

window.applyAlbumFix = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined') return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) {
    currentAlbum = 'Ogólny';
  }
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  let flt = [];
  if (q.length > 0) {
    flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  } else if (currentAlbum === favTab) {
    flt = allPhotos
      .filter(p => liked.includes(p.id))
      .sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  } else {
    flt = allPhotos
      .filter(p => p.album_name === currentAlbum)
      .sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  }
  window.lbList = flt.map(p => p.image_url);
  const total = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const label = (q.length > 0 || currentAlbum === favTab)
      ? ('Nr ' + p.photo_number + ' • ' + p.album_name)
      : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + label + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

window.renderAlbum = window.applyAlbumFix;
setInterval(() => {
  const tabs = document.getElementById('albumTabs');
  if (tabs && tabs.innerHTML.includes('Wszystkie')) window.applyAlbumFix();
}, 400);

window.applyAlbumFix = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined') return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) {
    currentAlbum = 'Ogólny';
  }
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  const byLikesThenNum = (a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0));
  let flt = [];
  if (q.length > 0) {
    flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  } else if (currentAlbum === favTab) {
    flt = allPhotos.filter(p => liked.includes(p.id)).sort(byLikesThenNum);
  } else {
    flt = allPhotos.filter(p => p.album_name === currentAlbum).sort(byLikesThenNum);
  }
  window.lbList = flt.map(p => p.image_url);
  const total = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const label = (q.length > 0 || currentAlbum === favTab)
      ? ('Nr ' + p.photo_number + ' • ' + p.album_name)
      : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + label + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

window.renderAlbum = window.applyAlbumFix;
if (typeof allPhotos !== 'undefined' && allPhotos.length) window.applyAlbumFix();

window.applyAlbumFix = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined') return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) {
    currentAlbum = 'Ogólny';
  }
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  let flt = [];
  if (q.length > 0) {
    flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  } else if (currentAlbum === favTab) {
    flt = allPhotos
      .filter(p => liked.includes(p.id))
      .sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  } else {
    flt = allPhotos
      .filter(p => p.album_name === currentAlbum)
      .sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  }
  window.lbList = flt.map(p => p.image_url);
  const total = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const label = (q.length > 0 || currentAlbum === favTab)
      ? ('Nr ' + p.photo_number + ' • ' + p.album_name)
      : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + label + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

window.renderAlbum = window.applyAlbumFix;
if (typeof allPhotos !== 'undefined' && allPhotos.length) window.applyAlbumFix();

window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const idx = (i + lbList.length) % lbList.length;
  const url = lbList[idx];
  const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  let box = document.getElementById('jagaZoomBox');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend',
      '<div id="jagaZoomBox" style="display:none;position:fixed;inset:0;background:#0a0908;z-index:99999;overflow:hidden;touch-action:none;user-select:none;">' +
        '<div id="jagaZoomBar" style="position:fixed;top:0;left:0;right:0;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to bottom,rgba(10,9,8,0.88),transparent);z-index:100002;pointer-events:none;">' +
          '<span id="jagaZoomInfo" style="color:#d4af37;font-weight:700;font-size:14px;text-shadow:0 1px 4px #000;"></span>' +
          '<button type="button" onclick="closeJagaFeed()" style="pointer-events:auto;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:7px 14px;font-weight:700;font-size:14px;cursor:pointer;">✕ Zamknij</button>' +
        '</div>' +
        '<div id="jagaZoomStage" style="width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
          '<img id="jagaZoomImg" draggable="false" style="max-width:100vw;max-height:100vh;width:auto;height:auto;object-fit:contain;transform-origin:center center;will-change:transform;">' +
        '</div>' +
        '<div id="jagaZoomDesc" style="position:fixed;bottom:0;left:0;right:0;padding:10px 14px 14px;background:linear-gradient(to top,rgba(10,9,8,0.9),transparent);color:#eee;font-size:13px;text-align:center;z-index:100002;pointer-events:none;"></div>' +
      '</div>'
    );
    box = document.getElementById('jagaZoomBox');
  }
  const img = document.getElementById('jagaZoomImg');
  document.getElementById('jagaZoomInfo').innerText = ph ? ('Nr ' + ph.photo_number + ' • ' + ph.album_name) : '';
  const descEl = document.getElementById('jagaZoomDesc');
  descEl.innerText = (ph && ph.description) ? ph.description : '';
  descEl.style.display = (ph && ph.description) ? 'block' : 'none';
  img.src = url;
  window._zState = { scale: 1, x: 0, y: 0, startDist: 0, startScale: 1, startX: 0, startY: 0, moved: false, pinchUsed: false, downTime: 0 };
  img.style.transform = 'translate(0px, 0px) scale(1)';
  box.style.display = 'block';
  document.body.style.overflow = 'hidden';
};

window.closeJagaFeed = function() {
  const b = document.getElementById('jagaZoomBox');
  if (b) b.style.display = 'none';
  document.body.style.overflow = '';
};

(function initPinchZoom() {
  const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const applyTransform = () => {
    const img = document.getElementById('jagaZoomImg');
    const s = window._zState;
    if (img && s) img.style.transform = 'translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.scale + ')';
  };

  document.addEventListener('touchstart', (e) => {
    const stage = e.target.closest('#jagaZoomStage');
    if (!stage || !window._zState) return;
    const s = window._zState;
    if (e.touches.length === 2) {
      s.pinchUsed = true;
      s.moved = true;
      s.startDist = getDist(e.touches);
      s.startScale = s.scale;
    } else if (e.touches.length === 1) {
      s.downTime = Date.now();
      s.moved = false;
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    const stage = e.target.closest('#jagaZoomStage');
    if (!stage || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    if (e.touches.length === 2) {
      s.moved = true;
      const dist = getDist(e.touches);
      s.scale = Math.min(6, Math.max(1, s.startScale * (dist / (s.startDist || 1))));
      if (s.scale === 1) { s.x = 0; s.y = 0; }
      applyTransform();
    } else if (e.touches.length === 1 && s.scale > 1) {
      const nx = e.touches[0].clientX - s.startX;
      const ny = e.touches[0].clientY - s.startY;
      if (Math.hypot(nx - s.x, ny - s.y) > 6) s.moved = true;
      s.x = nx;
      s.y = ny;
      applyTransform();
    }
  }, { passive: false });

  document.addEventListener('touchend', (e) => {
    const stage = e.target.closest('#jagaZoomStage');
    if (!stage || !window._zState) return;
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) {
      closeJagaFeed();
    }
    if (e.touches.length === 1) {
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'jagaZoomImg' && !('ontouchstart' in window)) {
      closeJagaFeed();
    }
  });
})();

window._setViewportZoomLock = function(lock) {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement('meta');
    vp.name = 'viewport';
    document.head.appendChild(vp);
  }
  if (lock) {
    if (!window._origVp) window._origVp = vp.content || 'width=device-width, initial-scale=1.0';
    vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
  } else if (window._origVp) {
    vp.content = window._origVp;
  }
};

window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const idx = (i + lbList.length) % lbList.length;
  const url = lbList[idx];
  const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  let box = document.getElementById('jagaZoomBox');
  if (box) box.remove();
  document.body.insertAdjacentHTML('beforeend',
    '<div id="jagaZoomBox" style="display:flex;position:fixed;inset:0;background:#0a0908;z-index:99999;overflow:hidden;touch-action:none;user-select:none;align-items:center;justify-content:center;">' +
      '<div style="position:fixed;top:0;left:0;right:0;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to bottom,rgba(10,9,8,0.88),transparent);z-index:100002;pointer-events:none;">' +
        '<span id="jagaZoomInfo" style="color:#d4af37;font-weight:700;font-size:14px;text-shadow:0 1px 4px #000;"></span>' +
        '<button type="button" onclick="closeJagaFeed()" style="pointer-events:auto;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:7px 14px;font-weight:700;font-size:14px;cursor:pointer;">✕ Zamknij</button>' +
      '</div>' +
      '<div id="jagaZoomStage" style="width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;cursor:zoom-out;">' +
        '<img id="jagaZoomImg" draggable="false" style="max-width:96vw;max-height:94vh;width:auto;height:auto;object-fit:contain;transform-origin:center center;will-change:transform;touch-action:none;">' +
      '</div>' +
      '<div id="jagaZoomDesc" style="position:fixed;bottom:0;left:0;right:0;padding:10px 14px 14px;background:linear-gradient(to top,rgba(10,9,8,0.9),transparent);color:#eee;font-size:13px;text-align:center;z-index:100002;pointer-events:none;"></div>' +
    '</div>'
  );
  const img = document.getElementById('jagaZoomImg');
  document.getElementById('jagaZoomInfo').innerText = ph ? ('Nr ' + ph.photo_number + ' • ' + ph.album_name) : '';
  const descEl = document.getElementById('jagaZoomDesc');
  descEl.innerText = (ph && ph.description) ? ph.description : '';
  descEl.style.display = (ph && ph.description) ? 'block' : 'none';
  img.src = url;
  window._zState = { scale: 1, x: 0, y: 0, startDist: 0, startScale: 1, startX: 0, startY: 0, moved: false, downTime: 0, dragging: false };
  img.style.transform = 'translate(0px, 0px) scale(1)';
  window._setViewportZoomLock(true);
  document.body.style.overflow = 'hidden';
};

window.closeJagaFeed = function() {
  const b = document.getElementById('jagaZoomBox');
  if (b) b.remove();
  window._setViewportZoomLock(false);
  document.body.style.overflow = '';
};

(function initUniversalZoom() {
  if (window._universalZoomReady) return;
  window._universalZoomReady = true;
  const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const apply = () => {
    const img = document.getElementById('jagaZoomImg');
    const s = window._zState;
    if (img && s) img.style.transform = 'translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.scale + ')';
  };

  document.addEventListener('touchstart', (e) => {
    if (!e.target.closest('#jagaZoomBox') || !window._zState) return;
    if (e.target.closest('button')) return;
    const s = window._zState;
    if (e.touches.length === 2) {
      e.preventDefault();
      s.moved = true;
      s.startDist = getDist(e.touches);
      s.startScale = s.scale;
    } else if (e.touches.length === 1) {
      s.downTime = Date.now();
      s.moved = false;
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (!e.target.closest('#jagaZoomBox') || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    if (e.touches.length === 2) {
      s.moved = true;
      const dist = getDist(e.touches);
      s.scale = Math.min(6, Math.max(1, s.startScale * (dist / (s.startDist || 1))));
      if (s.scale <= 1.02) { s.scale = 1; s.x = 0; s.y = 0; }
      apply();
    } else if (e.touches.length === 1 && s.scale > 1) {
      const nx = e.touches[0].clientX - s.startX;
      const ny = e.touches[0].clientY - s.startY;
      if (Math.hypot(nx - s.x, ny - s.y) > 5) s.moved = true;
      s.x = nx;
      s.y = ny;
      apply();
    }
  }, { passive: false });

  document.addEventListener('touchend', (e) => {
    if (!e.target.closest('#jagaZoomBox') || !window._zState) return;
    if (e.target.closest('button')) return;
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) {
      e.preventDefault();
      closeJagaFeed();
    } else if (e.touches.length === 1) {
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { passive: false });

  document.addEventListener('wheel', (e) => {
    if (!e.target.closest('#jagaZoomBox') || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    s.scale = Math.min(6, Math.max(1, s.scale + (e.deltaY < 0 ? 0.35 : -0.35)));
    if (s.scale === 1) { s.x = 0; s.y = 0; }
    apply();
  }, { passive: false });

  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    const s = window._zState;
    s.dragging = true;
    s.moved = false;
    s.startX = e.clientX - s.x;
    s.startY = e.clientY - s.y;
  });

  document.addEventListener('mousemove', (e) => {
    const s = window._zState;
    if (!s || !s.dragging || s.scale <= 1) return;
    const nx = e.clientX - s.startX;
    const ny = e.clientY - s.startY;
    if (Math.hypot(nx - s.x, ny - s.y) > 4) s.moved = true;
    s.x = nx;
    s.y = ny;
    apply();
  });

  document.addEventListener('mouseup', (e) => {
    const s = window._zState;
    if (!s || !s.dragging) return;
    s.dragging = false;
    if (!s.moved && e.target.closest('#jagaZoomStage')) {
      closeJagaFeed();
    }
  });
})();

window._setViewportZoomLock = function(lock) {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement('meta');
    vp.name = 'viewport';
    document.head.appendChild(vp);
  }
  if (lock) {
    if (!window._origVp) window._origVp = vp.content || 'width=device-width, initial-scale=1.0';
    vp.content = 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no';
    document.documentElement.style.touchAction = 'none';
    document.body.style.touchAction = 'none';
  } else {
    if (window._origVp) vp.content = window._origVp;
    document.documentElement.style.touchAction = '';
    document.body.style.touchAction = '';
  }
};

window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const idx = (i + lbList.length) % lbList.length;
  const url = lbList[idx];
  const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  let box = document.getElementById('jagaZoomBox');
  if (box) box.remove();
  const titleTxt = ph ? ('Nr ' + (idx + 1) + ' z ' + lbList.length + ' (ID ' + ph.photo_number + ') • ' + ph.album_name) : '';
  const descTxt = (ph && ph.description && ph.description.trim()) ? ph.description.replace(/</g, '&lt;') : '<span style="color:#8a827a;font-style:italic;">Brak opisu</span>';
  document.body.insertAdjacentHTML('beforeend',
    '<div id="jagaZoomBox" style="display:flex;flex-direction:column;position:fixed;inset:0;background:#0a0908;z-index:99999;overflow:hidden;touch-action:none;user-select:none;">' +
      '<div id="jagaZoomStage" style="flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;touch-action:none;cursor:zoom-out;background:#0a0908;">' +
        '<img id="jagaZoomImg" draggable="false" style="max-width:96%;max-height:96%;width:auto;height:auto;object-fit:contain;transform-origin:center center;will-change:transform;touch-action:none;">' +
      '</div>' +
      '<div id="jagaZoomLegend" style="flex-shrink:0;background:#1e1916;border-top:1px solid #d4af37;padding:12px 16px;color:#eee;z-index:100002;">' +
        '<div style="max-width:860px;margin:0 auto;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">' +
            '<strong style="color:#d4af37;font-size:14px;">' + titleTxt + '</strong>' +
            '<button type="button" onclick="closeJagaFeed()" style="background:#d4af37;color:#141110;border:none;border-radius:8px;padding:6px 14px;font-weight:700;font-size:13px;cursor:pointer;flex-shrink:0;">✕ Zamknij</button>' +
          '</div>' +
          '<div style="font-size:14px;line-height:1.4;max-height:18vh;overflow-y:auto;color:#f5f0ea;">' + descTxt + '</div>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
  const img = document.getElementById('jagaZoomImg');
  img.src = url;
  window._zState = { scale: 1, x: 0, y: 0, startDist: 0, startScale: 1, startX: 0, startY: 0, moved: false, downTime: 0, dragging: false };
  img.style.transform = 'translate(0px, 0px) scale(1)';
  window._setViewportZoomLock(true);
  document.body.style.overflow = 'hidden';
};

window.closeJagaFeed = function() {
  const b = document.getElementById('jagaZoomBox');
  if (b) b.remove();
  window._setViewportZoomLock(false);
  document.body.style.overflow = '';
};

(function initUniversalZoomV2() {
  if (window._universalZoomV2) return;
  window._universalZoomV2 = true;
  const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const apply = () => {
    const img = document.getElementById('jagaZoomImg');
    const s = window._zState;
    if (img && s) img.style.transform = 'translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.scale + ')';
  };

  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
    document.addEventListener(ev, (e) => {
      if (document.getElementById('jagaZoomBox')) e.preventDefault();
    }, { passive: false });
  });

  document.addEventListener('touchstart', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    const s = window._zState;
    if (e.touches.length >= 2) {
      e.preventDefault();
      s.moved = true;
      s.startDist = getDist(e.touches);
      s.startScale = s.scale;
    } else if (e.touches.length === 1) {
      s.downTime = Date.now();
      s.moved = false;
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault();
    const s = window._zState;
    if (e.touches.length >= 2) {
      s.moved = true;
      const dist = getDist(e.touches);
      s.scale = Math.min(6, Math.max(1, s.startScale * (dist / (s.startDist || 1))));
      if (s.scale <= 1.03) { s.scale = 1; s.x = 0; s.y = 0; }
      apply();
    } else if (e.touches.length === 1 && s.scale > 1) {
      const nx = e.touches[0].clientX - s.startX;
      const ny = e.touches[0].clientY - s.startY;
      if (Math.hypot(nx - s.x, ny - s.y) > 5) s.moved = true;
      s.x = nx;
      s.y = ny;
      apply();
    }
  }, { passive: false });

  document.addEventListener('touchend', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) {
      e.preventDefault();
      closeJagaFeed();
    } else if (e.touches.length === 1) {
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { passive: false });

  document.addEventListener('wheel', (e) => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    s.scale = Math.min(6, Math.max(1, s.scale + (e.deltaY < 0 ? 0.35 : -0.35)));
    if (s.scale === 1) { s.x = 0; s.y = 0; }
    apply();
  }, { passive: false });

  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    const s = window._zState;
    s.dragging = true;
    s.moved = false;
    s.startX = e.clientX - s.x;
    s.startY = e.clientY - s.y;
  });

  document.addEventListener('mousemove', (e) => {
    const s = window._zState;
    if (!s || !s.dragging || s.scale <= 1) return;
    const nx = e.clientX - s.startX;
    const ny = e.clientY - s.startY;
    if (Math.hypot(nx - s.x, ny - s.y) > 4) s.moved = true;
    s.x = nx;
    s.y = ny;
    apply();
  });

  document.addEventListener('mouseup', (e) => {
    const s = window._zState;
    if (!s || !s.dragging) return;
    s.dragging = false;
    if (!s.moved && e.target.closest('#jagaZoomStage')) {
      closeJagaFeed();
    }
  });
})();
