window.currentAlbum = 'Ogólny';

window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined') return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) currentAlbum = 'Ogólny';
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  let flt = [];
  if (q.length > 0) flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  else if (currentAlbum === favTab) flt = allPhotos.filter(p => liked.includes(p.id)).sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  else flt = allPhotos.filter(p => p.album_name === currentAlbum).sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  window.lbList = flt.map(p => p.image_url);
  const total = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = flt.length ? flt.map((p, i) => {
    const isL = liked.includes(p.id);
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const label = (q.length > 0 || currentAlbum === favTab) ? ('Nr ' + p.photo_number + ' • ' + p.album_name) : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + label + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjec w wybranym albumie.') + '</p>';
};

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


setInterval(() => {
  if (document.getElementById('homeBtnOpinie')) return;
  const albBtn = Array.from(document.querySelectorAll('#page-home a, #page-home button')).find(el => /Zobacz Album/i.test(el.textContent));
  if (albBtn) albBtn.insertAdjacentHTML('afterend', '<a id="homeBtnOpinie" class="btn-card btn-card-outline" onclick="showPage(\'opinie\')" style="cursor:pointer;">Opinie Klientek <span>→</span></a>');
}, 300);

window.parseReviewThread = function(raw) {
  if (!raw) return [];
  try { const arr = JSON.parse(raw); if (Array.isArray(arr)) return arr; } catch (e) {}
  return [{ role: 'admin', text: String(raw), date: '' }];
};

window.setReviewStars = function(val) {
  const inp = document.getElementById('revRating');
  if (inp) inp.value = String(val);
  document.querySelectorAll('#revStarPicker span').forEach(s => {
    s.style.color = (Number(s.getAttribute('data-v')) <= val) ? '#facc15' : '#57504a';
  });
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
    setReviewStars(Number(r.rating || 5));
    txt.value = r.comment;
    document.getElementById('revFormTitle').innerText = 'Edytuj swoją opinię';
    document.getElementById('btnSendReview').innerText = 'Zapisz zmiany';
    box.style.display = 'block';
    txt.focus();
    return;
  }
  window._editingRevId = null;
  document.getElementById('revAuthor').value = '';
  document.getElementById('revRating').value = '5';
  setReviewStars(5);
  txt.value = '';
  const fInp = document.getElementById('revPhotoFile');
  if (fInp) fInp.value = '';
  document.getElementById('revFormTitle').innerText = 'Dodaj swoją opinię';
  document.getElementById('btnSendReview').innerText = 'Opublikuj opinię';
  box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
};

window.loadReviews = async function() {
  const mount = document.getElementById('opinieMount');
  if (!mount || typeof sb === 'undefined') return;
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  const { data: revs } = await sb.from('reviews').select('*').eq('is_spam', false).order('created_at', { ascending: false });
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const likedRevs = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]');
  const raw = revs || [];
  const list = [...raw.filter(r => myIds.includes(r.id)), ...raw.filter(r => !myIds.includes(r.id))];
  window._allReviews = list;

  const topTabs = '<div style="display:flex;justify-content:center;gap:12px;margin-bottom:20px;"><button type="button" onclick="toggleReviewForm()" class="btn-card btn-card-gold" style="cursor:pointer;">➕ Dodaj opinię</button></div>';
  const starsPick = '<input type="hidden" id="revRating" value="5"><div id="revStarPicker" style="display:flex;align-items:center;justify-content:space-between;background:#141110;border:1px solid rgba(197,155,72,0.4);border-radius:8px;padding:8px 14px;margin-bottom:10px;"><span style="font-size:13px;color:#C8BFB6;">Ocena:</span><div style="display:flex;gap:6px;">' + [1,2,3,4,5].map(v => '<span data-v="' + v + '" onclick="setReviewStars(' + v + ')" style="font-size:26px;line-height:1;cursor:pointer;color:#facc15;user-select:none;">★</span>').join('') + '</div></div>';
  const photoPick = '<div style="margin-bottom:12px;background:#141110;border:1px dashed rgba(197,155,72,0.45);border-radius:8px;padding:10px 12px;"><label style="display:block;font-size:13px;color:#C59B48;margin-bottom:6px;cursor:pointer;">📷 Dodaj zdjęcie swojej fryzury (opcjonalnie):</label><input type="file" id="revPhotoFile" accept="image/*" style="color:#ccc;font-size:13px;width:100%;"></div>';
  const formHtml = '<div id="revFormBox" style="display:none;background:#241F1C;border:1px solid #C59B48;border-radius:12px;padding:22px;margin-bottom:24px;color:#F9F6F0;"><h3 id="revFormTitle" style="font-family:var(--font-serif);color:#C59B48;margin-bottom:14px;">Dodaj swoją opinię</h3><input type="text" id="revAuthor" placeholder="Twoje imię" maxlength="50" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:10px;">' + starsPick + '<textarea id="revText" rows="3" placeholder="Napisz kilka słów o swojej fryzurze i wizycie..." maxlength="800" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:10px;font-family:inherit;"></textarea>' + photoPick + '<div style="display:flex;gap:10px;"><button type="button" id="btnSendReview" onclick="submitReview()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Opublikuj opinię</button><button type="button" onclick="document.getElementById(\'revFormBox\').style.display=\'none\'" class="btn-card btn-card-outline" style="cursor:pointer;">Anuluj</button></div></div>';

  const cardsHtml = list.length ? list.map(r => {
    const isMine = myIds.includes(r.id);
    const isLiked = likedRevs.includes(r.id);
    const stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
    const dt = new Date(r.created_at).toLocaleDateString('pl-PL');
    const mineBadge = isMine ? ' <span style="background:#C59B48;color:#141110;font-size:11px;padding:2px 7px;border-radius:4px;margin-left:6px;font-weight:700;">Twoja opinia</span>' : '';
    const photoHtml = r.photo_url ? '<div style="margin:8px 0 10px;"><img src="' + r.photo_url + '" onclick="window.open(\'' + r.photo_url + '\',\'_blank\')" style="max-width:220px;max-height:220px;border-radius:8px;border:1px solid rgba(197,155,72,0.5);object-fit:cover;cursor:zoom-in;display:block;"></div>' : '';
    const thread = parseReviewThread(r.admin_reply);
    const threadHtml = thread.length ? '<div style="margin:8px 0 10px 12px;">' + thread.map(m => '<div style="background:' + (m.role==='admin'?'#F9F6F0':'#EFE9DF') + ';border-left:3px solid ' + (m.role==='admin'?'#C59B48':'#78716C') + ';border-radius:6px;padding:8px 12px;margin-top:6px;font-size:0.88rem;color:#241C18;"><strong>' + (m.role==='admin'?'💬 Jaga-Studio Splotów':'↩️ ' + String(m.author||r.author_name).replace(/</g,'&lt;')) + '</strong> <span style="color:#888;font-size:0.78rem;">' + (m.date||'') + '</span><div style="white-space:pre-line;margin-top:2px;">' + String(m.text||'').replace(/</g,'&lt;') + '</div></div>').join('') + '</div>' : '';

    const likeBtn = '<button type="button" onclick="likeReview(' + r.id + ')" style="background:' + (isLiked?'#C59B48':'#F9F6F0') + ';color:' + (isLiked?'#141110':'#5C524B') + ';border:1px solid #C59B48;border-radius:20px;padding:4px 12px;font-size:12px;font-weight:700;cursor:pointer;">👍 ' + (r.likes || 0) + '</button>';
    const replyBtn = (isAdm || isMine) ? '<button type="button" onclick="replyToReview(' + r.id + ', ' + (!isAdm) + ')" style="background:#EFE9DF;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">💬 Odpowiedz</button>' : '';
    const rightBtns = (isMine ? '<button type="button" onclick="toggleReviewForm(' + r.id + ')" style="background:#241F1C;color:#C59B48;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">✏️ Edytuj</button><button type="button" onclick="deleteOwnReview(' + r.id + ')" style="background:#7f1d1d;color:#fff;border:1px solid #ef4444;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">🗑️ Usuń</button>' : '') + (isAdm ? '<button type="button" onclick="deletePublicReview(' + r.id + ')" style="background:#444;color:#fff;border:1px solid #777;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">🗑️ Usuń</button>' : '');

    return '<div style="background:#fff;border:1px solid rgba(197,155,72,0.45);border-left:4px solid #C59B48;border-radius:10px;padding:16px 18px;margin-bottom:14px;box-shadow:0 4px 14px rgba(0,0,0,0.05);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="font-size:1.05rem;color:#241C18;">' + r.author_name.replace(/</g, '&lt;') + mineBadge + '</strong><span style="color:#d97706;font-size:1.1rem;letter-spacing:1px;">' + stars + '</span></div><div style="font-size:0.8rem;color:#777;margin-bottom:8px;">' + dt + '</div><p style="color:#333;margin:0 0 8px 0;white-space:pre-line;">' + r.comment.replace(/</g, '&lt;') + '</p>' + photoHtml + threadHtml + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid #EFE9DF;"><div style="display:flex;gap:8px;align-items:center;">' + likeBtn + replyBtn + '</div><div style="display:flex;gap:6px;align-items:center;">' + rightBtns + '</div></div></div>';
  }).join('') : '<p style="text-align:center;color:#5C524B;padding:20px;">Brak jeszcze opinii. Kliknij „Dodaj opinię”, aby dodać pierwszy wpis!</p>';
  mount.innerHTML = topTabs + formHtml + '<div style="max-height:65vh;overflow-y:auto;padding-right:6px;">' + cardsHtml + '</div>';
};

window.likeReview = async function(id) {
  let liked = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]');
  const r = (window._allReviews || []).find(x => x.id === id);
  if (!r) return;
  if (liked.includes(id)) {
    liked = liked.filter(x => x !== id);
    localStorage.setItem('jaga_liked_reviews', JSON.stringify(liked));
    r.likes = Math.max(0, Number(r.likes || 0) - 1);
    loadReviews();
    await sb.rpc('unlike_review', { r_id: id });
  } else {
    liked.push(id);
    localStorage.setItem('jaga_liked_reviews', JSON.stringify(liked));
    r.likes = Number(r.likes || 0) + 1;
    loadReviews();
    await sb.rpc('like_review', { r_id: id });
  }
};

window.replyToReview = async function(id, isClient) {
  const rev = (window._allReviews || []).find(x => x.id === id);
  if (!rev) return;
  const label = isClient ? 'Twoja odpowiedź do Jaga-Studio Splotów:' : ('Odpowiedź Admina pod opinią od ' + rev.author_name + ' (wpisz CZYŚĆ aby usunąć wątek):');
  const txt = prompt(label, '');
  if (txt === null || !txt.trim()) return;
  if (!isClient && txt.trim().toUpperCase() === 'CZYŚĆ') {
    await sb.from('reviews').update({ admin_reply: null }).eq('id', id);
    rev.admin_reply = null;
    return loadReviews();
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
  if (error) return alert('Błąd zapisu odpowiedzi: ' + error.message);
  rev.admin_reply = serialized;
  loadReviews();
};

window.submitReview = async function() {
  const name = document.getElementById('revAuthor')?.value.trim();
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim();
  const file = document.getElementById('revPhotoFile')?.files?.[0];
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');
  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie...'; }

  let uploadedUrl = null;
  if (file) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
    if (upErr) {
      if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
      return alert('Nie udało się wysłać zdjęcia: ' + upErr.message);
    }
    const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
    uploadedUrl = pub?.publicUrl || null;
  }

  const editId = window._editingRevId;
  if (editId) {
    const upd = { author_name: name, rating, comment };
    if (uploadedUrl) upd.photo_url = uploadedUrl;
    const { error } = await sb.from('reviews').update(upd).eq('id', editId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);
    window._editingRevId = null;
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }

  const { data: ins, error } = await sb.from('reviews').insert({
    author_name: name, rating, comment, photo_url: uploadedUrl, likes: 0, is_spam: false
  }).select('id').single();
  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);
  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
  }
  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  await sb.from('reviews').delete().eq('id', id);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  await loadReviews();
};

window.deletePublicReview = async function(id) {
  if (!confirm('Czy na pewno usunąć tę opinię?')) return;
  await sb.from('reviews').delete().eq('id', id);
  await loadReviews();
};

setInterval(() => {
  const m = document.getElementById('opinieMount');
  if (m && !m.innerHTML.trim() && typeof loadReviews === 'function') loadReviews();
}, 300);

window.addEventListener('load', () => {
  const btnUp = document.getElementById('btnUpload');
  if (btnUp && !document.getElementById('btnUploadFolder')) {
    btnUp.insertAdjacentHTML('afterend', '<input type="file" id="folderPhotoInput" webkitdirectory directory multiple style="display:none;" onchange="uploadFolderPhotos(this)"><button type="button" id="btnUploadFolder" onclick="document.getElementById(\'folderPhotoInput\').click()" class="btn-card btn-card-outline" style="width:100%;margin-top:10px;justify-content:center;cursor:pointer;">📁 Wybierz cały folder ze zdjęciami</button>');
  }
  if (typeof loadReviews === 'function') loadReviews();
});


window.openLightbox = function(i) {
  if (!window.lbList || !window.lbList.length) return;
  const idx = (i + window.lbList.length) % window.lbList.length;
  const url = window.lbList[idx];
  const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  
  const old = document.getElementById('jagaZoomOverlay');
  if (old) old.remove();

  const titleTxt = ph ? ('Nr ' + (idx + 1) + ' z ' + window.lbList.length + ' (ID ' + ph.photo_number + ') • ' + ph.album_name) : '';
  const descTxt = (ph && ph.description && ph.description.trim())
    ? ph.description.replace(/</g, '&lt;')
    : '<span style="color:#8a827a;font-style:italic;">Brak opisu</span>';

  const ov = document.createElement('div');
  ov.id = 'jagaZoomOverlay';
  ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:rgba(10,9,8,0.97);z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;animation:jagaFadeZoom 0.22s ease-out;';

  ov.innerHTML =
    '<div id="jagaZoomViewport" style="flex:1;width:100%;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:zoom-in;">' +
      '<img id="jagaZoomTarget" src="' + url + '" draggable="false" style="max-width:94%;max-height:94%;object-fit:contain;transform-origin:center center;touch-action:none;pointer-events:none;border-radius:6px;box-shadow:0 12px 40px rgba(0,0,0,0.8);">' +
    '</div>' +
    '<div id="jagaZoomFooter" style="flex-shrink:0;background:#1e1916;border-top:2px solid #d4af37;padding:12px 16px;color:#eee;z-index:10;touch-action:auto;">' +
      '<div style="max-width:860px;margin:0 auto;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">' +
          '<strong style="color:#d4af37;font-size:14px;">' + titleTxt + '</strong>' +
          '<button type="button" id="jagaCloseZoomBtn" style="background:#d4af37;color:#141110;border:none;border-radius:8px;padding:7px 14px;font-weight:700;font-size:13px;cursor:pointer;">✕ Zamknij</button>' +
        '</div>' +
        '<div style="font-size:14px;line-height:1.4;max-height:15vh;overflow-y:auto;color:#f5f0ea;">' + descTxt + '</div>' +
      '</div>' +
    '</div>';

  document.body.appendChild(ov);
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';

  const vp = document.getElementById('jagaZoomViewport');
  const img = document.getElementById('jagaZoomTarget');
  document.getElementById('jagaCloseZoomBtn').onclick = window.closeJagaFeed;

  let scale = 1, posX = 0, posY = 0;
  let startDist = 0, startScale = 1, startX = 0, startY = 0;
  let isDragging = false, hasMoved = false, tapStart = 0;

  const updateTransform = (smooth) => {
    img.style.transition = smooth ? 'transform 0.15s ease-out' : 'none';
    img.style.transform = `translate3d(${posX}px, ${posY}px, 0) scale(${scale})`;
    vp.style.cursor = scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in';
  };

  vp.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      hasMoved = true;
      startDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      startScale = scale;
    } else if (e.touches.length === 1) {
      tapStart = Date.now();
      hasMoved = false;
      startX = e.touches[0].clientX - posX;
      startY = e.touches[0].clientY - posY;
    }
  }, { passive: false });

  vp.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      hasMoved = true;
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      scale = Math.min(5, Math.max(1, startScale * (dist / (startDist || 1))));
      if (scale <= 1.03) { scale = 1; posX = 0; posY = 0; }
      updateTransform(false);
    } else if (e.touches.length === 1 && scale > 1) {
      const nx = e.touches[0].clientX - startX;
      const ny = e.touches[0].clientY - startY;
      if (Math.hypot(nx - posX, ny - posY) > 6) hasMoved = true;
      posX = nx; posY = ny;
      updateTransform(false);
    }
  }, { passive: false });

  vp.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (e.touches.length === 0) {
      if (!hasMoved && (Date.now() - tapStart) < 300) window.closeJagaFeed();
    } else if (e.touches.length === 1) {
      startX = e.touches[0].clientX - posX;
      startY = e.touches[0].clientY - posY;
    }
  }, { passive: false });

  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    scale = Math.min(5, Math.max(1, scale + delta));
    if (scale <= 1.03) { scale = 1; posX = 0; posY = 0; }
    updateTransform(true);
  }, { passive: false });

  vp.addEventListener('mousedown', (e) => {
    isDragging = true;
    hasMoved = false;
    startX = e.clientX - posX;
    startY = e.clientY - posY;
    if (scale > 1) vp.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging || scale <= 1) return;
    const nx = e.clientX - startX;
    const ny = e.clientY - startY;
    if (Math.hypot(nx - posX, ny - posY) > 5) hasMoved = true;
    posX = nx; posY = ny;
    updateTransform(false);
  });

  window.addEventListener('mouseup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (scale > 1) vp.style.cursor = 'grab';
    if (!hasMoved && e.target.closest('#jagaZoomViewport')) window.closeJagaFeed();
  });
};

