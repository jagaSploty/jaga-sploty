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

window.openLightbox = function(i) {
  if (!lbList || !lbList.length) return;
  const idx = (i + lbList.length) % lbList.length;
  const url = lbList[idx];
  const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.image_url === url) : null;
  const old = document.getElementById('jagaZoomBox');
  if (old) old.remove();

  const titleTxt = ph ? ('Nr ' + (idx + 1) + ' z ' + lbList.length + ' (ID ' + ph.photo_number + ') • ' + ph.album_name) : '';
  const descTxt = (ph && ph.description && ph.description.trim())
    ? ph.description.replace(/</g, '&lt;')
    : '<span style="color:#8a827a;font-style:italic;">Brak opisu</span>';

  const box = document.createElement('div');
  box.id = 'jagaZoomBox';
  box.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;background:#0a0908;z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;';
  box.innerHTML =
    '<div id="jagaZoomStage" style="flex:1;min-height:0;width:100%;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#0a0908;touch-action:none;cursor:zoom-out;">' +
      '<img id="jagaZoomImg" draggable="false" style="max-width:96%;max-height:96%;object-fit:contain;transform-origin:center center;touch-action:none;pointer-events:none;">' +
    '</div>' +
    '<div id="jagaZoomLegend" style="flex-shrink:0;background:#1e1916;border-top:2px solid #d4af37;padding:12px 16px;color:#eee;z-index:10;">' +
      '<div style="max-width:860px;margin:0 auto;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">' +
          '<strong style="color:#d4af37;font-size:14px;">' + titleTxt + '</strong>' +
          '<button type="button" id="jagaZoomCloseBtn" style="background:#d4af37;color:#141110;border:none;border-radius:8px;padding:7px 14px;font-weight:700;font-size:13px;cursor:pointer;flex-shrink:0;">✕ Zamknij</button>' +
        '</div>' +
        '<div style="font-size:14px;line-height:1.4;max-height:16vh;overflow-y:auto;color:#f5f0ea;">' + descTxt + '</div>' +
      '</div>' +
    '</div>';

  document.body.appendChild(box);
  const img = document.getElementById('jagaZoomImg');
  img.src = url;
  window._zState = { scale: 1, x: 0, y: 0, startDist: 0, startScale: 1, startX: 0, startY: 0, moved: false, downTime: 0, dragging: false };
  document.getElementById('jagaZoomCloseBtn').onclick = window.closeJagaFeed;
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
};

window.closeJagaFeed = function() {
  const b = document.getElementById('jagaZoomBox');
  if (b) b.remove();
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
};

(function() {
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const renderImg = () => {
    const img = document.getElementById('jagaZoomImg'), s = window._zState;
    if (img && s) img.style.transform = 'translate3d(' + s.x + 'px,' + s.y + 'px,0) scale(' + s.scale + ')';
  };
  window.addEventListener('touchstart', e => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length >= 2) { s.moved = true; s.startDist = dist(e.touches); s.startScale = s.scale; }
    else if (e.touches.length === 1) { s.downTime = Date.now(); s.moved = false; s.startX = e.touches[0].clientX - s.x; s.startY = e.touches[0].clientY - s.y; }
  }, { capture: true, passive: false });
  window.addEventListener('touchmove', e => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length >= 2) { s.moved = true; s.scale = Math.min(6, Math.max(1, s.startScale * (dist(e.touches) / (s.startDist || 1)))); if (s.scale <= 1.03) { s.scale = 1; s.x = 0; s.y = 0; } renderImg(); }
    else if (e.touches.length === 1 && s.scale > 1) { const nx = e.touches[0].clientX - s.startX, ny = e.touches[0].clientY - s.startY; if (Math.hypot(nx - s.x, ny - s.y) > 5) s.moved = true; s.x = nx; s.y = ny; renderImg(); }
  }, { capture: true, passive: false });
  window.addEventListener('touchend', e => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) window.closeJagaFeed();
    else if (e.touches.length === 1) { s.startX = e.touches[0].clientX - s.x; s.startY = e.touches[0].clientY - s.y; }
  }, { capture: true, passive: false });
  window.addEventListener('wheel', e => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    s.scale = Math.min(6, Math.max(1, s.scale + (e.deltaY < 0 ? 0.35 : -0.35)));
    if (s.scale === 1) { s.x = 0; s.y = 0; }
    renderImg();
  }, { capture: true, passive: false });
  window.addEventListener('mousedown', e => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    const s = window._zState; s.dragging = true; s.moved = false; s.startX = e.clientX - s.x; s.startY = e.clientY - s.y;
  }, true);
  window.addEventListener('mousemove', e => {
    const s = window._zState; if (!s || !s.dragging || s.scale <= 1) return;
    const nx = e.clientX - s.startX, ny = e.clientY - s.startY;
    if (Math.hypot(nx - s.x, ny - s.y) > 4) s.moved = true;
    s.x = nx; s.y = ny; renderImg();
  }, true);
  window.addEventListener('mouseup', e => {
    const s = window._zState; if (!s || !s.dragging) return;
    s.dragging = false; if (!s.moved && e.target.closest('#jagaZoomStage')) window.closeJagaFeed();
  }, true);
})();

if (typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => {
    for (let r of regs) r.unregister();
  });
}
if ('caches' in window) {
  caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
}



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