window.closeJagaFeed = function() {
  const ov = document.getElementById('jagaZoomOverlay');
  if (ov) ov.remove();
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
};
window.editAdminReply = async function(revId, msgIdx) {
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const thread = parseReviewThread(rev.admin_reply);
  const item = thread[msgIdx];
  if (!item) return;
  const nextTxt = prompt('Edytuj odpowiedź administratora:', item.text || '');
  if (nextTxt === null || !nextTxt.trim()) return;
  item.text = nextTxt.trim();
  const serialized = JSON.stringify(thread);
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId);
  if (error) return alert('Błąd zapisu: ' + error.message);
  rev.admin_reply = serialized;
  loadReviews();
};

window.deleteAdminReply = async function(revId, msgIdx) {
  if (!confirm('Czy na pewno chcesz usunąć tę odpowiedź?')) return;
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const thread = parseReviewThread(rev.admin_reply);
  thread.splice(msgIdx, 1);
  const serialized = thread.length ? JSON.stringify(thread) : null;
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId);
  if (error) return alert('Błąd usuwania: ' + error.message);
  rev.admin_reply = serialized;
  loadReviews();
};

// Nadpisanie renderowania watku z przyciskami edycji/usuwania dla Admina
const _origLoadReviews = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviews();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (!isAdm) return;

  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, cIdx) => {
    const r = list[cIdx];
    if (!r) return;
    const thread = parseReviewThread(r.admin_reply);
    if (!thread.length) return;
    const msgBoxes = card.querySelectorAll('div[style*="border-left:3px solid"]');
    msgBoxes.forEach((box, mIdx) => {
      if (box.querySelector('.adm-msg-tools')) return;
      const tools = '<span class="adm-msg-tools" style="float:right;display:inline-flex;gap:6px;">' +
        '<button type="button" onclick="editAdminReply(' + r.id + ',' + mIdx + ')" style="background:transparent;border:none;color:#9a7328;cursor:pointer;font-size:12px;font-weight:700;" title="Edytuj">✏️</button>' +
        '<button type="button" onclick="deleteAdminReply(' + r.id + ',' + mIdx + ')" style="background:transparent;border:none;color:#b91c1c;cursor:pointer;font-size:12px;font-weight:700;" title="Usuń">🗑️</button>' +
      '</span>';
      const header = box.querySelector('strong');
      if (header) header.insertAdjacentHTML('afterend', tools);
    });
  });
};


if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);
window.addEventListener('load', () => {
  window.scrollTo(0, 0);
  if (typeof renderAlbum === 'function' && typeof allPhotos !== 'undefined' && allPhotos.length) {
    renderAlbum();
  }
});
if (typeof window.showPage === 'function' && !window._jagaTopScrollHook) {
  window._jagaTopScrollHook = true;
  const _origShow = window.showPage;
  window.showPage = function(id) {
    _origShow(id);
    window.scrollTo(0, 0);
  };
}


window.DEFAULT_PROMO_BADGE = '58-260 BIELAWA, DOLNOŚLĄSKIE • WYSYŁKA CAŁA POLSKA';

window.applyPromoBadge = function(txt) {
  const el = document.querySelector('#page-home .badge, .business-card .badge');
  if (!el) return;
  const val = (txt && txt.trim()) ? txt.trim() : window.DEFAULT_PROMO_BADGE;
  el.innerText = val;
};

window.savePromoBadge = async function() {
  const inp = document.getElementById('admPromoBadgeInput');
  if (!inp || typeof sb === 'undefined') return;
  const val = inp.value.trim();
  const { error } = await sb.from('site_settings').update({ promo_badge: val || null }).eq('id', 1);
  if (error) return alert('Błąd zapisu napisu: ' + error.message);
  window.applyPromoBadge(val);
  alert(val ? 'Zapisano nowy napis w złotej ramce!' : 'Przywrócono domyślny napis w złotej ramce!');
};

window.clearPromoBadge = async function() {
  const inp = document.getElementById('admPromoBadgeInput');
  if (inp) inp.value = '';
  await window.savePromoBadge();
};

window.initPromoBadgeManager = async function() {
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admPromoBadgeInput')) {
    lockTab.insertAdjacentHTML('beforeend',
      '<hr style="border-color:rgba(212,175,55,0.3);margin:25px 0;">' +
      '<h3>✨ Złota ramka na wizytówce (Promocje / Święta / Bonusy)</h3>' +
      '<p style="font-size:13px;color:#bbb;margin-bottom:10px;">Wpisz własny tekst (np. ofertę świąteczną). Gdy zostawisz pole puste, wyświetli się domyślny napis z lokalizacją.</p>' +
      '<div class="form-group"><label>Tekst w złotej ramce:</label><input type="text" id="admPromoBadgeInput" placeholder="58-260 BIELAWA, DOLNOŚLĄSKIE • WYSYŁKA CAŁA POLSKA"></div>' +
      '<div style="display:flex;gap:10px;">' +
        '<button type="button" onclick="savePromoBadge()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Zapisz napis</button>' +
        '<button type="button" onclick="clearPromoBadge()" class="btn-card btn-card-outline" style="cursor:pointer;">Przywróć domyślny</button>' +
      '</div>'
    );
  }
  if (typeof sb !== 'undefined') {
    const { data: st } = await sb.from('site_settings').select('promo_badge').eq('id', 1).maybeSingle();
    const saved = st ? (st.promo_badge || '') : '';
    const inp = document.getElementById('admPromoBadgeInput');
    if (inp) inp.value = saved;
    window.applyPromoBadge(saved);
  }
};

window.addEventListener('load', () => { setTimeout(window.initPromoBadgeManager, 200); });
setInterval(() => {
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admPromoBadgeInput')) window.initPromoBadgeManager();
}, 600);

window.syncAdminTabHighlight = function(activeTab) {
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    const isAct = oc.includes("'" + activeTab + "'") || oc.includes('"' + activeTab + '"');
    btn.classList.toggle('btn-card-gold', isAct);
    btn.classList.toggle('btn-card-outline', !isAct);
    btn.style.setProperty('background-color', isAct ? '#C59B48' : 'rgba(255, 255, 255, 0.03)', 'important');
    btn.style.setProperty('color', isAct ? '#1A1614' : '#F9F6F0', 'important');
    btn.style.setProperty('border-color', '#C59B48', 'important');
  });
};

window.switchAdmTab = function(n) {
  ['photos', 'blacklist', 'lock'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  window.syncAdminTabHighlight(n);
};

setInterval(() => {
  const lockEl = document.getElementById('admTab-lock');
  const blEl = document.getElementById('admTab-blacklist');
  
}, 300);

window.DEFAULT_PROMO_BADGE = '58-260 BIELAWA, DOLNOŚLĄSKIE • WYSYŁKA CAŁA POLSKA';

window.applyPromoBadge = function(txt) {
  const el = document.querySelector('#page-home .badge, .business-card .badge');
  if (!el) return;
  const custom = (txt && txt.trim()) ? txt.trim() : '';
  if (custom.length > 0) {
    el.classList.add('promo-pulse');
    el.innerHTML = '<span class="badge-scroll-inner">' + custom.replace(/</g, '&lt;') + '</span>';
  } else {
    el.classList.remove('promo-pulse');
    el.textContent = window.DEFAULT_PROMO_BADGE;
  }
};

window.savePromoBadge = async function() {
  const inp = document.getElementById('admPromoBadgeInput');
  if (!inp || typeof sb === 'undefined') return;
  const val = inp.value.trim();
  const { error } = await sb.from('site_settings').update({ promo_badge: val || null }).eq('id', 1);
  if (error) return alert('Błąd zapisu napisu: ' + error.message);
  window.applyPromoBadge(val);
  alert(val ? 'Zapisano nowy napis w złotej ramce!' : 'Przywrócono domyślny napis!');
};

window.clearPromoBadge = async function() {
  const inp = document.getElementById('admPromoBadgeInput');
  if (inp) inp.value = '';
  await window.savePromoBadge();
};

window.initPromoBadgeManager = async function() {
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admPromoBadgeInput')) {
    lockTab.insertAdjacentHTML('beforeend',
      '<hr style="border-color:rgba(212,175,55,0.3);margin:25px 0;">' +
      '<h3>✨ Złota ramka na wizytówce (Promocje / Święta / Bonusy)</h3>' +
      '<p style="font-size:13px;color:#bbb;margin-bottom:10px;">Wpisz własny tekst (będzie wyraźnie pulsował i płynnie się przewijał). Puste pole przywraca domyślny adres.</p>' +
      '<div class="form-group"><label>Tekst w złotej ramce:</label><input type="text" id="admPromoBadgeInput" placeholder="58-260 BIELAWA, DOLNOŚLĄSKIE • WYSYŁKA CAŁA POLSKA"></div>' +
      '<div style="display:flex;gap:10px;">' +
        '<button type="button" onclick="savePromoBadge()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Zapisz napis</button>' +
        '<button type="button" onclick="clearPromoBadge()" class="btn-card btn-card-outline" style="cursor:pointer;">Przywróć domyślny</button>' +
      '</div>'
    );
  }
  if (typeof sb !== 'undefined') {
    const { data: st } = await sb.from('site_settings').select('promo_badge').eq('id', 1).maybeSingle();
    const saved = st ? (st.promo_badge || '') : '';
    const inp = document.getElementById('admPromoBadgeInput');
    if (inp && !inp.value) inp.value = saved;
    window.applyPromoBadge(saved);
  }
};

window.syncAdminTabHighlight = function(activeTab) {
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    if (/Zablokuj stron/i.test(btn.textContent)) btn.textContent = 'Ustawienia';
    const isAct = oc.includes("'" + activeTab + "'") || oc.includes('"' + activeTab + '"');
    btn.classList.toggle('btn-card-gold', isAct);
    btn.classList.toggle('btn-card-outline', !isAct);
    btn.style.setProperty('background-color', isAct ? '#C59B48' : 'rgba(255, 255, 255, 0.03)', 'important');
    btn.style.setProperty('color', isAct ? '#1A1614' : '#F9F6F0', 'important');
    btn.style.setProperty('border-color', '#C59B48', 'important');
  });
};

window.switchAdmTab = function(n) {
  ['photos', 'blacklist', 'lock'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  window.syncAdminTabHighlight(n);
};

window.addEventListener('load', () => { setTimeout(window.initPromoBadgeManager, 200); });
setInterval(() => {
  const lockEl = document.getElementById('admTab-lock');
  const blEl = document.getElementById('admTab-blacklist');
  if (lockEl && !document.getElementById('admPromoBadgeInput')) window.initPromoBadgeManager();
  
}, 300);

window.DEFAULT_LOCK_MSG = 'Przerwa techniczna. Zapraszamy wkrótce lub do kontaktu telefonicznego: +48 664 771 539.';
window.ACTIVE_SITE_MSG = 'Strona Czynna Dla Klijentów';

window.syncLockInputDisplay = async function() {
  const inp = document.getElementById('lockMsgInput');
  if (!inp || typeof sb === 'undefined') return;
  const { data: st } = await sb.from('site_settings').select('is_locked, lock_message').eq('id', 1).maybeSingle();
  if (!st) return;
  window._savedLockMsg = (st.lock_message && st.lock_message !== window.ACTIVE_SITE_MSG) ? st.lock_message : window.DEFAULT_LOCK_MSG;
  inp.value = st.is_locked ? window._savedLockMsg : window.ACTIVE_SITE_MSG;
};

window.setSiteLock = async function(l) {
  const inp = document.getElementById('lockMsgInput');
  let raw = inp ? inp.value.trim() : '';
  let msgToSave = window._savedLockMsg || window.DEFAULT_LOCK_MSG;
  if (l) {
    if (raw && raw !== window.ACTIVE_SITE_MSG) msgToSave = raw;
    window._savedLockMsg = msgToSave;
    const { error } = await sb.from('site_settings').update({ is_locked: true, lock_message: msgToSave }).eq('id', 1);
    if (error) return alert('Błąd blokady: ' + error.message);
    if (inp) inp.value = msgToSave;
    alert('Zablokowano stronę dla odwiedzających.');
  } else {
    const { error } = await sb.from('site_settings').update({ is_locked: false }).eq('id', 1);
    if (error) return alert('Błąd odblokowania: ' + error.message);
    if (inp) inp.value = window.ACTIVE_SITE_MSG;
    alert('Odblokowano stronę – widoczna dla klientów.');
  }
};

window.addEventListener('load', () => { setTimeout(window.syncLockInputDisplay, 350); });

window.trackSiteStats = function() {
  if (typeof sb === 'undefined') return;
  if (!sessionStorage.getItem('jaga_view_counted')) {
    sessionStorage.setItem('jaga_view_counted', '1');
    sb.rpc('inc_page_view');
  }
  if (!window._jagaContactListener) {
    window._jagaContactListener = true;
    document.addEventListener('click', (e) => {
      const hit = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"], [onclick*="showPage(\'kontakt\')"], [onclick*="showPage(\'zamowienia\')"]');
      if (hit && !sessionStorage.getItem('jaga_contact_counted')) {
        sessionStorage.setItem('jaga_contact_counted', '1');
        sb.rpc('inc_contact_click');
      }
    });
  }
};

window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0);
  const revCount = (revs || []).length;
  const photoLikes = (typeof allPhotos !== 'undefined') ? allPhotos.reduce((s, p) => s + Number(p.likes || 0), 0) : 0;
  const revLikes = (revs || []).reduce((s, r) => s + Number(r.likes || 0), 0);
  const totalLikes = photoLikes + revLikes;

  const card = (icon, title, val, sub) =>
    '<div style="background:#1e1916;border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">' + icon + '</div>' +
      '<div style="font-size:13px;color:#C8BFB6;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:30px;font-weight:700;color:#facc15;">' + val + '</div>' +
      '<div style="font-size:11px;color:#8a827a;margin-top:4px;">' + sub + '</div>' +
    '</div>';

  box.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:16px;">' +
      card('👁️', 'Odwiedziny strony', views, 'Unikalne sesje odwiedzających') +
      card('💬', 'Dodane opinie', revCount, 'Opublikowane komentarze klientek') +
      card('👍', 'Łączna liczba lajków', totalLikes, 'Zdjęcia: ' + photoLikes + ' • Opinie: ' + revLikes) +
      card('📞', 'Kontakt z Adminem', contacts, 'Kliknięcia telefon / SMS / e-mail / formularz') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>';
};

window.injectReviewsSchemaForGoogle = function(revs) {
  if (!revs || !revs.length) return;
  let el = document.getElementById('jagaReviewsSchema');
  if (!el) {
    el = document.createElement('script');
    el.id = 'jagaReviewsSchema';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  const avg = (revs.reduce((s, r) => s + Number(r.rating || 5), 0) / revs.length).toFixed(1);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HairSalon',
    'name': 'Jaga-Studio Splotów',
    'url': 'https://jaga-sploty.pl',
    'aggregateRating': {
      '@type': 'AggregateRating',
      'ratingValue': avg,
      'reviewCount': String(revs.length),
      'bestRating': '5',
      'worstRating': '1'
    },
    'review': revs.slice(0, 15).map(r => ({
      '@type': 'Review',
      'author': { '@type': 'Person', 'name': r.author_name },
      'datePublished': (r.created_at || '').slice(0, 10),
      'reviewBody': r.comment,
      'reviewRating': { '@type': 'Rating', 'ratingValue': String(r.rating || 5), 'bestRating': '5' }
    }))
  };
  el.textContent = JSON.stringify(schema);
};

window.shareReviewExternal = async function(revId) {
  const r = (window._allReviews || []).find(x => x.id === revId);
  if (!r) return;
  const stars = '⭐'.repeat(r.rating || 5);
  const shareText = `Opinia o Jaga-Studio Splotów (${stars}):\n"${r.comment}" — ${r.author_name}\nZobacz więcej prac i opinii: https://jaga-sploty.pl`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Opinia – Jaga-Studio Splotów', text: shareText, url: 'https://jaga-sploty.pl' });
      return;
    } catch (e) {}
  }
  try {
    await navigator.clipboard.writeText(shareText);
    alert('Skopiowano treść opinii z linkiem! Możesz ją teraz wkleić na Facebooka, Instagrama, WhatsApp lub w Google.');
  } catch (e) {
    prompt('Skopiuj swoją opinię, aby udostępnić ją w internecie:', shareText);
  }
};

window.ensureAdminStatsTab = function() {
  const tabsBar = document.querySelector('.admin-tabs');
  if (tabsBar && !document.getElementById('admBtn-stats')) {
    tabsBar.insertAdjacentHTML('beforeend',
      '<button type="button" id="admBtn-stats" class="btn-card btn-card-outline" onclick="switchAdmTab(\'stats\')" style="cursor:pointer;">📊 Statystyki</button>'
    );
  }
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admTab-stats')) {
    lockTab.insertAdjacentHTML('afterend',
      '<div id="admTab-stats" style="display:none;margin-top:18px;">' +
        '<h3 style="color:#d4af37;margin-bottom:14px;">📊 Statystyki strony Jaga-Studio Splotów</h3>' +
        '<div id="admStatsBox"></div>' +
      '</div>'
    );
  }
};

window.syncAdminTabHighlight = function(activeTab) {
  window.ensureAdminStatsTab();
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    if (/Zablokuj stron/i.test(btn.textContent)) btn.textContent = 'Ustawienia';
    const isAct = oc.includes("'" + activeTab + "'") || oc.includes('"' + activeTab + '"');
    btn.classList.toggle('btn-card-gold', isAct);
    btn.classList.toggle('btn-card-outline', !isAct);
    btn.style.setProperty('background-color', isAct ? '#C59B48' : 'rgba(255, 255, 255, 0.03)', 'important');
    btn.style.setProperty('color', isAct ? '#1A1614' : '#F9F6F0', 'important');
    btn.style.setProperty('border-color', '#C59B48', 'important');
  });
};

window.switchAdmTab = function(n) {
  window.ensureAdminStatsTab();
  ['photos', 'blacklist', 'lock', 'stats'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  window.syncAdminTabHighlight(n);
  if (n === 'stats') window.loadAdminStats();
};

const _prevLoadReviews2 = window.loadReviews;
window.loadReviews = async function() {
  await _prevLoadReviews2();
  const list = window._allReviews || [];
  window.injectReviewsSchemaForGoogle(list);
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, cIdx) => {
    const r = list[cIdx];
    if (!r || card.querySelector('.rev-share-btn')) return;
    const leftBar = card.querySelector('div[style*="border-top:1px solid"] > div:first-child');
    if (leftBar) {
      leftBar.insertAdjacentHTML('beforeend',
        '<button type="button" class="rev-share-btn" onclick="shareReviewExternal(' + r.id + ')" style="background:#F9F6F0;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;">📤 Udostępnij</button>'
      );
    }
  });
};


window.addEventListener('load', () => { window.ensureAdminStatsTab(); });
setInterval(() => {
  window.ensureAdminStatsTab();
  
}, 400);

window.trackSiteStats = function() {
  if (typeof sb === 'undefined') return;
  if (!sessionStorage.getItem('jaga_view_counted')) {
    sessionStorage.setItem('jaga_view_counted', '1');
    sb.rpc('inc_page_view');
  }
  if (!window._jagaRealContactListener) {
    window._jagaRealContactListener = true;
    document.addEventListener('click', (e) => {
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_contact_counted')) {
        sessionStorage.setItem('jaga_contact_counted', '1');
        sb.rpc('inc_contact_click');
      }
    });
    document.addEventListener('submit', (e) => {
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_contact_counted')) {
        sessionStorage.setItem('jaga_contact_counted', '1');
        sb.rpc('inc_contact_click');
      }
    });
  }
};

window.resetContactCounter = async function() {
  if (!confirm('Czy na pewno chcesz wyzerować licznik kontaktu z Adminem?')) return;
  const { error } = await sb.from('site_settings').update({ contact_clicks: 0 }).eq('id', 1);
  if (error) return alert('Błąd zerowania: ' + error.message);
  window.loadAdminStats();
};

const _origLoadAdminStats = window.loadAdminStats;
window.loadAdminStats = async function() {
  await _origLoadAdminStats();
  const box = document.getElementById('admStatsBox');
  if (box && !document.getElementById('btnResetContact')) {
    box.insertAdjacentHTML('beforeend',
      '<button type="button" id="btnResetContact" onclick="resetContactCounter()" style="margin-top:10px;width:100%;padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj licznik kontaktu</button>'
    );
  }
};


window.trackSiteStats = async function() {
  if (typeof sb === 'undefined') return;
  if (!sessionStorage.getItem('jaga_view_counted')) {
    const { error } = await sb.rpc('inc_page_view');
    if (!error) sessionStorage.setItem('jaga_view_counted', '1');
  }
  if (!window._jagaRealContactListener) {
    window._jagaRealContactListener = true;
    document.addEventListener('click', async (e) => {
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_contact_counted')) {
        sessionStorage.setItem('jaga_contact_counted', '1');
        const { error } = await sb.rpc('inc_contact_click');
        if (error) sessionStorage.removeItem('jaga_contact_counted');
      }
    });
    document.addEventListener('submit', async (e) => {
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_contact_counted')) {
        sessionStorage.setItem('jaga_contact_counted', '1');
        const { error } = await sb.rpc('inc_contact_click');
        if (error) sessionStorage.removeItem('jaga_contact_counted');
      }
    });
  }
};



window.trackSiteStats = async function() {
  if (typeof sb === 'undefined') return;
  if (!sessionStorage.getItem('jaga_v2_view')) {
    const { data, error } = await sb.rpc('inc_page_view');
    if (!error && data !== null) {
      sessionStorage.setItem('jaga_v2_view', '1');
    }
  }
  if (!window._jagaRealContactListenerV2) {
    window._jagaRealContactListenerV2 = true;
    document.addEventListener('click', (e) => {
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_v2_contact')) {
        sessionStorage.setItem('jaga_v2_contact', '1');
        sb.rpc('inc_contact_click');
      }
    }, true);
    document.addEventListener('submit', (e) => {
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_v2_contact')) {
        sessionStorage.setItem('jaga_v2_contact', '1');
        sb.rpc('inc_contact_click');
      }
    }, true);
  }
};
window.trackSiteStats();

window.callJagaRpc = async function(fnName) {
  try {
    if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') {
      const res = await sb.rpc(fnName);
      if (!res.error) return res.data;
    }
    if (typeof supabaseClient !== 'undefined' && supabaseClient && typeof supabaseClient.rpc === 'function') {
      const res = await supabaseClient.rpc(fnName);
      if (!res.error) return res.data;
    }
    const url = (typeof SUPABASE_URL !== 'undefined') ? SUPABASE_URL : 'https://supabase.co';
    const key = (typeof SUPABASE_KEY !== 'undefined') ? SUPABASE_KEY : ((typeof SUPABASE_ANON_KEY !== 'undefined') ? SUPABASE_ANON_KEY : '');
    if (!key) return null;
    const r = await fetch(url + '/rest/v1/rpc/' + fnName, {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: '{}'
    });
    if (r.ok) return await r.json();
  } catch (e) {}
  return null;
};

window.trackSiteStats = async function() {
  if (!sessionStorage.getItem('jaga_v3_view')) {
    const val = await window.callJagaRpc('inc_page_view');
    if (val !== null) {
      sessionStorage.setItem('jaga_v3_view', '1');
    }
  }
  if (!window._jagaRealContactListenerV3) {
    window._jagaRealContactListenerV3 = true;
    document.addEventListener('click', (e) => {
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_v3_contact')) {
        sessionStorage.setItem('jaga_v3_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
    document.addEventListener('submit', (e) => {
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_v3_contact')) {
        sessionStorage.setItem('jaga_v3_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
  }
};

setTimeout(window.trackSiteStats, 600);

window.isJagaAdminLogged = async function() {
  if (localStorage.getItem('jaga_owner_device') === '1') return true;
  try {
    if (typeof sb !== 'undefined' && sb && sb.auth) {
      const { data } = await sb.auth.getSession();
      if (data && data.session) {
        localStorage.setItem('jaga_owner_device', '1');
        return true;
      }
    }
  } catch (e) {}
  if (Object.keys(localStorage).some(k => k.includes('auth-token'))) {
    localStorage.setItem('jaga_owner_device', '1');
    return true;
  }
  return false;
};

window.toggleOwnerDeviceExclude = function() {
  const cur = localStorage.getItem('jaga_owner_device') === '1';
  if (cur) {
    localStorage.removeItem('jaga_owner_device');
    alert('Wyłączono blokadę — to urządzenie będzie teraz zliczane w statystykach.');
  } else {
    localStorage.setItem('jaga_owner_device', '1');
    alert('Zapisano — to urządzenie jest wykluczone ze statystyk na stałe.');
  }
  window.loadAdminStats();
};

const _prevLoadStatsV3 = window.loadAdminStats;
window.loadAdminStats = async function() {
  localStorage.setItem('jaga_owner_device', '1');
  await _prevLoadStatsV3();
  const box = document.getElementById('admStatsBox');
  if (box && !document.getElementById('btnOwnerDevice')) {
    const isExcl = localStorage.getItem('jaga_owner_device') === '1';
    box.insertAdjacentHTML('beforeend',
      '<button type="button" id="btnOwnerDevice" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:10px;border-radius:8px;background:rgba(197,155,72,0.12);border:1px solid #C59B48;color:#facc15;font-size:13px;font-weight:700;cursor:pointer;">📱 To urządzenie: ' + (isExcl ? 'WYKLUCZONE ze statystyk (OK)' : 'ZLICZANE w statystykach') + '</button>'
    );
  }
};

// === PRZYWRÓCENIE SYSTEMU BANOWANIA KLIENTÓW ===
window.getJagaClientId = function() {
  let cid = localStorage.getItem('jaga_client_id');
  if (!cid) {
    cid = 'KL-' + Math.random().toString(36).slice(2, 7).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('jaga_client_id', cid);
  }
  return cid;
};

window.checkClientBanStatus = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  if (sess && sess.session) return false;
  const cid = window.getJagaClientId();
  const { data } = await sb.from('blacklist').select('id, reason').eq('ip_or_id', cid).maybeSingle();
  if (data) {
    window._isClientBanned = true;
    const ov = document.getElementById('siteLockOverlay');
    const txt = document.getElementById('siteLockText');
    if (ov && txt) {
      txt.innerText = 'Twój dostęp do strony został zablokowany przez Administratora.';
      ov.classList.add('active');
    }
    return true;
  }
  window._isClientBanned = false;
  return false;
};

window.loadBlacklist = async function() {
  const box = document.getElementById('blacklistContainer');
  if (!box || typeof sb === 'undefined') return;
  const { data, error } = await sb.from('blacklist').select('*').order('id', { ascending: false });
  if (error) {
    box.innerHTML = '<p style="color:#f87171;">Błąd wczytywania czarnej listy: ' + error.message + '</p>';
    return;
  }
  if (!data || !data.length) {
    box.innerHTML = '<p style="color:#8a827a;padding:10px 0;">Czarna lista jest obecnie pusta.</p>';
    return;
  }
  box.innerHTML = data.map(b =>
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:#141110;border:1px solid rgba(212,175,55,0.3);border-radius:8px;margin-bottom:8px;">' +
      '<div>' +
        '<strong style="color:#facc15;font-size:14px;">' + String(b.ip_or_id || '').replace(/</g, '&lt;') + '</strong>' +
        '<div style="font-size:12px;color:#bbb;margin-top:2px;">Powód / Klient: ' + String(b.reason || 'Zablokowany przez Admina').replace(/</g, '&lt;') + '</div>' +
      '</div>' +
      '<button type="button" onclick="removeBan(' + b.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer;">Odblokuj</button>' +
    '</div>'
  ).join('');
};

window.addManualBan = async function() {
  const inp = document.getElementById('banInput');
  const val = inp ? inp.value.trim() : '';
  if (!val) return alert('Wpisz identyfikator klienta, nazwę lub IP do zablokowania!');
  const reason = prompt('Podaj krótki powód blokady (opcjonalnie):', 'Ręczna blokada Admina');
  if (reason === null) return;
  const { error } = await sb.from('blacklist').insert({ ip_or_id: val, reason: reason.trim() || 'Ręczna blokada Admina' });
  if (error) return alert('Błąd dodawania bana: ' + error.message);
  if (inp) inp.value = '';
  await window.loadBlacklist();
  alert('Dodano wpis na Czarną Listę.');
};

window.removeBan = async function(id) {
  if (!confirm('Czy na pewno chcesz odblokować tego klienta?')) return;
  const { error } = await sb.from('blacklist').delete().eq('id', id);
  if (error) return alert('Błąd odblokowania: ' + error.message);
  await window.loadBlacklist();
};

window.banReviewAuthor = async function(revId) {
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const targetId = rev.client_id || ('AUTOR:' + rev.author_name);
  const reason = prompt('Zbanować klienta "' + rev.author_name + '" (' + targetId + ')?\nWpisz powód blokady:', 'Spam / naruszenie zasad (' + rev.author_name + ')');
  if (reason === null) return;

  const { error } = await sb.from('blacklist').insert({
    ip_or_id: targetId,
    reason: reason.trim() || ('Zbanowany autor: ' + rev.author_name)
  });
  if (error) return alert('Błąd zapisu na Czarnej Liście: ' + error.message);

  if (confirm('Klient został dodany na Czarną Listę!\nCzy od razu ukryć/usunąć tę opinię ze strony?')) {
    await sb.from('reviews').update({ is_spam: true }).eq('id', revId);
  }
  await window.loadBlacklist();
  if (typeof window.loadReviews === 'function') await window.loadReviews();
  alert('Klient został zbanowany.');
};

const _origSubmitReviewBanHook = window.submitReview;
window.submitReview = async function() {
  if (await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie zostało zablokowane przez Administratora.');
  }
  const myCid = window.getJagaClientId();
  await _origSubmitReviewBanHook();
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  if (myIds.length && typeof sb !== 'undefined') {
    await sb.from('reviews').update({ client_id: myCid }).eq('id', myIds[0]).is('client_id', null);
  }
};

const _origLoadReviewsBanHook = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviewsBanHook();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (!isAdm) return;

  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, cIdx) => {
    const r = list[cIdx];
    if (!r || card.querySelector('.rev-ban-btn')) return;
    const rightBar = card.querySelector('div[style*="border-top:1px solid"] > div:last-child');
    if (rightBar) {
      rightBar.insertAdjacentHTML('afterbegin',
        '<button type="button" class="rev-ban-btn" onclick="banReviewAuthor(' + r.id + ')" style="background:#991b1b;color:#fecaca;border:1px solid #ef4444;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">🚫 Zbanuj</button>'
      );
    }
  });
};

window.addEventListener('load', () => {
  window.getJagaClientId();
  setTimeout(window.checkClientBanStatus, 400);
});

// === TWARDY BAN (IP + ID + AUTOR) ORAZ KWARANTANNA I UPUBLICZNIANIE OPINII ===
window.getJagaClientIp = async function() {
  if (window._cachedJagaIp) return window._cachedJagaIp;
  try {
    const r = await fetch('https://ipify.org');
    if (r.ok) {
      const d = await r.json();
      if (d && d.ip) {
        window._cachedJagaIp = d.ip;
        return d.ip;
      }
    }
  } catch (e) {}
  return '';
};

window.checkClientBanStatus = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  if (sess && sess.session) return false;

  const cid = window.getJagaClientId();
  const cip = await window.getJagaClientIp();
  const checks = [cid];
  if (cip) checks.push(cip);

  const { data } = await sb.from('blacklist').select('id, reason').in('ip_or_id', checks).limit(1);
  if (data && data.length > 0) {
    window._isClientBanned = true;
    const ov = document.getElementById('siteLockOverlay');
    const txt = document.getElementById('siteLockText');
    if (ov && txt) {
      txt.innerText = 'Twój dostęp do strony został zablokowany przez Administratora.';
      ov.classList.add('active');
    }
    return true;
  }
  window._isClientBanned = false;
  return false;
};

window.publishReviewBack = async function(revId) {
  if (typeof sb === 'undefined') return;
  const { error } = await sb.from('reviews').update({ is_spam: false }).eq('id', revId);
  if (error) return alert('Błąd przywracania opinii: ' + error.message);
  await window.loadBlacklist();
  if (typeof window.loadReviews === 'function') await window.loadReviews();
  alert('Opinia została ponownie opublikowana i jest już widoczna dla klientek!');
};

window.unspamReview = window.publishReviewBack;
window.publishReview = window.publishReviewBack;
window.restoreReview = window.publishReviewBack;

window.deleteSpamReviewPermanently = async function(revId) {
  if (!confirm('Czy na pewno trwale usunąć tę ukrytą opinię z bazy?')) return;
  const { error } = await sb.from('reviews').delete().eq('id', revId);
  if (error) return alert('Błąd usuwania: ' + error.message);
  await window.loadBlacklist();
};

window.loadBlacklist = async function() {
  const box = document.getElementById('blacklistContainer');
  if (!box || typeof sb === 'undefined') return;

  const { data: bans, error } = await sb.from('blacklist').select('*').order('id', { ascending: false });
  const { data: hiddenRevs } = await sb.from('reviews').select('*').eq('is_spam', true).order('created_at', { ascending: false });

  if (error) {
    box.innerHTML = '<p style="color:#f87171;">Błąd wczytywania czarnej listy: ' + error.message + '</p>';
    return;
  }

  let html = '<h4 style="color:#d4af37;margin:14px 0 8px;">🚫 Zablokowane adresy IP i urządzenia</h4>';
  if (!bans || !bans.length) {
    html += '<p style="color:#8a827a;padding:6px 0 14px;">Brak aktywnych banów.</p>';
  } else {
    html += bans.map(b =>
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:#141110;border:1px solid rgba(212,175,55,0.3);border-radius:8px;margin-bottom:8px;">' +
        '<div>' +
          '<strong style="color:#facc15;font-size:14px;">' + String(b.ip_or_id || '').replace(/</g, '&lt;') + '</strong>' +
          '<div style="font-size:12px;color:#bbb;margin-top:2px;">Powód / Klient: ' + String(b.reason || 'Zablokowany przez Admina').replace(/</g, '&lt;') + '</div>' +
        '</div>' +
        '<button type="button" onclick="removeBan(' + b.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer;">Odblokuj</button>' +
      '</div>'
    ).join('');
  }

  html += '<hr style="border-color:rgba(212,175,55,0.25);margin:18px 0;">';
  html += '<h4 style="color:#d4af37;margin:0 0 8px;">🙈 Ukryte opinie (Kwarantanna — możesz je przywrócić)</h4>';
  if (!hiddenRevs || !hiddenRevs.length) {
    html += '<p style="color:#8a827a;padding:6px 0;">Brak ukrytych opinii w kwarantannie.</p>';
  } else {
    html += hiddenRevs.map(r =>
      '<div style="background:#141110;border:1px solid rgba(212,175,55,0.3);border-radius:8px;padding:12px;margin-bottom:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
          '<strong style="color:#F9F6F0;">' + String(r.author_name || '').replace(/</g, '&lt;') + '</strong>' +
          '<span style="color:#facc15;font-size:13px;">' + '★'.repeat(r.rating || 5) + '</span>' +
        '</div>' +
        '<div style="font-size:13px;color:#ccc;margin-bottom:10px;white-space:pre-line;">' + String(r.comment || '').replace(/</g, '&lt;') + '</div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
          '<button type="button" onclick="publishReviewBack(' + r.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer;">✅ Upublicznij</button>' +
          '<button type="button" onclick="deleteSpamReviewPermanently(' + r.id + ')" style="background:#7f1d1d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer;">🗑️ Usuń trwale</button>' +
        '</div>' +
      '</div>'
    ).join('');
  }

  box.innerHTML = html;
};

window.addManualBan = async function() {
  const inp = document.getElementById('banInput');
  const reasonInp = document.getElementById('banReasonInput') || Array.from(document.querySelectorAll('#admTab-blacklist input')).find(el => el.id !== 'banInput');
  const val = inp ? inp.value.trim() : '';
  if (!val) return alert('Wpisz adres IP, ID klienta lub nazwę do zablokowania!');
  const reasonVal = (reasonInp && reasonInp.value.trim()) ? reasonInp.value.trim() : 'Ręczna blokada Admina';

  const { error } = await sb.from('blacklist').insert({ ip_or_id: val, reason: reasonVal });
  if (error) return alert('Błąd dodawania bana: ' + error.message);
  if (inp) inp.value = '';
  if (reasonInp) reasonInp.value = '';
  await window.loadBlacklist();
  alert('Dodano wpis na Czarną Listę.');
};

window.banReviewAuthor = async function(revId) {
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;

  const targets = [];
  if (rev.client_ip) targets.push(rev.client_ip);
  if (rev.client_id) targets.push(rev.client_id);
  if (!targets.length) targets.push('AUTOR:' + rev.author_name);

  const reason = prompt(
    'Zbanować klienta "' + rev.author_name + '" (' + targets.join(', ') + ')?\nWpisz powód blokady:',
    'Spam / naruszenie zasad (' + rev.author_name + ')'
  );
  if (reason === null) return;
  const finalReason = reason.trim() || ('Zbanowany: ' + rev.author_name);

  for (const t of targets) {
    await sb.from('blacklist').insert({ ip_or_id: t, reason: finalReason });
  }

  if (confirm('Klient został zbanowany!\nCzy przenieść tę opinię do Kwarantanny (ukryć na stronie z możliwością późniejszego przywrócenia)?')) {
    await sb.from('reviews').update({ is_spam: true }).eq('id', revId);
  }
  await window.loadBlacklist();
  if (typeof window.loadReviews === 'function') await window.loadReviews();
  alert('Zablokowano dostęp klienta.');
};

const _origSubmitReviewHardBan = window.submitReview;
window.submitReview = async function() {
  if (await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie lub adres IP zostały zablokowane przez Administratora.');
  }
  const nameVal = (document.getElementById('revAuthor')?.value || '').trim().toLowerCase();
  if (nameVal && typeof sb !== 'undefined') {
    const { data: bannedName } = await sb.from('blacklist').select('id').ilike('ip_or_id', 'AUTOR:' + nameVal).limit(1);
    if (bannedName && bannedName.length > 0) {
      return alert('Ten użytkownik został zablokowany przez Administratora.');
    }
  }

  const myCid = window.getJagaClientId();
  const myIp = await window.getJagaClientIp();
  await _origSubmitReviewHardBan();

  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  if (myIds.length && typeof sb !== 'undefined') {
    const upd = { client_id: myCid };
    if (myIp) upd.client_ip = myIp;
    await sb.from('reviews').update(upd).eq('id', myIds[0]);
  }
};

window.addEventListener('load', () => {
  window.checkClientBanStatus();
  setInterval(window.checkClientBanStatus, 8000);
});

// === OBOWIĄZKOWY WYBÓR GWIAZDEK (1-5) PRZED DODANIEM OPINII ===
window.setReviewStars = function(val) {
  const num = Number(val || 0);
  const inp = document.getElementById('revRating');
  if (inp) inp.value = String(num);
  document.querySelectorAll('#revStarPicker span').forEach(s => {
    const v = Number(s.getAttribute('data-v'));
    s.style.color = (num > 0 && v <= num) ? '#facc15' : '#57504a';
  });
};

const _origToggleReviewFormStars = window.toggleReviewForm;
window.toggleReviewForm = function(editId) {
  _origToggleReviewFormStars(editId);
  if (!editId) {
    window.setReviewStars(0);
  }
};

const _origSubmitReviewRequireStars = window.submitReview;
window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (ratingVal < 1 || ratingVal > 5) {
    return alert('Wybierz ocenę w gwiazdkach (od 1 do 5) przed opublikowaniem opinii!');
  }
  await _origSubmitReviewRequireStars();
};

// === TWARDY WYMAGANY WYBÓR GWIAZDEK (0 NA STARCIE) ===
window.setReviewStars = function(val) {
  const num = Number(val || 0);
  const inp = document.getElementById('revRating');
  if (inp) inp.value = String(num);
  document.querySelectorAll('#revStarPicker span').forEach(s => {
    const v = Number(s.getAttribute('data-v'));
    s.style.setProperty('color', (num >= 1 && v <= num) ? '#facc15' : '#57504a', 'important');
  });
};

const _origLoadReviewsStrictStars = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviewsStrictStars();
  if (!window._editingRevId) {
    window.setReviewStars(0);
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
    window.setReviewStars(Number(r.rating || 0));
    txt.value = r.comment;
    document.getElementById('revFormTitle').innerText = 'Edytuj swoją opinię';
    document.getElementById('btnSendReview').innerText = 'Zapisz zmiany';
    box.style.display = 'block';
    txt.focus();
    return;
  }
  window._editingRevId = null;
  document.getElementById('revAuthor').value = '';
  window.setReviewStars(0);
  txt.value = '';
  const fInp = document.getElementById('revPhotoFile');
  if (fInp) fInp.value = '';
  document.getElementById('revFormTitle').innerText = 'Dodaj swoją opinię';
  document.getElementById('btnSendReview').innerText = 'Opublikuj opinię';
  box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
};

const _origSubmitStrictStars = window.submitReview;
window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    alert('Musisz własnoręcznie zaznaczyć ocenę od 1 do 5 gwiazdek przed dodaniem opinii!');
    return;
  }
  await _origSubmitStrictStars();
};

// === NAPRAWA WYKLUCZANIA URZĄDZENIA ZE STATYSTYK + ZEROWANIE ODWIEDZIN ===
window.isOwnerDeviceExcluded = function() {
  if (localStorage.getItem('jaga_owner_device') === '1') return true;
  if (localStorage.getItem('jaga_owner_device') === '0') return false;
  if (localStorage.getItem('jaga_adm_dev') === '1') return true;
  if (Object.keys(localStorage).some(k => k.includes('auth-token'))) return true;
  return false;
};

window.trackSiteStats = async function() {
  if (window.isOwnerDeviceExcluded()) return;

  if (!sessionStorage.getItem('jaga_v3_view')) {
    const val = await window.callJagaRpc('inc_page_view');
    if (val !== null) {
      sessionStorage.setItem('jaga_v3_view', '1');
    }
  }
  if (!window._jagaRealContactListenerV3) {
    window._jagaRealContactListenerV3 = true;
    document.addEventListener('click', (e) => {
      if (window.isOwnerDeviceExcluded()) return;
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_v3_contact')) {
        sessionStorage.setItem('jaga_v3_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
    document.addEventListener('submit', (e) => {
      if (window.isOwnerDeviceExcluded()) return;
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_v3_contact')) {
        sessionStorage.setItem('jaga_v3_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
  }
};

window.resetPageViewsCounter = async function() {
  if (!confirm('Czy na pewno chcesz wyzerować licznik odwiedzin strony?')) return;
  const { error } = await sb.from('site_settings').update({ page_views: 0 }).eq('id', 1);
  if (error) return alert('Błąd zerowania odwiedzin: ' + error.message);
  window.loadAdminStats();
};

window.toggleOwnerDeviceExclude = function() {
  const cur = window.isOwnerDeviceExcluded();
  if (cur) {
    localStorage.setItem('jaga_owner_device', '0');
    alert('Przełączono na ZLICZANE — to urządzenie będzie teraz zliczane w statystykach (np. do testów).');
  } else {
    localStorage.setItem('jaga_owner_device', '1');
    alert('Przełączono na WYKLUCZONE — to urządzenie nie będzie już nabijać statystyk.');
  }
  window.loadAdminStats();
};

window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0);
  const revCount = (revs || []).length;
  const photoLikes = (typeof allPhotos !== 'undefined') ? allPhotos.reduce((s, p) => s + Number(p.likes || 0), 0) : 0;
  const revLikes = (revs || []).reduce((s, r) => s + Number(r.likes || 0), 0);
  const totalLikes = photoLikes + revLikes;
  const isExcl = window.isOwnerDeviceExcluded();

  const card = (icon, title, val, sub) =>
    '<div style="background:#1e1916;border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">' + icon + '</div>' +
      '<div style="font-size:13px;color:#C8BFB6;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:30px;font-weight:700;color:#facc15;">' + val + '</div>' +
      '<div style="font-size:11px;color:#8a827a;margin-top:4px;">' + sub + '</div>' +
    '</div>';

  box.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:16px;">' +
      card('👁️', 'Odwiedziny strony', views, 'Unikalne sesje odwiedzających') +
      card('💬', 'Dodane opinie', revCount, 'Opublikowane komentarze klientek') +
      card('👍', 'Łączna liczba lajków', totalLikes, 'Zdjęcia: ' + photoLikes + ' • Opinie: ' + revLikes) +
      card('📞', 'Kontakt z Adminem', contacts, 'Kliknięcia telefon / SMS / e-mail / formularz') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>' +
    '<button type="button" id="btnOwnerDevice" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:10px;border-radius:8px;background:' + (isExcl ? 'rgba(21,128,61,0.18)' : 'rgba(197,155,72,0.12)') + ';border:1px solid ' + (isExcl ? '#22c55e' : '#C59B48') + ';color:' + (isExcl ? '#4ade80' : '#facc15') + ';font-size:13px;font-weight:700;cursor:pointer;">📱 To urządzenie: ' + (isExcl ? 'WYKLUCZONE ze statystyk (nie zlicza)' : 'ZLICZANE w statystykach (kliknij aby wykluczyć)') + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
      '<button type="button" id="btnResetViews" onclick="resetPageViewsCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj odwiedziny</button>' +
      '<button type="button" id="btnResetContact" onclick="resetContactCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj kontakt</button>' +
    '</div>';
};

// === NAPRZEMIENNE KOMUNIKATY: WYKLUCZ SIĘ / ZALICZAJ SIĘ DO STATYSTYK ===
window.isOwnerDeviceExcluded = function() {
  if (localStorage.getItem('jaga_owner_device') === '1') return true;
  if (localStorage.getItem('jaga_owner_device') === '0') return false;
  if (localStorage.getItem('jaga_adm_dev') === '1') return true;
  if (Object.keys(localStorage).some(k => k.includes('auth-token'))) return true;
  return false;
};

window.toggleOwnerDeviceExclude = function() {
  const cur = window.isOwnerDeviceExcluded();
  if (cur) {
    localStorage.setItem('jaga_owner_device', '0');
    alert('Zaliczaj się do statystyk');
  } else {
    localStorage.setItem('jaga_owner_device', '1');
    alert('Wyklucz się ze statystyk');
  }
  window.loadAdminStats();
};

window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0);
  const revCount = (revs || []).length;
  const photoLikes = (typeof allPhotos !== 'undefined') ? allPhotos.reduce((s, p) => s + Number(p.likes || 0), 0) : 0;
  const revLikes = (revs || []).reduce((s, r) => s + Number(r.likes || 0), 0);
  const totalLikes = photoLikes + revLikes;
  const isExcl = window.isOwnerDeviceExcluded();

  const card = (icon, title, val, sub) =>
    '<div style="background:#1e1916;border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">' + icon + '</div>' +
      '<div style="font-size:13px;color:#C8BFB6;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:30px;font-weight:700;color:#facc15;">' + val + '</div>' +
      '<div style="font-size:11px;color:#8a827a;margin-top:4px;">' + sub + '</div>' +
    '</div>';

  box.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:16px;">' +
      card('👁️', 'Odwiedziny strony', views, 'Unikalne sesje odwiedzających') +
      card('💬', 'Dodane opinie', revCount, 'Opublikowane komentarze klientek') +
      card('👍', 'Łączna liczba lajków', totalLikes, 'Zdjęcia: ' + photoLikes + ' • Opinie: ' + revLikes) +
      card('📞', 'Kontakt z Adminem', contacts, 'Kliknięcia telefon / SMS / e-mail / formularz') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>' +
    '<button type="button" id="btnOwnerDevice" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:11px;border-radius:8px;background:' + (isExcl ? 'rgba(21,128,61,0.22)' : 'rgba(197,155,72,0.18)') + ';border:1px solid ' + (isExcl ? '#22c55e' : '#C59B48') + ';color:' + (isExcl ? '#4ade80' : '#facc15') + ';font-size:13px;font-weight:700;cursor:pointer;">📱 ' + (isExcl ? 'Wyklucz się ze statystyk (AKTYWNE — kliknij, aby zaliczać)' : 'Zaliczaj się do statystyk (AKTYWNE — kliknij, aby wykluczyć)') + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
      '<button type="button" id="btnResetViews" onclick="resetPageViewsCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj odwiedziny</button>' +
      '<button type="button" id="btnResetContact" onclick="resetContactCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj kontakt</button>' +
    '</div>';
};

// === POWIADOMIENIA E-MAIL O DODANIU, EDYCJI I USUNIĘCIU OPINII (+ ZDJĘCIE) ===
window.getAdminNotifyEmail = async function() {
  if (window._cachedAdmNotifyEmail) return window._cachedAdmNotifyEmail;
  const inp = document.getElementById('admEmailInput');
  if (inp && inp.value && inp.value.includes('@')) {
    window._cachedAdmNotifyEmail = inp.value.trim();
    return window._cachedAdmNotifyEmail;
  }
  if (typeof sb !== 'undefined') {
    const { data } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
    if (data && data.contact_email && data.contact_email.includes('@')) {
      window._cachedAdmNotifyEmail = data.contact_email.trim();
      return window._cachedAdmNotifyEmail;
    }
  }
  const mailLink = document.querySelector('a[href^="mailto:"]');
  if (mailLink) {
    const m = mailLink.getAttribute('href').replace('mailto:', '').trim();
    if (m.includes('@')) {
      window._cachedAdmNotifyEmail = m;
      return m;
    }
  }
  return 'agnieszka.afro.loki@onet.pl';
};

window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return;

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury:\n' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const payload = {
      _subject: 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'table',
      _captcha: 'false',
      Akcja: actionLabel,
      Klientka: info.author_name || 'Nie podano',
      Ocena: starsTxt,
      Tresc_opinii: info.comment || '(brak treści)',
      Zdjecie_fryzury: photoLine,
      Data_zgloszenia: new Date().toLocaleString('pl-PL')
    };

    fetch('https://formsubmit.co' + encodeURIComponent(adminEmail), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  } catch (e) {}
};

window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    alert('Musisz własnoręcznie zaznaczyć ocenę od 1 do 5 gwiazdek przed dodaniem opinii!');
    return;
  }

  if (typeof window.checkClientBanStatus === 'function' && await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie lub adres IP zostały zablokowane przez Administratora.');
  }

  const name = document.getElementById('revAuthor')?.value.trim();
  const comment = document.getElementById('revText')?.value.trim();
  const file = document.getElementById('revPhotoFile')?.files?.[0];
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');

  if (typeof sb !== 'undefined') {
    const { data: bannedName } = await sb.from('blacklist').select('id').ilike('ip_or_id', 'AUTOR:' + name.toLowerCase()).limit(1);
    if (bannedName && bannedName.length > 0) {
      return alert('Ten użytkownik został zablokowany przez Administratora.');
    }
  }

  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie...'; }

  let uploadedUrl = null;
  if (file) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
    if (upErr) {
      if (btn) { btn.disabled = false; btn.innerText = window._editingRevId ? 'Zapisz zmiany' : 'Opublikuj opinię'; }
      return alert('Nie udało się wysłać zdjęcia: ' + upErr.message);
    }
    const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
    uploadedUrl = pub?.publicUrl || null;
  }

  const editId = window._editingRevId;
  if (editId) {
    const prevRev = (window._allReviews || []).find(x => x.id === editId);
    const finalPhoto = uploadedUrl || (prevRev ? prevRev.photo_url : null);
    const upd = { author_name: name, rating: ratingVal, comment };
    if (uploadedUrl) upd.photo_url = uploadedUrl;

    const { error } = await sb.from('reviews').update(upd).eq('id', editId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);

    window._editingRevId = null;
    await window.sendReviewEmailNotification('✏️ Edytowano opinię na stronie', {
      author_name: name,
      rating: ratingVal,
      comment: comment,
      photo_url: finalPhoto
    });
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }

  const myCid = (typeof window.getJagaClientId === 'function') ? window.getJagaClientId() : null;
  const myIp = (typeof window.getJagaClientIp === 'function') ? await window.getJagaClientIp() : null;

  const { data: ins, error } = await sb.from('reviews').insert({
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_url: uploadedUrl,
    likes: 0,
    is_spam: false,
    client_id: myCid,
    client_ip: myIp
  }).select('id').single();

  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);

  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) {
      myIds.unshift(ins.id);
      localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
    }
  }

  await window.sendReviewEmailNotification('➕ Dodano nową opinię na stronie', {
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_url: uploadedUrl
  });

  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  await sb.from('reviews').delete().eq('id', id);

  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));

  if (rev) {
    await window.sendReviewEmailNotification('🗑️ Klientka usunęła swoją opinię', {
      author_name: rev.author_name,
      rating: rev.rating,
      comment: rev.comment,
      photo_url: rev.photo_url
    });
  }
  await loadReviews();
};

// === DYNAMICZNY E-MAIL POWIADOMIEŃ (DOMYŚLNIE adziuniek@gmail.com + ZMIANA Z PANELU) ===
window.getAdminNotifyEmail = async function() {
  const inp = document.getElementById('admEmailInput');
  if (inp && inp.value && inp.value.includes('@')) {
    return inp.value.trim();
  }
  if (typeof sb !== 'undefined') {
    const { data } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
    if (data && data.contact_email && data.contact_email.includes('@')) {
      return data.contact_email.trim();
    }
  }
  const mailLink = document.querySelector('a[href^="mailto:"]');
  if (mailLink) {
    const m = mailLink.getAttribute('href').replace('mailto:', '').trim();
    if (m.includes('@') && m !== 'agnieszka.afro.loki@onet.pl') {
      return m;
    }
  }
  return 'adziuniek@gmail.com';
};

window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return;

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury:\n' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const payload = {
      _subject: 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'table',
      _captcha: 'false',
      Akcja: actionLabel,
      Klientka: info.author_name || 'Nie podano',
      Ocena: starsTxt,
      Tresc_opinii: info.comment || '(brak treści)',
      Zdjecie_fryzury: photoLine,
      Data_zgloszenia: new Date().toLocaleString('pl-PL')
    };

    fetch('https://formsubmit.co' + encodeURIComponent(adminEmail), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  } catch (e) {}
};

// === POPRAWKA ADRESU FORMSUBMIT (/ajax/) DLA POWIADOMIEŃ E-MAIL ===
window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return;

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury:\n' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const payload = {
      _subject: 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'table',
      _captcha: 'false',
      Akcja: actionLabel,
      Klientka: info.author_name || 'Nie podano',
      Ocena: starsTxt,
      Tresc_opinii: info.comment || '(brak treści)',
      Zdjecie_fryzury: photoLine,
      Data_zgloszenia: new Date().toLocaleString('pl-PL')
    };

    const res = await fetch('https://formsubmit.co' + encodeURIComponent(adminEmail), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    });
    if (!res.ok) console.warn('FormSubmit status:', res.status);
  } catch (e) {
    console.warn('FormSubmit error:', e);
  }
};

// === OSTATECZNA NAPRAWA MAILI (/ajax/ + TEST) ORAZ BLOKADY STATYSTYK ADMINA ===
window.isOwnerDeviceExcluded = function() {
  if (localStorage.getItem('jaga_owner_device') === '0') return false;
  if (localStorage.getItem('jaga_owner_device') === '1') return true;
  if (localStorage.getItem('jaga_adm_dev') === '1') return true;
  if (Object.keys(localStorage).some(k => k.includes('auth-token') || k.startsWith('sb-'))) return true;
  return false;
};

window.trackSiteStats = async function() {
  if (window.isOwnerDeviceExcluded()) return;
  if (typeof sb !== 'undefined' && sb && sb.auth) {
    try {
      const { data } = await sb.auth.getSession();
      if (data && data.session && localStorage.getItem('jaga_owner_device') !== '0') {
        localStorage.setItem('jaga_owner_device', '1');
        return;
      }
    } catch (e) {}
  }

  if (!sessionStorage.getItem('jaga_v4_view')) {
    const val = await window.callJagaRpc('inc_page_view');
    if (val !== null) {
      sessionStorage.setItem('jaga_v4_view', '1');
    }
  }
  if (!window._jagaRealContactListenerV4) {
    window._jagaRealContactListenerV4 = true;
    document.addEventListener('click', (e) => {
      if (window.isOwnerDeviceExcluded()) return;
      const realAction = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
      if (realAction && !sessionStorage.getItem('jaga_v4_contact')) {
        sessionStorage.setItem('jaga_v4_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
    document.addEventListener('submit', (e) => {
      if (window.isOwnerDeviceExcluded()) return;
      if (e.target.closest('#page-kontakt, #page-zamowienia') && !sessionStorage.getItem('jaga_v4_contact')) {
        sessionStorage.setItem('jaga_v4_contact', '1');
        window.callJagaRpc('inc_contact_click');
      }
    }, true);
  }
};

window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury:\n' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const payload = {
      _subject: 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'table',
      _captcha: 'false',
      Akcja: actionLabel,
      Klientka: info.author_name || 'Nie podano',
      Ocena: starsTxt,
      Tresc_opinii: info.comment || '(brak treści)',
      Zdjecie_fryzury: photoLine,
      Data_zgloszenia: new Date().toLocaleString('pl-PL')
    };

    const endpoint = 'https://formsubmit.co' + encodeURIComponent(adminEmail);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, adminEmail };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

window.testAdminEmailNotification = async function() {
  const btn = document.getElementById('btnTestAdmEmail');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie testu...'; }
  const res = await window.sendReviewEmailNotification('🧪 Test powiadomień ze strony', {
    author_name: 'Test Systemu',
    rating: 5,
    comment: 'To jest testowa wiadomość z panelu Jaga-Studio Splotów.',
    photo_url: null
  });
  if (btn) { btn.disabled = false; btn.innerText = '✉️ Wyślij testowego maila teraz'; }
  if (res && res.ok) {
    alert('Wysłano na: ' + res.adminEmail + '\nOdpowiedź serwera: ' + (res.data?.message || 'OK') + '\n\nSprawdź skrzynkę odbiorczą (oraz folder Spam) na ' + res.adminEmail + '!');
  } else {
    alert('Błąd wysyłki na ' + (res?.adminEmail || 'e-mail') + ':\n' + (res?.data?.message || res?.msg || 'Błąd połączenia'));
  }
};

const _origInitPromoBadgeMailBtn = window.initPromoBadgeManager;
window.initPromoBadgeManager = async function() {
  if (typeof _origInitPromoBadgeMailBtn === 'function') await _origInitPromoBadgeMailBtn();
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('btnTestAdmEmail')) {
    lockTab.insertAdjacentHTML('beforeend',
      '<hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;">' +
      '<h3>✉️ Test powiadomień e-mail o opiniach</h3>' +
      '<p style="font-size:13px;color:#bbb;margin-bottom:10px;">Kliknij poniżej, aby wysłać testową wiadomość na aktualny adres e-mail zapisany w panelu i aktywować powiadomienia.</p>' +
      '<button type="button" id="btnTestAdmEmail" onclick="testAdminEmailNotification()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">✉️ Wyślij testowego maila teraz</button>'
    );
  }
};

// === NAPRAWA UKOŚNIKA W URL FORMSUBMIT (/ajax/) ===
window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury:\n' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const payload = {
      _subject: 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'table',
      _captcha: 'false',
      Akcja: actionLabel,
      Klientka: info.author_name || 'Nie podano',
      Ocena: starsTxt,
      Tresc_opinii: info.comment || '(brak treści)',
      Zdjecie_fryzury: photoLine,
      Data_zgloszenia: new Date().toLocaleString('pl-PL')
    };

    const endpoint = ['https://formsubmit.co', 'ajax', encodeURIComponent(adminEmail)].join('/');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, adminEmail };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

// === POPRAWKA FORMSUBMIT: SUROWY ZNAK @ W URL + FORMDATA ===
window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoLine = info.photo_url
      ? ('Tak — otwórz zdjęcie fryzury: ' + info.photo_url)
      : 'Brak załączonego zdjęcia';

    const fd = new FormData();
    fd.append('_subject', 'Jaga-Studio Splotów: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')');
    fd.append('_template', 'table');
    fd.append('_captcha', 'false');
    fd.append('Akcja', actionLabel);
    fd.append('Klientka', info.author_name || 'Nie podano');
    fd.append('Ocena', starsTxt);
    fd.append('Tresc_opinii', info.comment || '(brak treści)');
    fd.append('Zdjecie_fryzury', photoLine);
    fd.append('Data_zgloszenia', new Date().toLocaleString('pl-PL'));

    const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: fd,
      keepalive: true
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && (data.success === 'true' || data.success === true || res.status === 200), status: res.status, data, adminEmail };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

// === POWIADOMIENIA E-MAIL Z CZYSTĄ INFORMACJĄ O ZDJĘCIU (BEZ LINKU URL) ===
window.sendReviewEmailNotification = function(actionLabel, info) {
  return (async () => {
    try {
      const adminEmail = await window.getAdminNotifyEmail();
      if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

      const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
      const photoStatus = info.photo_status || (info.has_photo ? 'Tak — klientka dodała zdjęcie fryzury (do podglądu na stronie w zakładce Opinie)' : 'Brak zdjęcia');

      const fd = new FormData();
      fd.append('_subject', 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')');
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      fd.append('Akcja', actionLabel);
      fd.append('Klientka', info.author_name || 'Nie podano');
      fd.append('Ocena', starsTxt);
      fd.append('Tresc_opinii', info.comment || '(brak treści)');
      fd.append('Informacja_o_zdjeciu', photoStatus);
      fd.append('Data_zgloszenia', new Date().toLocaleString('pl-PL'));

      const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: fd,
        keepalive: true
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok && (data.success === 'true' || data.success === true || res.status === 200), status: res.status, data, adminEmail };
    } catch (e) {
      return { ok: false, msg: String(e) };
    }
  })();
};

window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    alert('Musisz własnoręcznie zaznaczyć ocenę od 1 do 5 gwiazdek przed dodaniem opinii!');
    return;
  }

  if (typeof window.checkClientBanStatus === 'function' && await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie lub adres IP zostały zablokowane przez Administratora.');
  }

  const name = document.getElementById('revAuthor')?.value.trim();
  const comment = document.getElementById('revText')?.value.trim();
  const file = document.getElementById('revPhotoFile')?.files?.[0];
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');

  if (typeof sb !== 'undefined') {
    const { data: bannedName } = await sb.from('blacklist').select('id').ilike('ip_or_id', 'AUTOR:' + name.toLowerCase()).limit(1);
    if (bannedName && bannedName.length > 0) {
      return alert('Ten użytkownik został zablokowany przez Administratora.');
    }
  }

  const btn = document.getElementById('btnSendReview');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie...'; }

  let uploadedUrl = null;
  if (file) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
    if (upErr) {
      if (btn) { btn.disabled = false; btn.innerText = window._editingRevId ? 'Zapisz zmiany' : 'Opublikuj opinię'; }
      return alert('Nie udało się wysłać zdjęcia: ' + upErr.message);
    }
    const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
    uploadedUrl = pub?.publicUrl || null;
  }

  const editId = window._editingRevId;
  if (editId) {
    const prevRev = (window._allReviews || []).find(x => x.id === editId);
    const upd = { author_name: name, rating: ratingVal, comment };
    if (uploadedUrl) upd.photo_url = uploadedUrl;

    const { error } = await sb.from('reviews').update(upd).eq('id', editId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);

    window._editingRevId = null;
    let editPhotoMsg = 'Brak zdjęcia';
    if (uploadedUrl) {
      editPhotoMsg = prevRev?.photo_url ? 'Klientka podmieniła zdjęcie fryzury na nowe' : 'Klientka dodała zdjęcie fryzury podczas edycji';
    } else if (prevRev?.photo_url) {
      editPhotoMsg = 'Zdjęcie pozostawione bez zmian';
    }

    window.sendReviewEmailNotification('Edytowano opinie na stronie', {
      author_name: name,
      rating: ratingVal,
      comment: comment,
      photo_status: editPhotoMsg
    });
    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }

  const myCid = (typeof window.getJagaClientId === 'function') ? window.getJagaClientId() : null;
  const myIp = (typeof window.getJagaClientIp === 'function') ? await window.getJagaClientIp() : null;

  const { data: ins, error } = await sb.from('reviews').insert({
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_url: uploadedUrl,
    likes: 0,
    is_spam: false,
    client_id: myCid,
    client_ip: myIp
  }).select('id').single();

  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);

  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) {
      myIds.unshift(ins.id);
      localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
    }
  }

  window.sendReviewEmailNotification('Dodano nowa opinie na stronie', {
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_status: uploadedUrl ? 'Tak — klientka dodała zdjęcie fryzury' : 'Brak zdjęcia'
  });

  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  await sb.from('reviews').delete().eq('id', id);

  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));

  if (rev) {
    window.sendReviewEmailNotification('Klientka usunela swoja opinie', {
      author_name: rev.author_name,
      rating: rev.rating,
      comment: rev.comment,
      photo_status: rev.photo_url ? 'Usunięto opinię wraz z dołączonym zdjęciem' : 'Opinia nie zawierała zdjęcia'
    });
  }
  await loadReviews();
};

// === AKTUALIZACJA NAPISU NA PRZYCISKU STATYSTYK ADMINA ===
window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0);
  const revCount = (revs || []).length;
  const photoLikes = (typeof allPhotos !== 'undefined') ? allPhotos.reduce((s, p) => s + Number(p.likes || 0), 0) : 0;
  const revLikes = (revs || []).reduce((s, r) => s + Number(r.likes || 0), 0);
  const totalLikes = photoLikes + revLikes;
  const isExcl = window.isOwnerDeviceExcluded();

  const card = (icon, title, val, sub) =>
    '<div style="background:#1e1916;border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">' + icon + '</div>' +
      '<div style="font-size:13px;color:#C8BFB6;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:30px;font-weight:700;color:#facc15;">' + val + '</div>' +
      '<div style="font-size:11px;color:#8a827a;margin-top:4px;">' + sub + '</div>' +
    '</div>';

  box.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:16px;">' +
      card('👁️', 'Odwiedziny strony', views, 'Unikalne sesje odwiedzających') +
      card('💬', 'Dodane opinie', revCount, 'Opublikowane komentarze klientek') +
      card('👍', 'Łączna liczba lajków', totalLikes, 'Zdjęcia: ' + photoLikes + ' • Opinie: ' + revLikes) +
      card('📞', 'Kontakt z Adminem', contacts, 'Kliknięcia telefon / SMS / e-mail / formularz') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>' +
    '<button type="button" id="btnOwnerDevice" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:11px;border-radius:8px;background:' + (isExcl ? 'rgba(21,128,61,0.22)' : 'rgba(197,155,72,0.18)') + ';border:1px solid ' + (isExcl ? '#22c55e' : '#C59B48') + ';color:' + (isExcl ? '#4ade80' : '#facc15') + ';font-size:13px;font-weight:700;cursor:pointer;">📱 ' + (isExcl ? 'Jesteś wykluczony ze statystyk' : 'Uczestniczysz w statystykach') + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
      '<button type="button" id="btnResetViews" onclick="resetPageViewsCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj odwiedziny</button>' +
      '<button type="button" id="btnResetContact" onclick="resetContactCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj kontakt</button>' +
    '</div>';
};


// === NIEZAWODNA WYSYŁKA MAILA PRZY DODANIU, EDYCJI I USUNIĘCIU OPINII ===
window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoStatus = info.photo_status || 'Brak zdjęcia';

    const fd = new FormData();
    fd.append('_subject', 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')');
    fd.append('_template', 'table');
    fd.append('_captcha', 'false');
    fd.append('Akcja', actionLabel);
    fd.append('Klientka', info.author_name || 'Nie podano');
    fd.append('Ocena', starsTxt);
    fd.append('Tresc_opinii', info.comment || '(brak treści)');
    fd.append('Informacja_o_zdjeciu', photoStatus);
    fd.append('Data_zgloszenia', new Date().toLocaleString('pl-PL'));

    const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: fd,
      signal: ctrl.signal,
      keepalive: true
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && (data.success === 'true' || data.success === true || res.status === 200), status: res.status, data, adminEmail };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

const _origSubmitReviewWithAwaitMail = window.submitReview;
window.submitReview = async function() {
  const isEdit = !!window._editingRevId;
  const name = document.getElementById('revAuthor')?.value.trim();
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  const comment = document.getElementById('revText')?.value.trim();
  const hasFile = !!(document.getElementById('revPhotoFile')?.files?.[0]);

  await _origSubmitReviewWithAwaitMail();

  if (name && comment && ratingVal >= 1 && ratingVal <= 5) {
    await window.sendReviewEmailNotification(
      isEdit ? 'Edytowano opinie na stronie' : 'Dodano nowa opinie na stronie',
      {
        author_name: name,
        rating: ratingVal,
        comment: comment,
        photo_status: hasFile ? 'Tak — klientka dodała zdjęcie fryzury' : 'Brak zdjęcia'
      }
    );
  }
};

// === NAPRAWA ZAKŁADKI ULUBIONE (PORÓWNYWANIE ID + NATYCHMIASTOWE ODŚWIEŻANIE) ===
window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined') return;
  grid.style.setProperty('align-items', 'stretch', 'important');

  const rawLiked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const likedSet = new Set(rawLiked.map(x => String(x)));

  const favTab = '\uD83D\uDC4D Ulubione';
  const rest = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...rest];

  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) currentAlbum = 'Ogólny';

  tabs.innerHTML = albums.map(a =>
    '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>'
  ).join('');

  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  let flt = [];
  if (q.length > 0) {
    flt = allPhotos.filter(p => String(p.photo_number || '').replace(/\D/g, '') === q);
  } else if (currentAlbum === favTab) {
    flt = allPhotos
      .filter(p => likedSet.has(String(p.id)))
      .sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  } else {
    flt = allPhotos
      .filter(p => p.album_name === currentAlbum)
      .sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  }

  window.lbList = flt.map(p => p.image_url);
  const total = flt.length;
  const flatBtn = 'background:transparent !important;border:none !important;outline:none !important;box-shadow:none !important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';

  if (!flt.length) {
    const emptyMsg = q.length > 0
      ? 'Nie ma takiego numeru'
      : (currentAlbum === favTab ? 'Nie polubiłeś jeszcze żadnego zdjęcia. Kliknij 👍 przy wybranej fryzurze, aby dodać ją tutaj.' : 'Brak zdjęć w wybranym albumie.');
    grid.innerHTML = '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + emptyMsg + '</p>';
    return;
  }

  grid.innerHTML = flt.map((p, i) => {
    const isL = likedSet.has(String(p.id));
    const tc = isL ? '#facc15' : '#8a827a';
    const nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const descHtml = (p.description && p.description.trim()) ? p.description : '';
    const label = (q.length > 0 || currentAlbum === favTab) ? ('Nr ' + p.photo_number + ' • ' + p.album_name) : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + p.album_name);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + i + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + label + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + (p.likes || 0) + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + descHtml + '</div></div>';
  }).join('');
};

window.likePhoto = async function(id) {
  const sid = String(id);
  let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]').map(x => String(x));
  const ph = allPhotos.find(x => String(x.id) === sid);
  if (!ph) return;

  if (liked.includes(sid)) {
    liked = liked.filter(x => x !== sid);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Math.max(0, Number(ph.likes || 0) - 1);
    renderAlbum();
    await sb.rpc('unlike_photo', { p_id: ph.id });
  } else {
    liked.push(sid);
    localStorage.setItem('jaga_likes', JSON.stringify(liked));
    ph.likes = Number(ph.likes || 0) + 1;
    renderAlbum();
    await sb.rpc('like_photo', { p_id: ph.id });
  }
};

// === NIEZAWODNY MAIL RÓWNIEŻ PO EDYCJI OPINII ===
window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    alert('Musisz własnoręcznie zaznaczyć ocenę od 1 do 5 gwiazdek przed dodaniem opinii!');
    return;
  }

  if (typeof window.checkClientBanStatus === 'function' && await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie lub adres IP zostały zablokowane przez Administratora.');
  }

  const name = document.getElementById('revAuthor')?.value.trim();
  const comment = document.getElementById('revText')?.value.trim();
  const file = document.getElementById('revPhotoFile')?.files?.[0];
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');

  if (typeof sb !== 'undefined') {
    const { data: bannedName } = await sb.from('blacklist').select('id').ilike('ip_or_id', 'AUTOR:' + name.toLowerCase()).limit(1);
    if (bannedName && bannedName.length > 0) {
      return alert('Ten użytkownik został zablokowany przez Administratora.');
    }
  }

  const btn = document.getElementById('btnSendReview');
  const editId = window._editingRevId;
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie...'; }

  let uploadedUrl = null;
  if (file) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
    if (upErr) {
      if (btn) { btn.disabled = false; btn.innerText = editId ? 'Zapisz zmiany' : 'Opublikuj opinię'; }
      return alert('Nie udało się wysłać zdjęcia: ' + upErr.message);
    }
    const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
    uploadedUrl = pub?.publicUrl || null;
  }

  if (editId) {
    const prevRev = (window._allReviews || []).find(x => x.id === editId);
    const upd = { author_name: name, rating: ratingVal, comment };
    if (uploadedUrl) upd.photo_url = uploadedUrl;

    const { error } = await sb.from('reviews').update(upd).eq('id', editId);
    if (btn) { btn.disabled = false; btn.innerText = 'Zapisz zmiany'; }
    if (error) return alert('Błąd zapisu: ' + error.message);

    window._editingRevId = null;

    let editPhotoMsg = 'Brak zdjęcia';
    if (uploadedUrl) {
      editPhotoMsg = prevRev?.photo_url ? 'Klientka podmieniła zdjęcie fryzury na nowe' : 'Klientka dodała zdjęcie fryzury podczas edycji';
    } else if (prevRev?.photo_url) {
      editPhotoMsg = 'Zdjęcie pozostawione bez zmian';
    }

    await window.sendReviewEmailNotification('Edytowano opinie na stronie', {
      author_name: name,
      rating: ratingVal,
      comment: comment,
      photo_status: editPhotoMsg
    });

    await loadReviews();
    return alert('Twoja opinia została zaktualizowana!');
  }

  const myCid = (typeof window.getJagaClientId === 'function') ? window.getJagaClientId() : null;
  const myIp = (typeof window.getJagaClientIp === 'function') ? await window.getJagaClientIp() : null;

  const { data: ins, error } = await sb.from('reviews').insert({
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_url: uploadedUrl,
    likes: 0,
    is_spam: false,
    client_id: myCid,
    client_ip: myIp
  }).select('id').single();

  if (btn) { btn.disabled = false; btn.innerText = 'Opublikuj opinię'; }
  if (error) return alert('Nie udało się dodać opinii: ' + error.message);

  if (ins && ins.id) {
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    if (!myIds.includes(ins.id)) {
      myIds.unshift(ins.id);
      localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
    }
  }

  await window.sendReviewEmailNotification('Dodano nowa opinie na stronie', {
    author_name: name,
    rating: ratingVal,
    comment: comment,
    photo_status: uploadedUrl ? 'Tak — klientka dodała zdjęcie fryzury' : 'Brak zdjęcia'
  });

  await loadReviews();
  alert('Dziękujemy za dodanie opinii!');
};

// === KROK 1: PEŁNA TREŚĆ MAILA (JSON BOX) ===
window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };
    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoStatus = info.photo_status || 'Brak zdjęcia';
    const fullMessage = [
      'AKCJA: ' + actionLabel,
      'KLIENTKA: ' + (info.author_name || 'Nie podano'),
      'OCENA: ' + starsTxt,
      'ZDJĘCIE: ' + photoStatus,
      'DATA: ' + new Date().toLocaleString('pl-PL'),
      '',
      'TREŚĆ OPINII:',
      info.comment || '(brak treści)'
    ].join('\n');

    const payload = {
      _subject: 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'box',
      _captcha: 'false',
      name: info.author_name || 'Klientka',
      Akcja: actionLabel,
      Ocena: starsTxt,
      Zdjecie: photoStatus,
      message: fullMessage
    };

    const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
      keepalive: true
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, adminEmail };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

// === KROK 2: PRZYCISK ODPOWIEDZ TYLKO DLA ADMINA ===
window.replyToReview = async function(id, isClient) {
  const { data: sess } = await sb.auth.getSession();
  if (!sess || !sess.session) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  if (!rev) return;
  const label = 'Odpowiedź Admina pod opinią od ' + rev.author_name + ' (wpisz CZYŚĆ aby usunąć wątek):';
  const txt = prompt(label, '');
  if (txt === null || !txt.trim()) return;
  if (txt.trim().toUpperCase() === 'CZYŚĆ') {
    await sb.from('reviews').update({ admin_reply: null }).eq('id', id);
    rev.admin_reply = null;
    return loadReviews();
  }
  const thread = parseReviewThread(rev.admin_reply);
  thread.push({
    role: 'admin',
    author: 'Jaga-Studio Splotów',
    text: txt.trim(),
    date: new Date().toLocaleDateString('pl-PL')
  });
  const serialized = JSON.stringify(thread);
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', id);
  if (error) return alert('Błąd zapisu odpowiedzi: ' + error.message);
  rev.admin_reply = serialized;
  loadReviews();
};

const _origLoadReviewsHideClientReply = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviewsHideClientReply();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (!isAdm) {
    document.querySelectorAll('#opinieMount button[onclick*="replyToReview"]').forEach(btn => btn.remove());
  }
};

// === NAKŁADKA LOADING PODCZAS ZAPISU OPINII ===
window.setJagaLoading = function(show, text) {
  let ov = document.getElementById('jagaSavingOverlay');
  if (!show) {
    if (ov) ov.remove();
    return;
  }
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'jagaSavingOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(14,11,10,0.72);z-index:2147483646;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(2px);';
    ov.innerHTML = '<div style="background:#241F1C;border:1.5px solid #C59B48;color:#facc15;padding:16px 28px;border-radius:12px;font-weight:700;font-size:16px;box-shadow:0 12px 35px rgba(0,0,0,0.7);">⏳ <span id="jagaSavingTxt">Zapisywanie...</span></div>';
    document.body.appendChild(ov);
  }
  const t = document.getElementById('jagaSavingTxt');
  if (t) t.innerText = text || 'Zapisywanie...';
};

// === SZYBKA EDYCJA I DODAWANIE OPINII Z MAILAMI W TLE ===
window.sendReviewEmailNotification = function(actionLabel, info) {
  (async () => {
    try {
      const adminEmail = await window.getAdminNotifyEmail();
      if (!adminEmail) return;
      const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
      const photoStatus = info.photo_status || 'Brak zdjęcia';
      const fullMessage = [
        'AKCJA: ' + actionLabel,
        'KLIENTKA: ' + (info.author_name || 'Nie podano'),
        'OCENA: ' + starsTxt,
        'ZDJĘCIE: ' + photoStatus,
        'DATA: ' + new Date().toLocaleString('pl-PL'),
        '',
        'TREŚĆ OPINII:',
        info.comment || '(brak treści)'
      ].join('\n');

      const payload = {
        _subject: 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
        _template: 'box',
        _captcha: 'false',
        name: info.author_name || 'Klientka',
        Akcja: actionLabel,
        Ocena: starsTxt,
        Zdjecie: photoStatus,
        message: fullMessage
      };

      const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch (e) {}
  })();
};

window.submitReview = async function() {
  const ratingVal = Number(document.getElementById('revRating')?.value || 0);
  if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    return alert('Musisz własnoręcznie zaznaczyć ocenę od 1 do 5 gwiazdek przed dodaniem opinii!');
  }
  if (typeof window.checkClientBanStatus === 'function' && await window.checkClientBanStatus()) {
    return alert('Twoje urządzenie lub adres IP zostały zablokowane przez Administratora.');
  }

  const name = document.getElementById('revAuthor')?.value.trim();
  const comment = document.getElementById('revText')?.value.trim();
  const file = document.getElementById('revPhotoFile')?.files?.[0];
  if (!name || !comment) return alert('Wpisz swoje imię oraz treść opinii!');

  const btn = document.getElementById('btnSendReview');
  const editId = window._editingRevId;
  if (btn) btn.disabled = true;
  window.setJagaLoading(true, editId ? 'Zapisywanie zmian...' : 'Publikowanie opinii...');

  try {
    let uploadedUrl = null;
    if (file) {
      window.setJagaLoading(true, 'Wysyłanie zdjęcia...');
      const ext = file.name.split('.').pop() || 'jpg';
      const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
      if (upErr) throw new Error('Błąd wysyłania zdjęcia: ' + upErr.message);
      const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
      uploadedUrl = pub?.publicUrl || null;
      window.setJagaLoading(true, 'Zapisywanie opinii...');
    }

    if (editId) {
      const prevRev = (window._allReviews || []).find(x => String(x.id) === String(editId));
      const upd = { author_name: name, rating: ratingVal, comment };
      if (uploadedUrl) upd.photo_url = uploadedUrl;

      const { error } = await sb.from('reviews').update(upd).eq('id', editId);
      if (error) throw new Error('Błąd zapisu: ' + error.message);

      window._editingRevId = null;
      let editPhotoMsg = 'Brak zdjęcia';
      if (uploadedUrl) {
        editPhotoMsg = prevRev?.photo_url ? 'Klientka podmieniła zdjęcie na nowe' : 'Klientka dodała zdjęcie podczas edycji';
      } else if (prevRev?.photo_url) {
        editPhotoMsg = 'Zdjęcie pozostawione bez zmian';
      }

      window.sendReviewEmailNotification('Edytowano opinie na stronie', {
        author_name: name,
        rating: ratingVal,
        comment: comment,
        photo_status: editPhotoMsg
      });

      await loadReviews();
      window.setJagaLoading(false);
      alert('Twoja opinia została zaktualizowana!');
      return;
    }

    const myCid = (typeof window.getJagaClientId === 'function') ? window.getJagaClientId() : null;
    const myIp = (typeof window.getJagaClientIp === 'function') ? await window.getJagaClientIp() : null;

    const { data: ins, error } = await sb.from('reviews').insert({
      author_name: name,
      rating: ratingVal,
      comment: comment,
      photo_url: uploadedUrl,
      likes: 0,
      is_spam: false,
      client_id: myCid,
      client_ip: myIp
    }).select('id').single();

    if (error) throw new Error('Nie udało się dodać opinii: ' + error.message);

    if (ins && ins.id) {
      const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
      if (!myIds.includes(ins.id)) {
        myIds.unshift(ins.id);
        localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
      }
    }

    window.sendReviewEmailNotification('Dodano nowa opinie na stronie', {
      author_name: name,
      rating: ratingVal,
      comment: comment,
      photo_status: uploadedUrl ? 'Tak — klientka dodała zdjęcie fryzury' : 'Brak zdjęcia'
    });

    await loadReviews();
    window.setJagaLoading(false);
    alert('Dziękujemy za dodanie opinii!');
  } catch (err) {
    window.setJagaLoading(false);
    alert(err.message || 'Wystąpił błąd podczas zapisu.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

// === PRZYWRÓCENIE EDYCJI TELEFONU I E-MAILA ADMINA W ZAKŁADCE USTAWIENIA ===
window.ensureAdminContactEditor = async function() {
  const lockTab = document.getElementById('admTab-lock');
  if (!lockTab) return;

  if (!document.getElementById('admPhoneInput') || !document.getElementById('admEmailInput')) {
    const boxHtml =
      '<div id="admContactEditorBox" style="margin-bottom:22px;">' +
        '<h3>📞 Dane kontaktowe studia (Telefon i E-mail na całej stronie)</h3>' +
        '<div class="form-group"><label>Numer telefonu:</label><input type="text" id="admPhoneInput" placeholder="+48 664 771 539"></div>' +
        '<div class="form-group"><label>Adres e-mail:</label><input type="email" id="admEmailInput" placeholder="agnieszka.afro.loki@onet.pl"></div>' +
        '<button type="button" onclick="saveContactSettings()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">💾 Zapisz dane kontaktowe</button>' +
        '<hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;">' +
      '</div>';
    lockTab.insertAdjacentHTML('afterbegin', boxHtml);
  }

  if (typeof sb !== 'undefined') {
    const { data: st } = await sb.from('site_settings').select('contact_phone, contact_email').eq('id', 1).maybeSingle();
    if (st) {
      const ph = document.getElementById('admPhoneInput');
      const em = document.getElementById('admEmailInput');
      if (ph && !ph.value && st.contact_phone) ph.value = st.contact_phone;
      if (em && !em.value && st.contact_email) em.value = st.contact_email;
    }
  }
};

window.addEventListener('load', () => { setTimeout(window.ensureAdminContactEditor, 250); });
setInterval(() => {
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab && !document.getElementById('admPhoneInput')) {
    window.ensureAdminContactEditor();
  }
}, 500);

// === NAPRAWA PRZYCISKU TESTU MAILA PO ZMIANIE ADRESU NA ONET.PL ===
window.getAdminNotifyEmail = async function() {
  const inp = document.getElementById('admEmailInput');
  if (inp && inp.value && inp.value.includes('@')) {
    return inp.value.trim();
  }
  if (typeof sb !== 'undefined') {
    const { data } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
    if (data && data.contact_email && data.contact_email.includes('@')) {
      return data.contact_email.trim();
    }
  }
  return 'agnieszka.afro.loki@onet.pl';
};

window.sendReviewEmailNotification = async function(actionLabel, info) {
  try {
    const adminEmail = await window.getAdminNotifyEmail();
    if (!adminEmail) return { ok: false, msg: 'Brak adresu e-mail' };

    const starsTxt = info.rating ? ('★'.repeat(info.rating) + ' (' + info.rating + '/5)') : 'Brak';
    const photoStatus = info.photo_status || 'Brak zdjęcia';
    const fullMessage = [
      'AKCJA: ' + actionLabel,
      'KLIENTKA: ' + (info.author_name || 'Nie podano'),
      'OCENA: ' + starsTxt,
      'ZDJĘCIE: ' + photoStatus,
      'DATA: ' + new Date().toLocaleString('pl-PL'),
      '',
      'TREŚĆ OPINII:',
      info.comment || '(brak treści)'
    ].join('\n');

    const payload = {
      _subject: 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
      _template: 'box',
      _captcha: 'false',
      name: info.author_name || 'Klientka',
      Akcja: actionLabel,
      Ocena: starsTxt,
      Zdjecie: photoStatus,
      message: fullMessage
    };

    const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok && (data.success === 'true' || data.success === true || res.status === 200),
      status: res.status,
      data,
      adminEmail
    };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

// === NIEZAWODNE ZLICZANIE KONTAKTU (TEL, SMS, MAIL, WA, FB, FORMULARZE) ===
window.sendContactClickBeacon = function() {
  if (window.isOwnerDeviceExcluded()) return;
  if (sessionStorage.getItem('jaga_v5_contact')) return;
  sessionStorage.setItem('jaga_v5_contact', '1');

  try {
    if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') {
      sb.rpc('inc_contact_click');
    }
    const url = (typeof SB_URL !== 'undefined') ? SB_URL : 'https://supabase.co';
    const key = (typeof SB_KEY !== 'undefined') ? SB_KEY : 'sb_publishable_4iyk3EuBWiX42GZfk5dOTQ_AP7MNAKt';
    fetch(url + '/rest/v1/rpc/inc_contact_click', {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: '{}',
      keepalive: true
    }).catch(() => {});
  } catch (e) {}
};

const _origAdminLogoutStats = window.adminLogout;
window.adminLogout = async function() {
  localStorage.setItem('jaga_owner_device', '0');
  localStorage.removeItem('jaga_adm_dev');
  sessionStorage.removeItem('jaga_v5_contact');
  sessionStorage.removeItem('jaga_v4_view');
  if (typeof _origAdminLogoutStats === 'function') {
    await _origAdminLogoutStats();
  }
};

const _origAdminLoginStats = window.adminLogin;
window.adminLogin = async function() {
  if (typeof _origAdminLoginStats === 'function') {
    await _origAdminLoginStats();
  }
  const { data } = await sb.auth.getSession();
  if (data && data.session) {
    localStorage.setItem('jaga_owner_device', '1');
  }
};

if (!window._jagaUniversalContactHook) {
  window._jagaUniversalContactHook = true;

  document.addEventListener('click', (e) => {
    const linkHit = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"], a[href*="wa.me"], a[href*="whatsapp.com"], a[href*="m.me"], a[href*="facebook.com"], .btn-wa, .btn-fb');
    if (linkHit) {
      window.sendContactClickBeacon();
      return;
    }
    const formBtn = e.target.closest('#page-kontakt button[type="submit"], #page-kontakt .btn-submit, #page-zamowienia button[type="submit"], #page-zamowienia .btn-submit');
    if (formBtn) {
      window.sendContactClickBeacon();
    }
  }, true);

  document.addEventListener('submit', (e) => {
    if (e.target.closest('#page-kontakt, #page-zamowienia')) {
      window.sendContactClickBeacon();
    }
  }, true);
}

// === PANCERNY LICZNIK KONTAKTU Z ADMINEM (RPC + RETRY + WSZYSTKIE PRZYCISKI) ===
window.sendContactClickBeacon = async function() {
  if (typeof window.isOwnerDeviceExcluded === 'function' && window.isOwnerDeviceExcluded()) return;
  if (sessionStorage.getItem('jaga_contact_done_v6')) return;
  sessionStorage.setItem('jaga_contact_done_v6', '1');

  try {
    if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') {
      const { error } = await sb.rpc('inc_contact_click');
      if (!error) return;
    }
    const url = 'https://supabase.co';
    const key = 'sb_publishable_4iyk3EuBWiX42GZfk5dOTQ_AP7MNAKt';
    await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: '{}',
      keepalive: true
    });
  } catch (e) {
    sessionStorage.removeItem('jaga_contact_done_v6');
  }
};

document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('a, button, input[type="submit"]');
  if (!el) return;
  const href = (el.getAttribute('href') || '').toLowerCase();
  const txt = (el.textContent || el.value || '').toLowerCase();
  const inContactPage = !!el.closest('#page-kontakt, #page-zamowienia');

  const isDirectLink = href.startsWith('tel:') || href.startsWith('sms:') || href.startsWith('mailto:') ||
    href.includes('wa.me') || href.includes('whatsapp') || href.includes('m.me') || href.includes('facebook.com');

  const isSubmitAction = inContactPage && (
    el.type === 'submit' ||
    el.classList.contains('btn-submit') ||
    /wyślij|wyslij|zamów|zamow|zadzwoń|zadzwon|napisz|whatsapp|messenger/i.test(txt)
  );

  if (isDirectLink || isSubmitAction) {
    window.sendContactClickBeacon();
  }
}, true);

// === NIEZAWODNY LICZNIK KONTAKTU V7 (WSZYSTKIE PRZYCISKI KONTAKTOWE + TEST) ===
window.recordAdminContact = async function(forceTest) {
  if (!forceTest && typeof window.isOwnerDeviceExcluded === 'function' && window.isOwnerDeviceExcluded()) return;
  const now = Date.now();
  if (!forceTest && window._lastContactHit && (now - window._lastContactHit) < 4000) return;
  window._lastContactHit = now;

  try {
    if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') {
      const { data, error } = await sb.rpc('inc_contact_click');
      if (!error) return { ok: true, val: data };
      return { ok: false, msg: error.message };
    }
    return { ok: false, msg: 'Brak obiektu sb' };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

window.testContactRpcNow = async function() {
  const res = await window.recordAdminContact(true);
  if (res && res.ok) {
    await window.loadAdminStats();
    alert('Połączenie z bazą działa! Nowa wartość licznika kontaktu: ' + res.val + '\n(Możesz teraz kliknąć "Wyzeruj kontakt", aby wrócić do 0).');
  } else {
    alert('Błąd zapisu kontaktu w bazie Supabase:\n' + (res?.msg || 'Nieznany błąd'));
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('a, button, input[type="submit"]');
  if (!el) return;
  if (el.closest('#page-admin')) return;

  const href = (el.getAttribute('href') || '').toLowerCase();
  const oc = (el.getAttribute('onclick') || '').toLowerCase();
  const txt = (el.textContent || el.value || '').toLowerCase();
  const inContactSection = !!el.closest('#page-kontakt, #page-zamowienia');

  const isDirectChannel =
    href.startsWith('tel:') ||
    href.startsWith('sms:') ||
    href.startsWith('mailto:') ||
    href.includes('wa.me') ||
    href.includes('whatsapp') ||
    href.includes('m.me') ||
    href.includes('facebook.com') ||
    oc.includes('tel:') ||
    oc.includes('mailto:');

  const isContactButton = inContactSection && (
    el.tagName === 'BUTTON' ||
    el.type === 'submit' ||
    el.classList.contains('btn-card-gold') ||
    /wyślij|wyslij|zamów|zamow|zadzwoń|zadzwon|napisz|kontakt/i.test(txt)
  );

  if (isDirectChannel || isContactButton) {
    window.recordAdminContact(false);
  }
}, true);

const _origLoadAdminStatsV7 = window.loadAdminStats;
window.loadAdminStats = async function() {
  await _origLoadAdminStatsV7();
  const box = document.getElementById('admStatsBox');
  if (box && !document.getElementById('btnTestContactRpc')) {
    box.insertAdjacentHTML('beforeend',
      '<button type="button" id="btnTestContactRpc" onclick="testContactRpcNow()" style="margin-top:8px;width:100%;padding:9px;border-radius:8px;background:rgba(212,175,55,0.1);border:1px dashed #C59B48;color:#d4af37;font-size:12px;font-weight:700;cursor:pointer;">🧪 Testuj połączenie licznika kontaktu (+1)</button>'
    );
  }
};

// === AUTOMATYCZNE ODBLOKOWANIE STATYSTYK PO WYLOGOWANIU + DOTYK NA TELEFONIE ===
if (typeof sb !== 'undefined' && sb && sb.auth && !window._jagaAuthStatsSync) {
  window._jagaAuthStatsSync = true;
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      localStorage.setItem('jaga_owner_device', '0');
      localStorage.removeItem('jaga_adm_dev');
    } else if (event === 'SIGNED_IN' && session) {
      localStorage.setItem('jaga_owner_device', '1');
    }
  });
}

['touchstart', 'pointerdown'].forEach(evtName => {
  document.addEventListener(evtName, (e) => {
    const el = e.target.closest('a, button, input[type="submit"]');
    if (!el || el.closest('#page-admin')) return;

    const href = (el.getAttribute('href') || '').toLowerCase();
    const oc = (el.getAttribute('onclick') || '').toLowerCase();
    const txt = (el.textContent || el.value || '').toLowerCase();
    const inContactSection = !!el.closest('#page-kontakt, #page-zamowienia');

    const isDirectChannel =
      href.startsWith('tel:') ||
      href.startsWith('sms:') ||
      href.startsWith('mailto:') ||
      href.includes('wa.me') ||
      href.includes('whatsapp') ||
      href.includes('m.me') ||
      href.includes('facebook.com') ||
      oc.includes('tel:') ||
      oc.includes('mailto:');

    const isContactButton = inContactSection && (
      el.tagName === 'BUTTON' ||
      el.type === 'submit' ||
      el.classList.contains('btn-card-gold') ||
      /wyślij|wyslij|zamów|zamow|zadzwoń|zadzwon|napisz|kontakt/i.test(txt)
    );

    if (isDirectChannel || isContactButton) {
      window.recordAdminContact(false);
    }
  }, { capture: true, passive: true });
});

// === OSTATECZNY, CZYSTY MODUŁ (STATYSTYKI, MAILS, ADMIN TABS, TELEFON) ===
window.moveFooterToBottomSafe = function() {
  document.querySelectorAll('footer').forEach(ft => {
    if (ft.parentElement !== document.body) document.body.appendChild(ft);
    ft.style.setProperty('position', 'static', 'important');
    ft.style.setProperty('bottom', 'auto', 'important');
    ft.style.setProperty('width', '100%', 'important');
    ft.style.setProperty('margin-top', '20px', 'important');
  });
  document.querySelectorAll('div, p, span').forEach(el => {
    if (el.children.length === 0 && /Naciśnij ponownie Wstecz/i.test(el.textContent || '')) {
      el.style.setProperty('display', 'none', 'important');
    }
  });
};

window.syncMobileTopButtons = function() {
  window.moveFooterToBottomSafe();
  if (window.innerWidth <= 1024) {
    const admBtn = document.getElementById('nav-admin');
    const admLi = admBtn ? admBtn.closest('li') : null;
    const isAdminVisible = !!(admBtn && (
      localStorage.getItem('jaga_adm_dev') === '1' ||
      location.hash === '#admin' ||
      admBtn.style.display === 'inline-block' ||
      admBtn.style.display === 'flex'
    ));

    if (admLi) admLi.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');
    if (admBtn) admBtn.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');

    const navList = document.querySelector('header .nav-links, nav ul');
    const albLi = document.getElementById('nav-album')?.closest('li');
    if (navList) {
      navList.style.setProperty('display', 'grid', 'important');
      navList.style.setProperty('grid-template-columns', isAdminVisible ? '1fr 1fr' : '1fr', 'important');
      navList.style.setProperty('gap', '8px', 'important');
      navList.style.setProperty('width', '100%', 'important');
    }
    if (albLi) {
      albLi.style.setProperty('display', 'flex', 'important');
      albLi.style.setProperty('width', '100%', 'important');
      albLi.style.setProperty('grid-column', isAdminVisible ? 'auto' : '1 / -1', 'important');
    }
  }
};

window.ensureSingleAdminTabs = function() {
  const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
  const lockTab = document.getElementById('admTab-lock');
  if (!tabsBar || !lockTab) return;

  // Usuniecie duplikatow zakladki statystyk jesli powstaly
  const statBtns = Array.from(tabsBar.querySelectorAll('button')).filter(b => /Statystyki/i.test(b.textContent || ''));
  statBtns.slice(1).forEach(b => b.remove());

  const statDivs = document.querySelectorAll('#admTab-stats');
  for (let i = 1; i < statDivs.length; i++) statDivs[i].remove();

  // Naprawa nazwy przycisku "Ustawienia" (zeby nie bylo dwoch nazw)
  tabsBar.querySelectorAll('button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    if (oc.includes("'lock'") || oc.includes('"lock"') || /Zablokuj stron/i.test(btn.textContent || '')) {
      btn.textContent = 'Ustawienia';
      btn.setAttribute('onclick', "switchAdmTab('lock')");
    }
  });

  if (!document.getElementById('admBtn-stats')) {
    const logoutBtn = tabsBar.querySelector('button[onclick*="adminLogout"]');
    const btnHtml = '<button type="button" id="admBtn-stats" class="btn-card btn-card-outline" onclick="switchAdmTab(\'stats\')" style="cursor:pointer;">📊 Statystyki</button>';
    if (logoutBtn) logoutBtn.insertAdjacentHTML('beforebegin', btnHtml);
    else tabsBar.insertAdjacentHTML('beforeend', btnHtml);
  }

  if (!document.getElementById('admTab-stats')) {
    lockTab.insertAdjacentHTML('afterend',
      '<div id="admTab-stats" style="display:none;margin-top:18px;">' +
        '<h3 style="color:#d4af37;margin-bottom:14px;">📊 Statystyki strony Jaga-Studio Splotów</h3>' +
        '<div id="admStatsBox"></div>' +
      '</div>'
    );
  }
};

window.switchAdmTab = function(n) {
  window.ensureSingleAdminTabs();
  ['photos', 'blacklist', 'lock', 'stats'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  document.querySelectorAll('#adminPanelBox .admin-tabs button').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    const isAct = oc.includes("'" + n + "'") || oc.includes('"' + n + '"');
    btn.classList.toggle('btn-card-gold', isAct);
    btn.classList.toggle('btn-card-outline', !isAct);
    btn.style.setProperty('background-color', isAct ? '#C59B48' : 'rgba(255, 255, 255, 0.03)', 'important');
    btn.style.setProperty('color', isAct ? '#1A1614' : '#F9F6F0', 'important');
    btn.style.setProperty('border-color', '#C59B48', 'important');
  });
  if (n === 'stats' && typeof window.loadAdminStats === 'function') window.loadAdminStats();
  if (n === 'blacklist' && typeof window.loadBlacklist === 'function') window.loadBlacklist();
  if (n === 'lock') {
    if (typeof window.ensureAdminContactEditor === 'function') window.ensureAdminContactEditor();
    if (typeof window.initPromoBadgeManager === 'function') window.initPromoBadgeManager();
  }
};
window.switchAdminTab = window.switchAdmTab;
window.showAdminTab = window.switchAdmTab;

window.resetPageViewsCounter = async function() {
  if (!confirm('Czy na pewno chcesz wyzerować licznik odwiedzin strony?')) return;
  await sb.from('site_settings').update({ page_views: 0 }).eq('id', 1);
  window.loadAdminStats();
};

window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0);
  const revCount = (revs || []).length;
  const photoLikes = (typeof allPhotos !== 'undefined') ? allPhotos.reduce((s, p) => s + Number(p.likes || 0), 0) : 0;
  const revLikes = (revs || []).reduce((s, r) => s + Number(r.likes || 0), 0);
  const isExcl = window.isOwnerDeviceExcluded();

  const card = (icon, title, val, sub) =>
    '<div style="background:#1e1916;border:1px solid rgba(212,175,55,0.45);border-radius:12px;padding:18px;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">' + icon + '</div>' +
      '<div style="font-size:13px;color:#C8BFB6;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:30px;font-weight:700;color:#facc15;">' + val + '</div>' +
      '<div style="font-size:11px;color:#8a827a;margin-top:4px;">' + sub + '</div>' +
    '</div>';

  box.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:16px;">' +
      card('👁️', 'Odwiedziny strony', views, 'Unikalne sesje odwiedzających') +
      card('💬', 'Dodane opinie', revCount, 'Opublikowane komentarze') +
      card('👍', 'Łączna liczba lajków', photoLikes + revLikes, 'Zdjęcia: ' + photoLikes + ' • Opinie: ' + revLikes) +
      card('📞', 'Kontakt z Adminem', contacts, 'Telefon / SMS / e-mail / formularz') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>' +
    '<button type="button" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:11px;border-radius:8px;background:' + (isExcl ? 'rgba(21,128,61,0.22)' : 'rgba(197,155,72,0.18)') + ';border:1px solid ' + (isExcl ? '#22c55e' : '#C59B48') + ';color:' + (isExcl ? '#4ade80' : '#facc15') + ';font-size:13px;font-weight:700;cursor:pointer;">📱 ' + (isExcl ? 'Jesteś wykluczony ze statystyk' : 'Uczestniczysz w statystykach') + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
      '<button type="button" onclick="resetPageViewsCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj odwiedziny</button>' +
      '<button type="button" onclick="resetContactCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj kontakt</button>' +
    '</div>' +
    '<button type="button" id="btnTestContactRpc" onclick="testContactRpcNow()" style="margin-top:8px;width:100%;padding:9px;border-radius:8px;background:rgba(212,175,55,0.1);border:1px dashed #C59B48;color:#d4af37;font-size:12px;font-weight:700;cursor:pointer;">🧪 Testuj połączenie licznika kontaktu (+1)</button>';
};

window.addEventListener('DOMContentLoaded', () => {
  window.syncMobileTopButtons();
  window.ensureSingleAdminTabs();
});
window.addEventListener('load', () => {
  window.syncMobileTopButtons();
  window.ensureSingleAdminTabs();
});
setInterval(() => {
  window.syncMobileTopButtons();
  window.ensureSingleAdminTabs();
}, 400);

// === STOPKA ZAWSZE NA SAMYM SPODZIE STRONY (NIGDY NA PRZYCISKACH) ===
window.pinFooterToBottom = function() {
  const ft = document.querySelector('footer');
  if (!ft) return;
  if (ft.parentElement !== document.body) {
    document.body.appendChild(ft);
  }
  document.body.style.setProperty('display', 'flex', 'important');
  document.body.style.setProperty('flex-direction', 'column', 'important');
  document.body.style.setProperty('min-height', '100vh', 'important');

  ft.style.setProperty('position', 'static', 'important');
  ft.style.setProperty('inset', 'auto', 'important');
  ft.style.setProperty('margin-top', 'auto', 'important');
  ft.style.setProperty('width', '100%', 'important');
  ft.style.setProperty('flex-shrink', '0', 'important');
  ft.style.setProperty('z-index', '1', 'important');

  if (window.innerWidth <= 1024) {
    ['#page-home', '.home-card-wrapper', '.business-card', '.card-top-grid', '.card-left-col'].forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        if (el.id === 'page-home' && !el.classList.contains('active')) return;
        el.style.setProperty('height', 'auto', 'important');
        el.style.setProperty('max-height', 'none', 'important');
        el.style.setProperty('overflow', 'visible', 'important');
      });
    });
  }
};

window.addEventListener('DOMContentLoaded', window.pinFooterToBottom);
window.addEventListener('load', window.pinFooterToBottom);
window.addEventListener('resize', window.pinFooterToBottom);
setInterval(window.pinFooterToBottom, 350);

// === PRZENIESIENIE PASKA © 2026 NA SAM DÓŁ STRONY + USUNIĘCIE "ZOBACZ ALBUM SPLOTÓW" ===
window.fixBottomBarAndRemoveAlbumBtn = function() {
  // 1. Usuniecie przycisku "Zobacz Album Splotów" ze strony glownej
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    if (/Zobacz Album/i.test(el.textContent || '')) {
      el.remove();
    }
  });

  // 2. Znalezienie elementu z napisem "© 2026" lub "Jaga-Studio Splotów • 58-260" i przeniesienie go na sam dol strony
  document.querySelectorAll('footer, .card-footer-info, div, p').forEach(el => {
    const txt = (el.textContent || '').trim();
    if (el.children.length <= 4 && txt.startsWith('©') && /Jaga-Studio Splot/i.test(txt)) {
      if (el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
      el.style.setProperty('position', 'static', 'important');
      el.style.setProperty('inset', 'auto', 'important');
      el.style.setProperty('width', '100%', 'important');
      el.style.setProperty('margin-top', '24px', 'important');
      el.style.setProperty('background', '#120F0E', 'important');
      el.style.setProperty('color', '#C8BFB6', 'important');
      el.style.setProperty('text-align', 'center', 'important');
      el.style.setProperty('padding', '18px 14px', 'important');
      el.style.setProperty('border-top', '1px solid rgba(197,155,72,0.35)', 'important');
      el.style.setProperty('box-sizing', 'border-box', 'important');
      el.style.setProperty('display', 'block', 'important');
    }
  });
};

window.addEventListener('DOMContentLoaded', window.fixBottomBarAndRemoveAlbumBtn);
window.addEventListener('load', window.fixBottomBarAndRemoveAlbumBtn);
setInterval(window.fixBottomBarAndRemoveAlbumBtn, 300);

// === DEFINITYWNE PRZENIESIENIE STOPKI NA SAM DÓŁ I USUNIĘCIE CZARNYCH PASKÓW ZE ŚRODKA ===
window.finalCleanLayout = function() {
  // 1. Usun "Zobacz Album Splotow" ze strony glownej
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    if (/Zobacz Album/i.test(el.textContent || '')) el.remove();
  });

  // 2. Ukryj ewentualne powiadomienia "Wstecz" wiszace na srodku
  document.querySelectorAll('div, p, span').forEach(el => {
    if (el.children.length === 0 && /Naciśnij ponownie Wstecz/i.test(el.textContent || '')) {
      el.remove();
    }
  });

  // 3. Zbierz wszystkie stopki © 2026, zostaw jedna na samym koncu body
  const footers = Array.from(document.querySelectorAll('footer, .card-footer-info, div')).filter(el => {
    const t = (el.textContent || '').trim();
    return el.children.length <= 4 && t.startsWith('©') && /Jaga-Studio Splot/i.test(t);
  });

  if (footers.length > 0) {
    const mainFt = footers[0];
    for (let i = 1; i < footers.length; i++) footers[i].remove();
    if (mainFt.parentElement !== document.body) document.body.appendChild(mainFt);
    mainFt.style.cssText = 'position:static !important; inset:auto !important; width:100% !important; margin-top:24px !important; background:#120F0E !important; color:#C8BFB6 !important; text-align:center !important; padding:18px 14px !important; border-top:1px solid rgba(197,155,72,0.35) !important; box-sizing:border-box !important; display:block !important;';
  }
};

window.addEventListener('DOMContentLoaded', window.finalCleanLayout);
window.addEventListener('load', window.finalCleanLayout);
setInterval(window.finalCleanLayout, 300);

// === LIKWIDACJA CZARNEJ STOPKI + 2 RZĘDY W ZŁOTEJ RAMCE ===
window.killFooterAndFixBadge = function() {
  // 1. Calkowita likwidacja stopki (footer) i czarnych paskow z © 2026 oraz Wstecz
  document.querySelectorAll('footer').forEach(el => el.remove());
  document.querySelectorAll('div, p, span, section').forEach(el => {
    const t = (el.textContent || '').trim();
    if (el.children.length <= 4 && (
      (t.startsWith('©') && /Jaga-Studio Splot/i.test(t)) ||
      /Naciśnij ponownie Wstecz/i.test(t)
    )) {
      el.remove();
    }
  });

  // 2. Zlota ramka: gdy domyslny napis (bez .promo-pulse) -> zawijanie na 2 rzedy
  const badge = document.querySelector('#page-home .badge, .business-card .badge');
  if (badge) {
    if (!badge.classList.contains('promo-pulse')) {
      badge.style.setProperty('white-space', 'normal', 'important');
      badge.style.setProperty('line-height', '1.35', 'important');
      badge.style.setProperty('text-align', 'center', 'important');
      badge.style.setProperty('width', 'fit-content', 'important');
      badge.style.setProperty('max-width', '100%', 'important');
      badge.innerHTML = '58-260 BIELAWA, DOLNOŚLĄSKIE<br>WYSYŁKA CAŁA POLSKA';
    } else {
      badge.style.setProperty('white-space', 'nowrap', 'important');
      badge.style.setProperty('max-width', '100%', 'important');
      badge.style.setProperty('overflow', 'hidden', 'important');
    }
  }

  // 3. Usuniecie przycisku "Zobacz Album Splotow"
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    if (/Zobacz Album/i.test(el.textContent || '')) el.remove();
  });
};

window.addEventListener('DOMContentLoaded', window.killFooterAndFixBadge);
window.addEventListener('load', window.killFooterAndFixBadge);
setInterval(window.killFooterAndFixBadge, 250);

// === OCHRONA POZIOMEGO MENU NA LAPTOPIE (> 1024PX) ===
window.guardDesktopNav = function() {
  if (window.innerWidth > 1024) {
    const navList = document.querySelector('header .nav-links');
    if (navList) {
      navList.style.setProperty('display', 'flex', 'important');
      navList.style.setProperty('flex-direction', 'row', 'important');
      navList.style.setProperty('width', 'auto', 'important');
    }
    const albLi = document.getElementById('nav-album')?.closest('li');
    if (albLi) {
      albLi.style.setProperty('display', 'inline-flex', 'important');
      albLi.style.setProperty('width', 'auto', 'important');
    }
  }
};
window.addEventListener('resize', window.guardDesktopNav);
setInterval(window.guardDesktopNav, 300);


// === WYMUSZENIE KRÓTKIEGO PRZYCISKU "← Wróć" I POZIOMEGO MENU W FIREFOX / EDGE ===
window.enforceCleanHeader = function() {
  document.querySelectorAll('#btnBackTop, .btn-back, button, a').forEach(el => {
    if (el.children.length === 0 && /Wróć na stronę główną/i.test(el.textContent || '')) {
      el.textContent = '← Wróć';
      el.style.setProperty('white-space', 'nowrap', 'important');
    }
  });
  const backBtn = document.getElementById('btnBackTop');
  if (backBtn) {
    backBtn.textContent = '← Wróć';
    backBtn.style.setProperty('white-space', 'nowrap', 'important');
    backBtn.style.setProperty('flex-shrink', '0', 'important');
  }
  if (window.innerWidth > 768) {
    const navList = document.querySelector('header .nav-links');
    if (navList) {
      navList.style.setProperty('display', 'flex', 'important');
      navList.style.setProperty('flex-direction', 'row', 'important');
      navList.style.setProperty('width', 'auto', 'important');
    }
    const albLi = document.getElementById('nav-album')?.closest('li');
    if (albLi) {
      albLi.style.setProperty('display', 'inline-flex', 'important');
      albLi.style.setProperty('width', 'auto', 'important');
    }
  }
};
window.addEventListener('DOMContentLoaded', window.enforceCleanHeader);
window.addEventListener('load', window.enforceCleanHeader);
setInterval(window.enforceCleanHeader, 250);

// === ZATRZYMANIE MIGANIA W FIREFOXIE (JEDNOLITY PRÓG 768PX) ===
window.syncMobileTopButtons = function() {
  if (window.innerWidth > 768) {
    const navList = document.querySelector('header .nav-links');
    if (navList) {
      navList.style.setProperty('display', 'flex', 'important');
      navList.style.setProperty('flex-direction', 'row', 'important');
      navList.style.setProperty('width', 'auto', 'important');
    }
    document.querySelectorAll('header .nav-links li').forEach(li => {
      if (li.querySelector('#nav-admin')) return;
      li.style.setProperty('display', 'inline-flex', 'important');
      li.style.setProperty('width', 'auto', 'important');
    });
    return;
  }

  const admBtn = document.getElementById('nav-admin');
  const admLi = admBtn ? admBtn.closest('li') : null;
  const isAdminVisible = !!(admBtn && (
    localStorage.getItem('jaga_adm_dev') === '1' ||
    location.hash === '#admin' ||
    admBtn.style.display === 'inline-block' ||
    admBtn.style.display === 'flex'
  ));

  if (admLi) admLi.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');
  if (admBtn) admBtn.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');

  const navList = document.querySelector('header .nav-links');
  const albLi = document.getElementById('nav-album')?.closest('li');
  if (navList) {
    navList.style.setProperty('display', 'grid', 'important');
    navList.style.setProperty('grid-template-columns', isAdminVisible ? '1fr 1fr' : '1fr', 'important');
    navList.style.setProperty('gap', '8px', 'important');
    navList.style.setProperty('width', '100%', 'important');
  }
  if (albLi) {
    albLi.style.setProperty('display', 'flex', 'important');
    albLi.style.setProperty('width', '100%', 'important');
    albLi.style.setProperty('grid-column', isAdminVisible ? 'auto' : '1 / -1', 'important');
  }
};
