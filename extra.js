window.currentAlbum = 'Ogólny';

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
  const formHtml = '<div id="revFormBox" style="display:none;background:#241F1C;border:1px solid #C59B48;border-radius:12px;padding:22px;margin-bottom:24px;color:#F9F6F0;"><h3 id="revFormTitle" style="font-family:var(--font-serif);color:#C59B48;margin-bottom:14px;">Dodaj swoją opinię</h3><input type="text" id="revAuthor" placeholder="Twoje imię" maxlength="50" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:10px;">' + starsPick + '<textarea id="revText" rows="3" placeholder="Napisz kilka słów o swojej fryzurze i wizycie..." maxlength="800" style="width:100%;padding:11px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;margin-bottom:6px;font-family:inherit;"></textarea><div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" onclick="document.getElementById(\'revText\')?.blur()" style="background:rgba(197,155,72,0.16);border:1px solid #C59B48;color:#C59B48;border-radius:6px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;">⌨️ Schowaj klawiaturę</button></div>' + photoPick + '<div style="display:flex;gap:10px;"><button type="button" id="btnSendReview" onclick="submitReview()" class="btn-card btn-card-gold" style="flex:1;justify-content:center;cursor:pointer;">Opublikuj opinię</button><button type="button" onclick="document.getElementById(\'revFormBox\').style.display=\'none\'" class="btn-card btn-card-outline" style="cursor:pointer;">Anuluj</button></div></div>';

  const cardsHtml = list.length ? list.map(r => {
    const isMine = myIds.includes(r.id);
    const isLiked = likedRevs.includes(r.id);
    const stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
    const dt = new Date(r.created_at).toLocaleDateString('pl-PL');
    const mineBadge = isMine ? ' <span style="background:#C59B48;color:#141110;font-size:11px;padding:2px 7px;border-radius:4px;margin-left:6px;font-weight:700;">Twoja opinia</span>' : '';
    const photoHtml = r.photo_url ? '<div style="margin:8px 0 10px;"><img src="' + r.photo_url + '" onclick="window.open(\'' + r.photo_url + '\',\'_blank\')" style="max-width:220px;max-height:220px;border-radius:8px;border:1px solid rgba(197,155,72,0.5);object-fit:cover;cursor:zoom-in;display:block;"></div>' : '';
    const thread = parseReviewThread(r.admin_reply);
    const threadHtml = thread.length ? '<div style="margin:8px 0 10px 0;">' + thread.map((m, mIdx) => '<div style="margin-left:' + (Math.min(mIdx + 1, 5) * 16) + 'px;background:' + (m.role==='admin'?'#F9F6F0':'#EFE9DF') + ';border-left:3px solid ' + (m.role==='admin'?'#C59B48':'#78716C') + ';border-radius:6px;padding:8px 12px;margin-top:6px;font-size:0.88rem;color:#241C18;"><strong>' + (m.role==='admin'?'💬 Jaga-Studio Splotów':'↩️ ' + String(m.author||r.author_name).replace(/</g,'&lt;')) + '</strong> <span style="color:#888;font-size:0.78rem;">' + (m.date||'') + '</span>' + window.renderReplyLikeBtn(r.id, mIdx, m.likes) + '<div style="white-space:pre-line;margin-top:2px;">' + String(m.text||'').replace(/</g,'&lt;') + '</div></div>').join('') + '</div>' : '';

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
  const { error: revDelErr } = await sb.from('reviews').delete().eq('id', id); if (revDelErr) return alert('Błąd usuwania opinii: ' + revDelErr.message);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  await loadReviews();
};

window.deletePublicReview = async function(id) {
  if (!confirm('Czy na pewno usunąć tę opinię?')) return;
  const { error: revDelErr } = await sb.from('reviews').delete().eq('id', id); if (revDelErr) return alert('Błąd usuwania opinii: ' + revDelErr.message);
  await loadReviews();
};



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
  return window.openJagaInstantInput('Edytuj odpowiedź administratora:', item.text || '', false, async (nextTxt) => { item.text = nextTxt; const serialized = JSON.stringify(thread); const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId); if (error) return alert('Błąd zapisu: ' + error.message); rev.admin_reply = serialized; loadReviews(); });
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






window.DEFAULT_LOCK_MSG = 'Przerwa techniczna. Zapraszamy wkrótce lub do kontaktu telefonicznego: +48 664 771 539.';
window.ACTIVE_SITE_MSG = 'Strona Czynna Dla Klientów';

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

// === JEDEN, CZYSTY MODUŁ KOŃCOWY (STATYSTYKI, BANY, MAILS, ULUBIONE, TELEFON) ===
window.isRealTouchPhone = function() {
  return window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024;
};

window.cleanHeaderAndLayout = function() {
  document.querySelectorAll('footer').forEach(el => el.remove());
  document.querySelectorAll('div, p, span').forEach(el => {
    // zachowaj toast Wstecz
  });
  document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
    if (/Zobacz Album/i.test(el.textContent || '')) el.remove();
  });

  const backBtn = document.getElementById('btnBackTop');
  if (backBtn && /Wróć na stronę główną/i.test(backBtn.textContent || '')) {
    backBtn.textContent = '← Wróć';
  }

  const badge = document.querySelector('#page-home .badge, .business-card .badge');
  if (badge && !badge.classList.contains('promo-pulse')) {
    badge.style.setProperty('white-space', 'normal', 'important');
    badge.style.setProperty('line-height', '1.35', 'important');
    badge.style.setProperty('text-align', 'center', 'important');
    badge.innerHTML = '58-260 BIELAWA, DOLNOŚLĄSKIE<br>WYSYŁKA CAŁA POLSKA';
  }

  const navList = document.querySelector('header .nav-links');
  if (!navList) return;

  if (!window.isRealTouchPhone()) {
    navList.style.setProperty('display', 'flex', 'important');
    navList.style.setProperty('flex-direction', 'row', 'important');
    navList.style.setProperty('flex-wrap', 'wrap', 'important');
    navList.style.setProperty('width', 'auto', 'important');
    navList.querySelectorAll('li').forEach(li => {
      if (li.querySelector('#nav-admin')) return;
      li.style.setProperty('display', 'inline-flex', 'important');
      li.style.setProperty('width', 'auto', 'important');
    });
    return;
  }

  const admBtn = document.getElementById('nav-admin');
  const admLi = admBtn ? admBtn.closest('li') : null;
  const isAdminVisible = !!(admBtn && (
    false ||
    window._jagaAdminUnlockedInTab ||
    admBtn.style.display === 'inline-block' ||
    admBtn.style.display === 'flex'
  ));
  if (admLi) admLi.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');
  if (admBtn) admBtn.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');

  const albLi = document.getElementById('nav-album')?.closest('li');
  navList.style.setProperty('display', 'grid', 'important');
  navList.style.setProperty('grid-template-columns', isAdminVisible ? '1fr 1fr' : '1fr', 'important');
  navList.style.setProperty('gap', '8px', 'important');
  navList.style.setProperty('width', '100%', 'important');
  if (albLi) {
    albLi.style.setProperty('display', 'flex', 'important');
    albLi.style.setProperty('width', '100%', 'important');
    albLi.style.setProperty('grid-column', isAdminVisible ? 'auto' : '1 / -1', 'important');
  }
};

window.isOwnerDeviceExcluded = function() {
  if (localStorage.getItem('jaga_owner_device') === '0') return false;
  if (localStorage.getItem('jaga_owner_device') === '1') return true;
  if (false) return true;
  if (Object.keys(localStorage).some(k => k.includes('auth-token') || k.startsWith('sb-'))) return true;
  return false;
};

window.toggleOwnerDeviceExclude = function() {
  const cur = window.isOwnerDeviceExcluded();
  localStorage.setItem('jaga_owner_device', cur ? '0' : '1');
  alert(cur ? 'Uczestniczysz w statystykach' : 'Jesteś wykluczony ze statystyk');
  window.loadAdminStats();
};

window.resetPageViewsCounter = async function() {
  if (!confirm('Czy na pewno chcesz wyzerować licznik odwiedzin strony?')) return;
  await sb.from('site_settings').update({ page_views: 0 }).eq('id', 1);
  window.loadAdminStats();
};

window.recordAdminContact = async function(forceTest) {
  if (!forceTest && window.isOwnerDeviceExcluded()) return;
  const now = Date.now();
  if (!forceTest && window._lastContactHit && (now - window._lastContactHit) < 4000) return;
  window._lastContactHit = now;
  try {
    const { data, error } = await sb.rpc('inc_contact_click');
    return error ? { ok: false, msg: error.message } : { ok: true, val: data };
  } catch (e) {
    return { ok: false, msg: String(e) };
  }
};

window.testContactRpcNow = async function() {
  const res = await window.recordAdminContact(true);
  if (res && res.ok) {
    await window.loadAdminStats();
    alert('Połączenie z bazą działa! Nowa wartość licznika kontaktu: ' + res.val);
  } else {
    alert('Błąd zapisu kontaktu: ' + (res?.msg || 'Nieznany błąd'));
  }
};

window.loadAdminStats = async function() {
  const box = document.getElementById('admStatsBox');
  if (!box || typeof sb === 'undefined') return;
  box.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Ładowanie statystyk...</p>';
  const { data: st } = await sb.from('site_settings').select('page_views, contact_clicks, site_likes').eq('id', 1).maybeSingle();
  const { data: revs } = await sb.from('reviews').select('id, likes, is_spam').eq('is_spam', false);
  const views = Number(st?.page_views || 0);
  const contacts = Number(st?.contact_clicks || 0); const siteLikes = Number(st?.site_likes || 0);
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
      card('📞', 'Kontakt z Adminem', contacts, 'Telefon / SMS / e-mail / formularz') + card('❤️', 'Polubienia aplikacji', siteLikes, 'Kliknięcia Polub na wizytówce') +
    '</div>' +
    '<button type="button" onclick="loadAdminStats()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">🔄 Odśwież statystyki</button>' +
    '<button type="button" onclick="toggleOwnerDeviceExclude()" style="margin-top:8px;width:100%;padding:11px;border-radius:8px;background:' + (isExcl ? 'rgba(21,128,61,0.22)' : 'rgba(197,155,72,0.18)') + ';border:1px solid ' + (isExcl ? '#22c55e' : '#C59B48') + ';color:' + (isExcl ? '#4ade80' : '#facc15') + ';font-size:13px;font-weight:700;cursor:pointer;">📱 ' + (isExcl ? 'Jesteś wykluczony ze statystyk' : 'Uczestniczysz w statystykach') + '</button>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">' +
      '<button type="button" onclick="resetPageViewsCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj odwiedziny</button>' +
      '<button type="button" onclick="resetContactCounter()" style="padding:10px;border-radius:8px;background:transparent;border:1px solid #7f1d1d;color:#f87171;font-size:13px;font-weight:700;cursor:pointer;">🗑️ Wyzeruj kontakt</button>' +
    '</div>' +
    '<button type="button" onclick="testContactRpcNow()" style="margin-top:8px;width:100%;padding:9px;border-radius:8px;background:rgba(212,175,55,0.1);border:1px dashed #C59B48;color:#d4af37;font-size:12px;font-weight:700;cursor:pointer;">🧪 Testuj połączenie licznika kontaktu (+1)</button>';
};

window.addBan = window.addManualBan;
window.addEventListener('DOMContentLoaded', window.cleanHeaderAndLayout);
window.addEventListener('load', window.cleanHeaderAndLayout);
window.addEventListener('resize', window.cleanHeaderAndLayout);

// === KOMPLETNA ZAKŁADKA USTAWIENIA + JEDEN PRZYCISK USTAWIENIA ===
window.buildFullSettingsTab = async function() {
  const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
  if (tabsBar) {
    let seenSettings = false;
    tabsBar.querySelectorAll('button').forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      const txt = (btn.textContent || '').trim();
      if (oc.includes("'lock'") || oc.includes('"lock"') || /^Ustawienia$/i.test(txt) || /Zablokuj stron/i.test(txt)) {
        if (seenSettings) {
          btn.remove();
        } else {
          seenSettings = true;
          btn.textContent = 'Ustawienia';
          btn.setAttribute('onclick', "switchAdmTab('lock')");
        }
      }
    });
  }

  window.ensureAdminOfferTab?.();
  const lockTab = document.getElementById('admTab-lock');
  if (!lockTab) return;

  if (!document.getElementById('admPhoneInput')) {
    lockTab.insertAdjacentHTML('afterbegin',
      '<div id="admContactEditorBox" style="margin-bottom:20px;">' +
        '<h3 style="color:#d4af37;margin-bottom:12px;">📞 Dane kontaktowe studia (Telefon i E-mail)</h3>' +
        '<div class="form-group"><label>Numer telefonu:</label><input type="text" id="admPhoneInput" placeholder="+48 664 771 539"></div>' +
        '<div class="form-group"><label>Adres e-mail:</label><input type="email" id="admEmailInput" placeholder="agnieszka.afro.loki@onet.pl"></div>' +
        '<button type="button" onclick="saveContactSettings()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">💾 Zapisz dane kontaktowe</button>' +
        '<hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;">' +
      '</div>'
    );
  }

  if (!document.getElementById('btnTestAdmEmail')) {
    lockTab.insertAdjacentHTML('beforeend',
      '<hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;">' +
      '<h3 style="color:#d4af37;margin-bottom:10px;">✉️ Powiadomienia e-mail o opiniach</h3>' +
      '<button type="button" id="btnTestAdmEmail" onclick="testAdminEmailNotification()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;">✉️ Wyślij testowego maila teraz</button>'
    );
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

window.testAdminEmailNotification = async function() {
  const btn = document.getElementById('btnTestAdmEmail');
  if (btn) { btn.disabled = true; btn.innerText = 'Wysyłanie testu...'; }
  try {
    const adminEmail = document.getElementById('admEmailInput')?.value.trim() || 'agnieszka.afro.loki@onet.pl';
    const endpoint = ['https://formsubmit.co', 'ajax', adminEmail].join('/');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: 'Jaga-Studio Splotow: Test powiadomien',
        _template: 'box',
        _captcha: 'false',
        name: 'Jaga-Studio Admin',
        message: 'Testowa wiadomość z zakładki Ustawienia Jaga-Studio Splotów.'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      alert('Wysłano test na: ' + adminEmail + '\nOdpowiedź: ' + (data.message || 'OK'));
    } else {
      alert('Błąd wysyłki na ' + adminEmail + ': ' + (data.message || res.status));
    }
  } catch (e) {
    alert('Błąd połączenia: ' + String(e));
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = '✉️ Wyślij testowego maila teraz'; }
  }
};

const _origSwitchAdmTabClean = window.switchAdmTab;
window.switchAdmTab = function(n) {
  if (typeof _origSwitchAdmTabClean === 'function') _origSwitchAdmTabClean(n);
  window.buildFullSettingsTab();
};

window.addEventListener('load', () => { setTimeout(window.buildFullSettingsTab, 300); });



// === PRZYWRÓCENIE: BANOWANIE (IP+ID), KWARANTANNA, ODWIEDZINY I KONTAKT ===
window.getJagaClientId = function() {
  let cid = localStorage.getItem('jaga_client_id');
  if (!cid) {
    cid = 'KL-' + Math.random().toString(36).slice(2, 7).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('jaga_client_id', cid);
  }
  return cid;
};

window.getJagaClientIp = async function() {
  if (window._cachedJagaIp) return window._cachedJagaIp;
  try {
    const r = await fetch('https://ipify.org' + '?format=json');
    if (r.ok) { const d = await r.json(); if (d && d.ip) { window._cachedJagaIp = d.ip; return d.ip; } }
  } catch (e) {}
  return '';
};

window.checkClientBanStatus = async function() {
  if (typeof sb === 'undefined') return false;
  const { data: sess } = await sb.auth.getSession();
  if (sess && sess.session) return false;
  const cid = window.getJagaClientId();
  const cip = await window.getJagaClientIp();
  const checks = cip ? [cid, cip] : [cid];
  const { data } = await sb.from('blacklist').select('id').in('ip_or_id', checks).limit(1);
  if (data && data.length > 0) {
    const ov = document.getElementById('siteLockOverlay');
    const txt = document.getElementById('siteLockText');
    if (ov && txt) {
      txt.innerText = 'Twój dostęp do strony został zablokowany przez Administratora.';
      ov.classList.add('active');
    }
    return true;
  }
  return false;
};

window.publishReviewBack = async function(revId) {
  await sb.from('reviews').update({ is_spam: false }).eq('id', revId);
  await window.loadBlacklist();
  if (typeof window.loadReviews === 'function') await window.loadReviews();
  alert('Opinia została ponownie opublikowana!');
};
window.unspamReview = window.publishReviewBack;
window.publishReview = window.publishReviewBack;

window.loadBlacklist = async function() {
  const box = document.getElementById('blacklistContainer');
  if (!box || typeof sb === 'undefined') return;
  const { data: bans } = await sb.from('blacklist').select('*').order('id', { ascending: false });
  const { data: hiddenRevs } = await sb.from('reviews').select('*').eq('is_spam', true).order('created_at', { ascending: false });

  let html = '<h4 style="color:#d4af37;margin:12px 0 8px;">🚫 Zablokowane adresy IP i urządzenia</h4>';
  html += (!bans || !bans.length) ? '<p style="color:#8a827a;">Brak aktywnych banów.</p>' : bans.map(b =>
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:#141110;border:1px solid rgba(212,175,55,0.3);border-radius:8px;margin-bottom:8px;">' +
      '<div><strong style="color:#facc15;">' + String(b.ip_or_id || '').replace(/</g, '&lt;') + '</strong><div style="font-size:12px;color:#bbb;">' + String(b.reason || '').replace(/</g, '&lt;') + '</div></div>' +
      '<button type="button" onclick="removeBan(' + b.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;cursor:pointer;">Odblokuj</button>' +
    '</div>'
  ).join('');

  html += '<hr style="border-color:rgba(212,175,55,0.25);margin:16px 0;"><h4 style="color:#d4af37;margin:0 0 8px;">🙈 Ukryte opinie (Kwarantanna)</h4>';
  html += (!hiddenRevs || !hiddenRevs.length) ? '<p style="color:#8a827a;">Brak ukrytych opinii.</p>' : hiddenRevs.map(r =>
    '<div style="background:#141110;border:1px solid rgba(212,175,55,0.3);border-radius:8px;padding:12px;margin-bottom:8px;">' +
      '<strong style="color:#F9F6F0;">' + String(r.author_name || '').replace(/</g, '&lt;') + '</strong>' +
      '<div style="font-size:13px;color:#ccc;margin:6px 0;">' + String(r.comment || '').replace(/</g, '&lt;') + '</div>' +
      '<button type="button" onclick="publishReviewBack(' + r.id + ')" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-weight:700;cursor:pointer;">✅ Upublicznij</button>' +
    '</div>'
  ).join('');
  box.innerHTML = html;
};

window.addManualBan = async function() {
  const val = document.getElementById('banInput')?.value.trim();
  const rsn = (document.getElementById('banReason') || document.getElementById('banReasonInput'))?.value.trim() || 'Ręczna blokada Admina';
  if (!val) return alert('Wpisz IP, ID lub nazwę!');
  await sb.from('blacklist').insert({ ip_or_id: val, reason: rsn });
  document.getElementById('banInput').value = '';
  await window.loadBlacklist();
};
window.addBan = window.addManualBan;

window.banReviewAuthor = async function(revId) {
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const targets = [];
  if (rev.client_ip) targets.push(rev.client_ip);
  if (rev.client_id) targets.push(rev.client_id);
  if (!targets.length) targets.push('AUTOR:' + rev.author_name);
  const reason = prompt('Zbanować klienta "' + rev.author_name + '"? Wpisz powód:', 'Spam (' + rev.author_name + ')');
  if (reason === null) return;
  for (const t of targets) {
    await sb.from('blacklist').insert({ ip_or_id: t, reason: reason || ('Zbanowany: ' + rev.author_name) });
  }
  if (confirm('Przenieść tę opinię do Kwarantanny?')) {
    await sb.from('reviews').update({ is_spam: true }).eq('id', revId);
  }
  await window.loadBlacklist();
  if (typeof window.loadReviews === 'function') await window.loadReviews();
};

window.trackSiteStats = async function() {
  if (typeof sb === 'undefined' || window.isOwnerDeviceExcluded()) return;
  if (!sessionStorage.getItem('jaga_view_ok')) {
    const { error } = await sb.rpc('inc_page_view');
    if (!error) sessionStorage.setItem('jaga_view_ok', '1');
  }
};



window.addEventListener('load', () => {
  window.getJagaClientId();
  window.checkClientBanStatus();
  window.trackSiteStats();
});

// === PRZYWRÓCENIE: OBOWIĄZKOWE GWIAZDKI, LOADING, MAILS Z OPINII, BRAK ODPOWIEDZI DLA KLIENTA ===
window.setJagaLoading = function(show, text) {
  let ov = document.getElementById('jagaSavingOverlay');
  if (!show) { if (ov) ov.remove(); return; }
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'jagaSavingOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(14,11,10,0.72);z-index:2147483646;display:flex;align-items:center;justify-content:center;';
    ov.innerHTML = '<div style="background:#241F1C;border:1.5px solid #C59B48;color:#facc15;padding:16px 28px;border-radius:12px;font-weight:700;font-size:16px;">⏳ <span id="jagaSavingTxt">Zapisywanie...</span></div>';
    document.body.appendChild(ov);
  }
  const t = document.getElementById('jagaSavingTxt');
  if (t) t.innerText = text || 'Zapisywanie...';
};

window.setReviewStars = function(val) {
  const num = Number(val || 0);
  const inp = document.getElementById('revRating');
  if (inp) inp.value = String(num);
  document.querySelectorAll('#revStarPicker span').forEach(s => {
    const v = Number(s.getAttribute('data-v'));
    s.style.setProperty('color', (num >= 1 && v <= num) ? '#facc15' : '#57504a', 'important');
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

window.getAdminNotifyEmail = async function() {
  const inp = document.getElementById('admEmailInput');
  if (inp && inp.value && inp.value.includes('@')) return inp.value.trim();
  if (typeof sb !== 'undefined') {
    const { data } = await sb.from('site_settings').select('contact_email').eq('id', 1).maybeSingle();
    if (data && data.contact_email && data.contact_email.includes('@')) return data.contact_email.trim();
  }
  return 'agnieszka.afro.loki@onet.pl';
};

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

      const endpoint = ['https://formsubmit.co', 'ajax', adminEmail.trim()].join('/');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'Jaga-Studio Splotow: ' + actionLabel + ' (' + (info.author_name || 'Klientka') + ')',
          _template: 'box',
          _captcha: 'false',
          name: info.author_name || 'Klientka',
          message: fullMessage
        }),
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
  if (await window.checkClientBanStatus()) return alert('Twoje urządzenie lub IP zostały zablokowane.');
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
      const ext = file.name.split('.').pop() || 'jpg';
      const path = 'reviews/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
      if (upErr) throw new Error('Błąd wysyłania zdjęcia: ' + upErr.message);
      const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
      uploadedUrl = pub?.publicUrl || null;
    }

    if (editId) {
      const prevRev = (window._allReviews || []).find(x => String(x.id) === String(editId));
      const upd = { author_name: name, rating: ratingVal, comment };
      if (uploadedUrl) upd.photo_url = uploadedUrl;
      const { error } = await sb.from('reviews').update(upd).eq('id', editId);
      if (error) throw new Error(error.message);
      window._editingRevId = null;
      const pMsg = uploadedUrl ? 'Klientka dodała/zmieniła zdjęcie' : (prevRev?.photo_url ? 'Zdjęcie bez zmian' : 'Brak zdjęcia');
      window.sendReviewEmailNotification('Edytowano opinie na stronie', { author_name: name, rating: ratingVal, comment, photo_status: pMsg });
      await loadReviews();
      window.setJagaLoading(false);
      return alert('Twoja opinia została zaktualizowana!');
    }

    const myCid = window.getJagaClientId();
    const myIp = await window.getJagaClientIp();
    const { data: ins, error } = await sb.from('reviews').insert({
      author_name: name, rating: ratingVal, comment, photo_url: uploadedUrl, likes: 0, is_spam: false, client_id: myCid, client_ip: myIp
    }).select('id').single();
    if (error) throw new Error(error.message);
    if (ins && ins.id) {
      const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
      if (!myIds.includes(ins.id)) { myIds.unshift(ins.id); localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds)); }
    }
    window.sendReviewEmailNotification('Dodano nowa opinie na stronie', { author_name: name, rating: ratingVal, comment, photo_status: uploadedUrl ? 'Tak — dodano zdjęcie' : 'Brak zdjęcia' });
    await loadReviews();
    window.setJagaLoading(false);
    alert('Dziękujemy za dodanie opinii!');
  } catch (err) {
    window.setJagaLoading(false);
    alert(err.message || 'Błąd zapisu.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.deleteOwnReview = async function(id) {
  if (!confirm('Czy na pewno chcesz usunąć swoją opinię?')) return;
  const rev = (window._allReviews || []).find(x => x.id === id);
  const { error: revDelErr } = await sb.from('reviews').delete().eq('id', id); if (revDelErr) return alert('Błąd usuwania opinii: ' + revDelErr.message);
  let myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').filter(x => x !== id);
  localStorage.setItem('jaga_my_reviews', JSON.stringify(myIds));
  if (rev) {
    window.sendReviewEmailNotification('Klientka usunela swoja opinie', { author_name: rev.author_name, rating: rev.rating, comment: rev.comment, photo_status: rev.photo_url ? 'Usunięto ze zdjęciem' : 'Bez zdjęcia' });
  }
  await loadReviews();
};

const _origReviewsAdminButtons = window.loadReviews;
window.loadReviews = async function() {
  await _origReviewsAdminButtons();
  if (!window._editingRevId) window.setReviewStars(0);
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (!isAdm) {
    document.querySelectorAll('#opinieMount button[onclick*="replyToReview"]').forEach(b => b.remove());
    return;
  }
  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');
  cards.forEach((card, idx) => {
    const r = list[idx];
    if (!r || card.querySelector('.rev-ban-btn')) return;
    const rightBar = card.querySelector('div[style*="border-top:1px solid"] > div:last-child');
    if (rightBar) {
      rightBar.insertAdjacentHTML('afterbegin', '<button type="button" class="rev-ban-btn" onclick="banReviewAuthor(' + r.id + ')" style="background:#991b1b;color:#fecaca;border:1px solid #ef4444;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;">🚫 Zbanuj</button>');
    }
  });
};


// === OBSŁUGA ZAKŁADKI STATYSTYKI + ROZPOZNAWANIE LAPTOP/TELEFON DLA FIREFOX ===
window.isRealTouchPhone = function() {
  return document.documentElement.classList.contains('is-phone');
};

window.ensureAdminStatsTab = function() {
  const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
  window.ensureAdminOfferTab?.();
  const lockTab = document.getElementById('admTab-lock');
  if (tabsBar && !document.getElementById('admBtn-stats')) {
    const logoutBtn = tabsBar.querySelector('button[onclick*="adminLogout"]');
    const btnHtml = '<button type="button" id="admBtn-stats" class="btn-card btn-card-outline" onclick="switchAdmTab(\'stats\')" style="cursor:pointer;">📊 Statystyki</button>';
    if (logoutBtn) logoutBtn.insertAdjacentHTML('beforebegin', btnHtml);
    else tabsBar.insertAdjacentHTML('beforeend', btnHtml);
  }
  if (lockTab && !document.getElementById('admTab-stats')) {
    lockTab.insertAdjacentHTML('afterend',
      '<div id="admTab-stats" style="display:none;margin-top:18px;">' +
        '<h3 style="color:#d4af37;margin-bottom:14px;">📊 Statystyki strony Jaga-Studio Splotów</h3>' +
        '<div id="admStatsBox"></div>' +
      '</div>'
    );
  }
};

const _origSwitchAdmTabWithStats = window.switchAdmTab;
window.switchAdmTab = function(n) {
  window.ensureAdminStatsTab(); window.ensureAdminOfferTab?.();
  ['photos', 'blacklist', 'lock', 'stats', 'offer'].forEach(t => {
    const e = document.getElementById('admTab-' + t);
    if (e) e.style.display = (t === n ? 'block' : 'none');
  });
  if (typeof window.syncAdminTabHighlight === 'function') window.syncAdminTabHighlight(n);
  if (n === 'stats' && typeof window.loadAdminStats === 'function') window.loadAdminStats();
  if (n === 'lock' && typeof window.buildFullSettingsTab === 'function') window.buildFullSettingsTab();
};

window.addEventListener('load', () => {
  window.ensureAdminStatsTab(); window.ensureAdminOfferTab?.();
  window.cleanHeaderAndLayout();
});

// === 1. ZEROWANIE KONTAKTU + PŁYNNY TEST STATYSTYK BEZ WYRZUCANIA ZE STRONY ===
window.resetContactCounter = async function() {
  if (!confirm('Czy na pewno chcesz wyzerować licznik kontaktu z Adminem?')) return;
  const { error } = await sb.from('site_settings').update({ contact_clicks: 0 }).eq('id', 1);
  if (error) return alert('Błąd zerowania kontaktu: ' + error.message);
  await window.loadAdminStats();
};

window.testContactRpcNow = async function() {
  const box = document.getElementById('admStatsBox');
  if (box) {
    box.innerHTML = '<div style="background:#1e1916;border:1px solid #C59B48;border-radius:12px;padding:28px;text-align:center;color:#facc15;font-weight:700;font-size:15px;">⏳ Testowanie połączenia z bazą i wczytywanie statystyk...</div>';
  }
  await new Promise(r => setTimeout(r, 850));
  const res = await window.recordAdminContact(true);
  await new Promise(r => setTimeout(r, 450));
  await window.loadAdminStats();
  if (!res || !res.ok) {
    alert('Błąd testu kontaktu: ' + (res?.msg || 'Nieznany błąd'));
  }
};



// === GWARANCJA MIGANIA I PRZESUWANIA ZŁOTEJ RAMKI PO ZAŁADOWANIU ===
window.applyPromoBadge = function(txt) { try { localStorage.setItem('jaga_promo_cache', (txt||'').trim()); } catch(x) {}
  const el = document.querySelector('#page-home .badge, .business-card .badge');
  if (!el) return;
  const custom = (txt && txt.trim()) ? txt.trim() : '';
  if (custom.length > 0) {
    el.classList.add('promo-pulse');
    el.style.setProperty('white-space', 'nowrap', 'important');
    el.style.setProperty('overflow', 'hidden', 'important');
    el.style.setProperty('max-width', '100%', 'important'); el.style.setProperty('padding-left', '14px', 'important'); el.style.setProperty('padding-right', '14px', 'important'); el.style.setProperty('box-sizing', 'border-box', 'important');
    el.innerHTML = '<span class="badge-scroll-inner">' + custom.replace(/</g, '&lt;') + '</span>';
  } else {
    el.classList.remove('promo-pulse');
    el.style.setProperty('white-space', 'normal', 'important');
    el.style.setProperty('line-height', '1.35', 'important');
    el.style.setProperty('text-align', 'center', 'important');
    el.innerHTML = '58-260 BIELAWA, DOLNOŚLĄSKIE<br>WYSYŁKA CAŁA POLSKA';
  }
};

// === EDYCJA NAZWY WŁASNEGO ALBUMU (OPRÓCZ SYSTEMOWEGO "OGÓLNY") ===
window.renameCustomAlbum = function(oldName) {
  if (!oldName || oldName === 'Ogólny') return alert('Album systemowy "Ogólny" nie może być edytowany.');
  window.openJagaInstantInput('Nowa nazwa dla albumu "' + oldName + '":', oldName, false, async (newNameRaw) => {
    const newName = String(newNameRaw || '').trim().replace(/\s+/g, ' ');
    if (!newName || newName === oldName) return;
    if (newName === 'Ogólny') return alert('Nazwa "Ogólny" jest zarezerwowana dla albumu systemowego.');
    const client = (typeof sb !== 'undefined' ? sb : null) || window.sb || window.supabaseClient;
    if (!client) return alert('Brak połączenia z bazą danych.');
    const { error } = await client.from('photos').update({ album_name: newName }).eq('album_name', oldName);
    if (error) return alert('Błąd zmiany nazwy albumu: ' + error.message);
    try {
      const custom = JSON.parse(localStorage.getItem('jaga_custom_albums_v1') || '[]');
      const updated = Array.from(new Set(custom.map(x => (x === oldName ? newName : x)).concat(newName)));
      localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(updated));
    } catch (e) {}
    if (typeof currentAlbum !== 'undefined' && currentAlbum === oldName) currentAlbum = newName;
    if (window._admExpandedFolders) {
      window._admExpandedFolders.delete(oldName);
      window._admExpandedFolders.add(newName);
    }
    if (typeof loadPhotos === 'function') await loadPhotos(newName);
    window.renderPhotosAndCollagesHub?.();
  });
};

window.renderCustomAlbumsManager = function() {
  const photosTab = document.getElementById('admTab-photos');
  if (!photosTab || typeof allPhotos === 'undefined') return;

  let mgr = document.getElementById('admCustomAlbumsBox');
  if (!mgr) {
    const modHeader = Array.from(photosTab.querySelectorAll('h3')).find(h => /Moderacja zdjęć/i.test(h.textContent || ''));
    const htmlBox = '<div id="admCustomAlbumsBox" style="margin:18px 0 22px;padding:14px;background:#141110;border:1px solid rgba(212,175,55,0.35);border-radius:10px;"></div>';
    if (modHeader) modHeader.insertAdjacentHTML('beforebegin', htmlBox);
    else photosTab.insertAdjacentHTML('beforeend', htmlBox);
    mgr = document.getElementById('admCustomAlbumsBox');
  }

  const customAlbums = [...new Set(allPhotos.map(p => p.album_name).filter(a => a && a !== 'Ogólny'))].sort();
  if (!customAlbums.length) {
    mgr.innerHTML = '<h4 style="color:#d4af37;margin-bottom:6px;">📁 Własne albumy</h4><p style="font-size:13px;color:#8a827a;">Brak dodatkowych albumów (dostępny jest tylko album systemowy „Ogólny”).</p>';
    return;
  }

  mgr.innerHTML =
    '<h4 style="color:#d4af37;margin-bottom:10px;">📁 Zarządzanie własnymi albumami (oprócz systemowego „Ogólny”)</h4>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
      customAlbums.map(alb => {
        const cnt = allPhotos.filter(p => p.album_name === alb).length;
        const safeArg = alb.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return '<div style="display:inline-flex;align-items:center;gap:8px;background:#241F1C;border:1px solid #C59B48;border-radius:8px;padding:7px 11px;font-size:13px;">' +
          '<span><strong>' + alb.replace(/</g, '&lt;') + '</strong> (' + cnt + ')</span>' +
          '<button type="button" onclick="renameCustomAlbum(\'' + safeArg + '\')" style="background:#C59B48;color:#141110;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">✏️ Edytuj</button>' +
          '<button type="button" onclick="deleteCustomAlbum(\'' + safeArg + '\')" style="background:#991b1b;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">🗑️ Usuń</button>' +
        '</div>';
      }).join('') +
    '</div>';
};

// === PRZYWRÓCENIE NAPISU NA PRZYCISKU BLOKADY + USUNIĘCIE DOLNYCH PRZYCISKÓW POWROTU ===
window.fixLockButtonAndBottomReturns = function() {
  // 1. Czerwony przycisk blokady w zakladce Ustawienia
  window.ensureAdminOfferTab?.();
  const lockTab = document.getElementById('admTab-lock');
  if (lockTab) {
    lockTab.querySelectorAll('button').forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      if (oc.includes('setSiteLock(true)') || oc.includes('toggleSiteLock(true)')) {
        btn.textContent = 'ZABLOKUJ STRONĘ DLA WSZYSTKICH';
      }
    });
  }

  // 2. Usuniecie wylacznie dolnych przyciskow "Powrot do wizytowki / strony glownej" (gorny #btnBackTop zostaje!)
  document.querySelectorAll('.bottom-return, .btn-return-bottom, .subpage-content a, .subpage-content button, .subpage-dark a, .subpage-dark button').forEach(el => {
    if (el.id === 'btnBackTop' || el.closest('header')) return;
    const txt = (el.textContent || '').trim();
    if (/Powrót do wizytówki|Powrót do strony głównej/i.test(txt)) {
      const wrap = el.closest('.bottom-return');
      if (wrap) wrap.remove();
      else el.remove();
    }
  });
};

window.addEventListener('DOMContentLoaded', window.fixLockButtonAndBottomReturns);
window.addEventListener('load', window.fixLockButtonAndBottomReturns);


// === GWARANCJA PRZYCISKU "OPINIE KLIENTEK" NA WIZYTÓWCE NA TELEFONIE ===
window.ensureOpinieButtonOnHome = function() {
  if (document.getElementById('homeBtnOpinie')) return;
  const locBtn = Array.from(document.querySelectorAll('#page-home .card-nav-buttons a, #page-home .card-nav-buttons button'))
    .find(el => /Lokalnie czy wysyłkowo/i.test(el.textContent || ''));
  if (locBtn) {
    locBtn.insertAdjacentHTML('afterend', '<a id="homeBtnOpinie" class="btn-card btn-card-outline" onclick="showPage(\'opinie\')" style="cursor:pointer;">Opinie Klientek <span>→</span></a>');
  }
};
window.addEventListener('DOMContentLoaded', window.ensureOpinieButtonOnHome);
window.addEventListener('load', window.ensureOpinieButtonOnHome);


// === KLIENT MOŻE ODPOWIADAĆ WYŁĄCZNIE NA ODPOWIEDŹ ADMINA (NIE SAM SOBIE) ===


const _origLoadReviewsThreadRule = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviewsThreadRule();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (isAdm) return;

  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');

  cards.forEach((card, idx) => {
    const r = list[idx];
    if (!r) return;
    const isMine = myIds.includes(r.id);
    const thread = parseReviewThread(r.admin_reply);
    const hasAdminReply = thread.some(m => m.role === 'admin');
    const actionBar = card.querySelector('div[style*="border-top:1px solid"] > div:first-child');
    if (!actionBar) return;

    actionBar.querySelectorAll('button[onclick*="replyToReview"]').forEach(b => b.remove());
    if (isMine && hasAdminReply) {
      actionBar.insertAdjacentHTML('beforeend',
        '<button type="button" onclick="replyToReview(' + r.id + ', true)" style="background:#EFE9DF;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">💬 Odpowiedz</button>'
      );
    }
  });
};

// === 1. JEDNA ODPOWIEDŹ KLIENTKI PO WPISIE ADMINA + EDYCJA/USUWANIE WŁASNEJ ODPOWIEDZI ===
window.editOwnReply = async function(revId, msgIdx) {
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  if (!myIds.includes(revId)) return;
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const thread = parseReviewThread(rev.admin_reply);
  const item = thread[msgIdx];
  if (!item || item.role !== 'client') return;

  return window.openJagaInstantInput('Edytuj swoją odpowiedź:', item.text || '', false, async (nextTxt) => { item.text = nextTxt; const serialized = JSON.stringify(thread); const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId); if (error) return alert('Błąd zapisu: ' + error.message); rev.admin_reply = serialized; await loadReviews(); });
  if (nextTxt === null || !nextTxt.trim()) return;
  item.text = nextTxt.trim();

  const serialized = JSON.stringify(thread);
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId);
  if (error) return alert('Błąd zapisu: ' + error.message);
  rev.admin_reply = serialized;

  if (typeof window.sendReviewEmailNotification === 'function') {
    window.sendReviewEmailNotification('Klientka edytowala swoja odpowiedz', {
      author_name: rev.author_name,
      rating: rev.rating,
      comment: nextTxt.trim(),
      photo_status: 'Edycja odpowiedzi w wątku'
    });
  }
  await loadReviews();
};

window.deleteOwnReply = async function(revId, msgIdx) {
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  if (!myIds.includes(revId)) return;
  if (!confirm('Czy na pewno chcesz usunąć swoją odpowiedź?')) return;
  const rev = (window._allReviews || []).find(x => x.id === revId);
  if (!rev) return;
  const thread = parseReviewThread(rev.admin_reply);
  const item = thread[msgIdx];
  if (!item || item.role !== 'client') return;

  const deletedText = item.text || '';
  thread.splice(msgIdx, 1);
  const serialized = thread.length ? JSON.stringify(thread) : null;
  const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', revId);
  if (error) return alert('Błąd usuwania: ' + error.message);
  rev.admin_reply = serialized;

  if (typeof window.sendReviewEmailNotification === 'function') {
    window.sendReviewEmailNotification('Klientka usunela swoja odpowiedz', {
      author_name: rev.author_name,
      rating: rev.rating,
      comment: deletedText,
      photo_status: 'Usunięto odpowiedź z wątku'
    });
  }
  await loadReviews();
};



const _origLoadReviewsSingleClientTurn = window.loadReviews;
window.loadReviews = async function() {
  await _origLoadReviewsSingleClientTurn();
  const { data: sess } = await sb.auth.getSession();
  const isAdm = !!(sess && sess.session);
  if (isAdm) return;

  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
  const list = window._allReviews || [];
  const cards = document.querySelectorAll('#opinieMount > div:last-child > div');

  cards.forEach((card, idx) => {
    const r = list[idx];
    if (!r) return;
    const isMine = myIds.includes(r.id);
    const thread = parseReviewThread(r.admin_reply);
    const lastMsg = thread.length ? thread[thread.length - 1] : null;
    const canClientReply = isMine && lastMsg && lastMsg.role === 'admin';

    const actionBar = card.querySelector('div[style*="border-top:1px solid"] > div:first-child');
    if (actionBar) {
      actionBar.querySelectorAll('button[onclick*="replyToReview"]').forEach(b => b.remove());
      if (canClientReply) {
        actionBar.insertAdjacentHTML('beforeend',
          '<button type="button" onclick="replyToReview(' + r.id + ', true)" style="background:#EFE9DF;color:#241C18;border:1px solid #C59B48;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">💬 Odpowiedz</button>'
        );
      }
    }

    if (isMine && thread.length) {
      const msgBoxes = card.querySelectorAll('div[style*="border-left:3px solid"]');
      msgBoxes.forEach((box, mIdx) => {
        const item = thread[mIdx];
        if (!item || item.role !== 'client' || box.querySelector('.client-msg-tools')) return;
        const header = box.querySelector('strong');
        if (header) {
          header.insertAdjacentHTML('afterend',
            '<span class="client-msg-tools" style="float:right;display:inline-flex;gap:6px;">' +
              '<button type="button" onclick="editOwnReply(' + r.id + ',' + mIdx + ')" style="background:transparent;border:none;color:#9a7328;cursor:pointer;font-size:12px;font-weight:700;" title="Edytuj odpowiedź">✏️</button>' +
              '<button type="button" onclick="deleteOwnReply(' + r.id + ',' + mIdx + ')" style="background:transparent;border:none;color:#b91c1c;cursor:pointer;font-size:12px;font-weight:700;" title="Usuń odpowiedź">🗑️</button>' +
            '</span>'
          );
        }
      });
    }
  });
};

// === STANDARDOWY ROUTER HTML5 (HASHCHANGE + PWA + LIGHTBOX) ===
(function(){
  if(window._jagaStdHashRouter) return;
  window._jagaStdHashRouter = true;

  localStorage.removeItem('jaga_adm_dev');
  window._jagaAdminUnlockedInTab = false;

  const setAdm = (s) => {
    document.documentElement.classList.toggle('jaga-adm-ok', !!s);
    const b = document.getElementById('nav-admin'), li = b?.closest('li');
    if(!b) return;
    const ph = !!window.isRealTouchPhone?.();
    b.style.setProperty('display', s ? (ph ? 'flex' : 'inline-block') : 'none', 'important');
    if(li) li.style.setProperty('display', s ? (ph ? 'flex' : 'inline-flex') : 'none', 'important');
    window.cleanHeaderAndLayout?.();
  };
  window.syncAdminNavVisibility = () => setAdm(!!window._jagaAdminUnlockedInTab || document.documentElement.classList.contains('jaga-adm-ok'));
  setAdm(false);

  const chkAdm = async () => {
    let ok = false;
    try { const { data } = await sb.auth.getSession(); ok = !!data?.session; } catch(x) {}
    setAdm(ok || window._jagaAdminUnlockedInTab);
  };
  let _taps = 0, _tTimer = null, _lastPtrTs = 0;
  const handleHeroTap = (ev) => {
    const box = ev.target.closest('#page-home .hero-image-box, .hero-image-box, #page-home img[src*="hero-sploty"]');
    if (!box) return;
    const now = Date.now();
    if (now - _lastPtrTs < 120) return;
    _lastPtrTs = now;
    _taps++;
    clearTimeout(_tTimer);
    _tTimer = setTimeout(() => { _taps = 0; }, 4500);
    if (_taps >= 5) {
      _taps = 0;
      window._jagaAdminUnlockedInTab = true;
      document.documentElement.classList.add('jaga-adm-ok');
      setAdm(true);
      window.cleanHeaderAndLayout?.();
    }
  };
  document.addEventListener('pointerdown', handleHeroTap, true);
  document.addEventListener('contextmenu', (ev) => {
    if (ev.target.closest('#page-home .hero-image-box, .hero-image-box')) ev.preventDefault();
  }, true);
  chkAdm();
  window.addEventListener('load', chkAdm);

  const norm = (id) => {
    const c = String(id || '').replace(/^#?(page-)?/, '').replace(/^admin-.+$/, 'admin').trim();
    return document.getElementById('page-' + c) ? c : 'home';
  };
  const act = () => norm(document.querySelector('.page-view.active')?.id || 'home');

  window.syncTopBackButton = function(pid) {
    const btn = document.getElementById('btnBackTop');
    if(!btn) return;
    const cur = norm(pid || act()), ph = !!window.isRealTouchPhone?.();
    if(ph || cur === 'home') {
      btn.style.setProperty('display', 'none', 'important');
      return;
    }
    btn.textContent = '← Wróć';
    if(btn.parentElement !== document.body) document.body.appendChild(btn);
    btn.style.cssText = 'display:inline-flex!important;position:fixed!important;top:86px!important;left:24px!important;z-index:1100!important;visibility:visible!important;opacity:1!important;';
  };

  const renderPage = (id) => { if (sessionStorage.getItem('jaga_force_home_after_upd') === '1') { sessionStorage.removeItem('jaga_force_home_after_upd'); id = 'home'; try { history.replaceState({ page: 'home' }, '', '#home'); } catch (e) {} }
    const k = norm(id);
    if(typeof currentPage !== 'undefined') { try { currentPage = k; } catch(x) {} }
    document.querySelectorAll('.page-view').forEach(s => s.classList.toggle('active', s.id === 'page-' + k));
    window.scrollTo(0, 0);
    window.syncTopBackButton(k);
    window.syncActiveNavLink?.(k);
    if(k === 'opinie') window.loadReviews?.();
    if(k === 'album') window.renderAlbum?.();
    if(k === 'admin') { window.ensureAdminOfferTab?.(); window.buildFullSettingsTab?.(); }
  };

  // Start z aktualnego hasha (lub 'home') bez niszczenia historii przeglądarki
  renderPage(norm(location.hash));

  window.showPage = function(id) {
    if(document.getElementById('jagaZoomOverlay')) window.closeJagaFeed?.(true);
    const t = norm(id), c = act();
    if(t === c) return;
    renderPage(t);
    const nextHash = (t === 'home') ? '#home' : ('#' + t);
    if(location.hash !== nextHash) location.hash = nextHash;
  };

  window.addEventListener('hashchange', () => {
    if(document.getElementById('jagaZoomOverlay')) window.closeJagaFeed?.(true);
    renderPage(norm(location.hash));
  });

  // Lightbox: jedyny dodatkowy wpis w historii, zamykany przez Wstecz lub X
  const oOpen = window.openLightbox;
  window.openLightbox = function(i) {
    const wasOpen = !!document.getElementById('jagaZoomOverlay');
    oOpen?.(i);
    if(!wasOpen && document.getElementById('jagaZoomOverlay')) {
      try { history.pushState({ zoom: true }, '', location.href); } catch(x) {}
    }
  };

  const oClose = window.closeJagaFeed;
  window.closeJagaFeed = function(fromPop) {
    const wasOpen = !!document.getElementById('jagaZoomOverlay');
    oClose?.();
    if(wasOpen && !fromPop && history.state?.zoom) {
      try { history.back(); } catch(x) {}
    }
  };

  

  const svg = (ok) => '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + (ok ? '#facc15' : '#8a827a') + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
  const paint = () => {
    let l = [];
    try { l = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]').map(Number); } catch(x) {}
    document.querySelectorAll('#opinieMount button[onclick*="likeReview("]').forEach(b => {
      const m = (b.getAttribute('onclick') || '').match(/likeReview\((\d+)\)/);
      if(!m) return;
      const id = Number(m[1]), r = (window._allReviews || []).find(x => Number(x.id) === id), ok = l.includes(id);
      const cnt = r ? Number(r.likes || 0) : Number((b.textContent || '').replace(/\D/g, '') || 0);
      b.setAttribute('onfocus', 'this.blur()');
      b.style.cssText = 'background:transparent!important;border:none!important;outline:none!important;box-shadow:none!important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;color:' + (ok ? '#facc15' : '#5C524B') + ';';
      b.innerHTML = svg(ok) + '<span>' + cnt + '</span>';
    });
  };
  const prev = window.loadReviews;
  window.loadReviews = async function() { await prev?.(); paint(); };
  const busy = new Set();
  window.likeReview = async function(raw) {
    const id = Number(raw);
    if(!id || busy.has(id) || typeof sb === 'undefined') return;
    const r = (window._allReviews || []).find(x => Number(x.id) === id);
    if(!r) return;
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').map(Number);
    const myCid = window.getJagaClientId?.() || '';
    if (myIds.includes(id) || (myCid && r.client_id && r.client_id === myCid)) {
      return alert('Nie możesz polubić własnej opinii.');
    }
    busy.add(id);
    try {
      let l = [];
      try { l = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]').map(Number); } catch(x) {}
      const had = l.includes(id), old = Number(r.likes || 0);
      l = had ? l.filter(x => x !== id) : [...l, id];
      localStorage.setItem('jaga_liked_reviews', JSON.stringify(l));
      r.likes = had ? Math.max(0, old - 1) : old + 1;
      paint();
      const { error } = await sb.rpc(had ? 'unlike_review' : 'like_review', { r_id: id });
      if(error) { l = had ? [...l, id] : l.filter(x => x !== id); localStorage.setItem('jaga_liked_reviews', JSON.stringify(l)); r.likes = old; paint(); }
    } finally { setTimeout(() => busy.delete(id), 300); }
  };
  const prevUn = window.unlockAdminBtn;
  window.unlockAdminBtn = function() { window._jagaAdminUnlockedInTab = true; document.documentElement.classList.add('jaga-adm-ok'); prevUn?.(); setAdm(true); };
})();

// === NAPRAWA KLAWIATURY I COFANIA W OPINIACH (TELEFON) ===
(function(){
  if (window._jagaOpinieKeyboardFix) return;
  window._jagaOpinieKeyboardFix = true;

  const hideKeyboard = () => {
    try {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    } catch (e) {}
  };

  // Zamykanie klawiatury przy przełączaniu stron i cofaniu
  window.addEventListener('hashchange', hideKeyboard, true);
  window.addEventListener('popstate', () => {
    hideKeyboard();
    const box = document.getElementById('revFormBox');
    if (box && box.style.display === 'block' && !history.state?.revForm) {
      box.style.display = 'none';
      window._editingRevId = null;
    }
  }, true);

  // Podpięcie otwierania/zamykania formularza opinii pod historię, aby Wstecz najpierw chował klawiaturę i formularz
  const origToggle = window.toggleReviewForm;
  window.toggleReviewForm = function(editId) {
    const box = document.getElementById('revFormBox');
    const wasVisible = !!(box && box.style.display === 'block');
    if (typeof origToggle === 'function') origToggle(editId);
    const isNowVisible = !!(box && box.style.display === 'block');

    if (!wasVisible && isNowVisible) {
      try { history.pushState({ revForm: true }, '', location.href); } catch (e) {}
    } else if (wasVisible && !isNowVisible) {
      hideKeyboard();
      if (history.state?.revForm) {
        
      }
    }
  };

  // Chowanie klawiatury natychmiast po kliknięciu "Opublikuj opinię" lub "Anuluj"
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#btnSendReview, #revFormBox button');
    if (btn) hideKeyboard();
  }, true);
})();

// === AKTYWNI KLIENCI NA ŻYWO (TYLKO DLA ADMINA NA WIZYTÓWCE) ===
(function(){
  if (window._jagaPresenceV21) return;
  window._jagaPresenceV21 = true;

  const initLive = async () => {
    if (typeof sb === 'undefined') return;
    const { data: sess } = await sb.auth.getSession();
    const isAdm = !!sess?.session;
    const isOwner = isAdm || !!window.isOwnerDeviceExcluded?.();
    const cid = window.getJagaClientId?.() || ('v-' + Math.random().toString(36).slice(2, 8));

    const drawLive = (cnt) => {
      let box = document.getElementById('jagaLiveVisitorsBox');
      let admNow = isAdm; try { admNow = document.documentElement.classList.contains("jaga-adm-ok") && Object.keys(localStorage).some(k => k.includes("auth-token")); } catch(x) {} if (!admNow) { box?.remove(); return; }
      const card = document.querySelector('#page-home .business-card');
      if (!card) return;
      if (!box) {
        card.insertAdjacentHTML('afterbegin',
          '<div id="jagaLiveVisitorsBox" style="align-self:flex-start;display:inline-flex;align-items:center;gap:8px;background:rgba(21,128,61,0.22);border:1px solid #22c55e;color:#4ade80;padding:6px 14px;border-radius:8px;font-size:13px;font-weight:700;margin-bottom:4px;">' +
            '<span style="width:9px;height:9px;border-radius:50%;background:#22c55e;display:inline-block;box-shadow:0 0 8px #22c55e;"></span>' +
            '<span>Klienci aktywni teraz: <strong id="jagaLiveVisitorsCount" style="color:#fff;font-size:14px;">0</strong></span>' +
          '</div>'
        );
      }
      const n = document.getElementById('jagaLiveVisitorsCount');
      if (n) n.textContent = String(cnt);
    };

    const ch = sb.channel('jaga-studio-live-users', { config: { presence: { key: cid } } });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState() || {};
      drawLive(Object.values(st).flat().filter(u => !u.is_owner).length);
    });
    ch.subscribe(async (s) => { if (s === 'SUBSCRIBED') await ch.track({ is_owner: isOwner, online_at: Date.now() }); });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLive, { once: true });
  else initLive();
})();

// === TRWAŁY LICZNIK OPINII + REJESTRATOR ODWIEDZAJĄCYCH ===
(function(){
  if (window._jagaVisitorTrackerV22) return;
  window._jagaVisitorTrackerV22 = true;

  window.getLockedClientAuthorName = async function() {
    if (typeof sb !== 'undefined') {
      try { const { data } = await sb.auth.getSession(); if (data?.session) return ''; } catch (x) {}
    }
    let s = (localStorage.getItem('jaga_saved_author_name') || '').trim();
    if (s) return s;
    const cid = window.getJagaClientId?.() || '';
    const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
    const hit = (window._allReviews || []).find(r => (cid && r.client_id === cid) || myIds.includes(r.id));
    if (hit?.author_name) { s = hit.author_name.trim(); localStorage.setItem('jaga_saved_author_name', s); return s; }
    if (cid && typeof sb !== 'undefined') {
      try {
        const { data } = await sb.from('reviews').select('author_name').eq('client_id', cid).order('created_at', { ascending: true }).limit(1);
        if (data?.[0]?.author_name) { s = data[0].author_name.trim(); localStorage.setItem('jaga_saved_author_name', s); return s; }
      } catch (x) {}
    }
    return '';
  };

  window.applyAuthorLockToForm = async function() {
    const inp = document.getElementById('revAuthor'); if (!inp) return;
    const locked = await window.getLockedClientAuthorName();
    let hint = document.getElementById('revAuthorLockHint');
    if (locked) {
      inp.value = locked; inp.readOnly = true; inp.style.opacity = '0.82'; inp.style.cursor = 'not-allowed';
      if (!hint) inp.insertAdjacentHTML('afterend', '<div id="revAuthorLockHint" style="font-size:11px;color:#C59B48;margin:-6px 0 10px 2px;">🔒 Nazwa przypisana do Twojego urządzenia</div>');
    } else {
      inp.readOnly = false; inp.style.opacity = ''; inp.style.cursor = ''; if (hint) hint.remove();
    }
  };
  const oTog = window.toggleReviewForm;
  window.toggleReviewForm = function(id) { oTog?.(id); window.applyAuthorLockToForm(); };

  window.getVisitorGeoInfo = async function() {
    if (window._jagaGeoCache) return window._jagaGeoCache;
    try {
      const r = await fetch('https://ipwho.is');
      if (r.ok) {
        const d = await r.json();
        if (d && d.success !== false && d.ip) {
          window._jagaGeoCache = { ip: d.ip, city: d.city || 'Nieznane', country: d.country || 'Nieznane' };
          window._cachedJagaIp = d.ip;
          return window._jagaGeoCache;
        }
      }
    } catch (x) {}
    const fb = await (window.getJagaClientIp?.() || '');
    window._jagaGeoCache = { ip: fb || '', city: '', country: '' };
    return window._jagaGeoCache;
  };

  window.recordVisitorActivity = async function(actionText, explicitName, isNewVisit, isContact) {
    if (typeof sb === 'undefined' || window.isOwnerDeviceExcluded?.()) return;
    try {
      const { data: sess } = await sb.auth.getSession();
      if (sess?.session) return;
      const cid = window.getJagaClientId?.() || '';
      const geo = await window.getVisitorGeoInfo();
      const key = geo.ip ? ('IP:' + geo.ip) : ('CID:' + cid);
      const savedName = explicitName || (localStorage.getItem('jaga_saved_author_name') || '').trim();
      await Promise.resolve();
    } catch (x) {}
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      const lastTs = Number(localStorage.getItem('jaga_last_visit_ts') || 0);
      if ((Date.now() - lastTs) > 60 * 1000) {
        localStorage.setItem('jaga_last_visit_ts', String(Date.now()));
        // obsługa wejścia w nowym module
      }
    }, 900);
  });

  const origLikePhoto = window.likePhoto;
  window.likePhoto = async function(id) {
    const had = JSON.parse(localStorage.getItem('jaga_likes') || '[]').includes(id);
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => x.id === id) : null;
    await origLikePhoto?.(id);
    if (!had && ph) window.recordVisitorActivity('👍 Zdjęcie Nr ' + ph.photo_number + ' (' + ph.album_name + ') [pid:' + ph.id + '|u:' + (ph.image_url || '') + ']');
  };

  const origLikeRev = window.likeReview;
  window.likeReview = async function(raw) {
    const id = Number(raw);
    const had = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]').map(Number).includes(id);
    const r = (window._allReviews || []).find(x => Number(x.id) === id);
    await origLikeRev?.(raw);
    if (!had && r) window.recordVisitorActivity('👍 Polubił(a) opinię od: ' + r.author_name + ' (' + (r.rating || 5) + '★)');
  };

  const oSub = window.submitReview;
  window.submitReview = async function() {
    const inp = document.getElementById('revAuthor');
    const locked = await window.getLockedClientAuthorName();
    const hasPhoto = !!(document.getElementById('revPhotoFile')?.files?.[0]);
    const isEdit = !!window._editingRevId;
    if (locked && inp) inp.value = locked;
    const finalName = (inp?.value || '').trim();
    await oSub?.();
    if (finalName) {
      if (!locked) {
        const cid = window.getJagaClientId?.() || '';
        if ((window._allReviews || []).some(r => (cid && r.client_id === cid) || r.author_name === finalName)) {
          localStorage.setItem('jaga_saved_author_name', finalName);
        }
      }
      window.recordVisitorActivity((isEdit ? 'Edytował(a) opinię jako: ' : 'Dodał(a) opinię jako: ') + finalName + (hasPhoto ? ' (+ zdjęcie)' : ''), finalName, false);
    }
  };

  const oRep = window.replyToReview;
  window.replyToReview = async function(id, isCl) {
    await oRep?.(id, isCl);
    const rev = (window._allReviews || []).find(x => x.id === id);
    if (!rev?.admin_reply) return;
    try {
      const a = JSON.parse(rev.admin_reply);
      if (Array.isArray(a) && a.length && !a[a.length - 1].ts) {
        a[a.length - 1].ts = Date.now();
        const ser = JSON.stringify(a);
        await sb.from('reviews').update({ admin_reply: ser }).eq('id', id);
        rev.admin_reply = ser;
      }
      if (isCl) window.recordVisitorActivity('Odpowiedział(a) w wątku opinii (' + rev.author_name + ')', rev.author_name, false);
    } catch (x) {}
  };

  const drawBadges = (cnt) => {
    document.querySelectorAll('.jaga-unread-pill').forEach(x => x.remove());
    if (!cnt || cnt <= 0) return;
    const pill = '<span class="jaga-unread-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + cnt + '</span>';
    document.getElementById('nav-opinie')?.insertAdjacentHTML('beforeend', pill);
    const hBtn = document.getElementById('homeBtnOpinie');
    if (hBtn) (hBtn.querySelector('span') || hBtn).insertAdjacentHTML('beforeend', pill);
  };

  window.markOpinieAsSeenInDb = async function() {
    if (typeof sb === 'undefined') return;
    const nowIso = new Date().toISOString();
    localStorage.setItem('jaga_opinie_last_seen', String(Date.now()));
    drawBadges(0);
    try {
      const { data: sess } = await sb.auth.getSession();
      if (sess?.session) await sb.from('site_settings').update({ admin_opinie_seen_at: nowIso }).eq('id', 1);
    } catch (x) {}
  };

  window.checkUnreadReviewsBadge = async function() {
    if (typeof sb === 'undefined') return;
    if (document.getElementById('page-opinie')?.classList.contains('active')) { await window.markOpinieAsSeenInDb(); return; }
    try {
      const [{ data: sess }, { data: revs }, { data: st }] = await Promise.all([
        sb.auth.getSession(),
        sb.from('reviews').select('id, created_at, admin_reply, client_id').eq('is_spam', false),
        sb.from('site_settings').select('admin_opinie_seen_at').eq('id', 1).maybeSingle()
      ]);
      const isAdm = !!sess?.session;
      let u = 0;
      if (isAdm) {
        const dbSeen = st?.admin_opinie_seen_at ? new Date(st.admin_opinie_seen_at).getTime() : 0;
        (revs || []).forEach(r => {
          const cTs = new Date(r.created_at).getTime() || 0;
          const th = window.parseReviewThread?.(r.admin_reply) || [];
          const lm = th[th.length - 1];
          if (cTs > dbSeen || (lm && lm.role === 'client' && Number(lm.ts || 0) > dbSeen)) u++;
        });
      } else {
        const seen = Number(localStorage.getItem('jaga_opinie_last_seen') || 0);
        const cid = window.getJagaClientId?.() || '', myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]');
        (revs || []).filter(r => (cid && r.client_id === cid) || myIds.includes(r.id)).forEach(r => {
          const th = window.parseReviewThread?.(r.admin_reply) || [];
          const lm = th[th.length - 1];
          if (lm && lm.role === 'admin' && (!seen || Number(lm.ts || 0) > seen)) u++;
        });
      }
      drawBadges(u);
    } catch (x) {}
  };

    const oLoad = window.loadReviews;
  window.loadReviews = async function() {
    let seenBefore = 0;
    let isAdmNow = false;
    try {
      const [{ data: sess }, { data: st }] = await Promise.all([
        sb.auth.getSession(),
        sb.from('site_settings').select('admin_opinie_seen_at').eq('id', 1).maybeSingle()
      ]);
      isAdmNow = !!sess?.session;
      seenBefore = st?.admin_opinie_seen_at ? new Date(st.admin_opinie_seen_at).getTime() : 0;
    } catch (x) {}

    await oLoad?.();

    if (isAdmNow && seenBefore > 0) {
      const mount = document.getElementById('opinieMount');
      const listWrap = mount?.querySelector('div[style*="overflow-y:auto"]');
      const list = window._allReviews || [];
      if (listWrap && list.length) {
        const cards = Array.from(listWrap.children);
        const unreadCards = [];
        cards.forEach((card, idx) => {
          const r = list[idx];
          if (!r) return;
          const cTs = new Date(r.created_at).getTime() || 0;
          const th = window.parseReviewThread?.(r.admin_reply) || [];
          const lm = th[th.length - 1];
          const isUnread = (cTs > seenBefore) || (lm && lm.role === 'client' && Number(lm.ts || 0) > seenBefore);
          if (isUnread) {
            card.style.borderLeft = '5px solid #dc2626';
            const hdr = card.querySelector('strong');
            if (hdr && !hdr.querySelector('.jaga-new-rev-tag')) {
              hdr.insertAdjacentHTML('beforeend', ' <span class="jaga-new-rev-tag" style="background:#dc2626;color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:6px;font-weight:800;">🆕 NOWE</span>');
            }
            unreadCards.push(card);
          }
        });
        unreadCards.reverse().forEach(c => listWrap.insertBefore(c, listWrap.firstChild));
      }
    }

    if (document.getElementById('page-opinie')?.classList.contains('active')) await window.markOpinieAsSeenInDb();
  };
  window.addEventListener('hashchange', window.checkUnreadReviewsBadge);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.checkUnreadReviewsBadge, { once: true });
  else window.checkUnreadReviewsBadge();
})();

// === TABELA ODWIEDZAJĄCYCH W STATYSTYKACH ===
(function(){
  if (window._jagaVisitorTableV22) return;
  window._jagaVisitorTableV22 = true;
  window._visitorSortCol = 'last_seen';
  window._visitorSortAsc = false;

  const drawVisitBadges = (cnt) => {
    document.querySelectorAll('.jaga-visit-pill').forEach(x => x.remove());
    if (!cnt || cnt <= 0) return;
    const pill = '<span class="jaga-visit-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + cnt + '</span>';
    document.getElementById('admBtn-stats')?.insertAdjacentHTML('beforeend', pill);
    document.getElementById('jagaVisitorsSubTabBtn')?.insertAdjacentHTML('beforeend', pill);
  };

  window.checkUnreadVisitsBadge = async function() {
    if (typeof sb === 'undefined') return;
    try {
      const { data: sess } = await sb.auth.getSession();
      if (!sess?.session) { drawVisitBadges(0); return; }
      const [{ data: st }, { data: logs }] = await Promise.all([
        sb.from('site_settings').select('admin_visits_seen_at').eq('id', 1).maybeSingle(),
        sb.rpc('jaga_get_visitor_logs')
      ]);
      const seenTs = st?.admin_visits_seen_at ? new Date(st.admin_visits_seen_at).getTime() : 0; window._visitsSeenTs = seenTs;
      drawVisitBadges((logs || []).filter(v => (new Date(v.last_seen).getTime() || 0) > seenTs).length);
    } catch (x) {}
  };

  window.markVisitsAsSeen = async function() {
    if (typeof sb === 'undefined') return;
    const { error } = await sb.from('site_settings').update({ admin_visits_seen_at: new Date().toISOString() }).eq('id', 1);
    if (error) return alert('Błąd: ' + error.message);
    drawVisitBadges(0);
    await window.renderVisitorsHistoryTab();
  };

  window.sortVisitorArchive = function(col) {
    if (window._visitorSortCol === col) window._visitorSortAsc = !window._visitorSortAsc;
    else { window._visitorSortCol = col; window._visitorSortAsc = (col !== 'last_seen'); }
    window.renderVisitorsHistoryTab();
  };

  const fmtDate = (iso) => {
    if (!iso) return '-';
    const dt = new Date(iso);
    return dt.toLocaleDateString('pl-PL') + ' ' + dt.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

      window.toggleVisitorRowDetails = function(trEl, lpBtn) {
    if (!trEl) return;
    const dets = Array.from(trEl.querySelectorAll('details'));
    if (!dets.length) return;
    const shouldOpen = dets.some(d => !d.open);
    dets.forEach(d => { d.open = shouldOpen; });
    if (lpBtn) {
      const num = lpBtn.getAttribute('data-lp') || '';
      lpBtn.innerHTML = num + (shouldOpen ? ' <span style="font-size:10px;">▼</span>' : ' <span style="font-size:10px;">▶</span>');
    }
  };
  window._renderVisitorRow = (v, isNew, rowIdx) => {
    const acts = Array.isArray(v.actions) ? v.actions : [];
    const photos = Array.isArray((typeof allPhotos !== 'undefined' ? allPhotos : [])) ? (typeof allPhotos !== 'undefined' ? allPhotos : []) : [];

    const revItems = [];
    const photoItems = [];
    const contactItems = [];
    const seenCut = Number(window._visitsSeenTs || 0);
    const parseActTs = (rawAt) => {
      const s = String(rawAt || '').trim();
      let m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T\s]+(\d{2}):(\d{2})(?::(\d{2}))?/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0)).getTime();
      m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
      if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6] || 0)).getTime();
      const d = Date.parse(s);
      return Number.isNaN(d) ? 0 : d;
    };

    acts.slice().reverse().forEach(a => {
      const rawTxt = String(a.txt || '');
      const cleanTxt = rawTxt.replace(/\s*\[pid:[^\]]+\]/g, '').trim();
      const timeStr = a.at ? ('<span style="color:#C59B48;">' + escHtml(a.at) + '</span> ') : '';
      const actTs = parseActTs(a.at);

      if (isNew && seenCut > 0 && (!actTs || actTs <= seenCut)) return;

      if (/zdjęcie/i.test(rawTxt)) {
        // Weryfikacja czy zdjęcie nadal istnieje i nie zostało zamienione
        const mPid = rawTxt.match(/\[pid:(\d+)\|u:([^\]]*)\]/);
        let exists = true;
        if (photos.length > 0) {
          if (mPid) {
            exists = photos.some(p => String(p.id) === mPid[1] && (!mPid[2] || p.image_url === mPid[2]));
          } else {
            const mLeg = cleanTxt.match(/Nr\s*(\d+)\s*\(([^)]+)\)/i);
            if (mLeg) exists = photos.some(p => String(p.photo_number) === mLeg[1] && p.album_name === mLeg[2].trim());
          }
        }
        if (exists) {
          const shortPhoto = cleanTxt.replace(/^👍\s*Polubił\(a\)\s*zdjęcie\s*/i, '👍 ').replace(/^👍\s*Zdjęcie\s*/i, '👍 ');
          photoItems.push('<div style="padding:2px 0;border-bottom:1px dashed rgba(255,255,255,0.08);">' + timeStr + escHtml(shortPhoto) + '</div>');
        }
      } else if (/opini|wątk/i.test(rawTxt)) {
        revItems.push('<div style="padding:2px 0;border-bottom:1px dashed rgba(255,255,255,0.08);">' + timeStr + escHtml(cleanTxt) + '</div>');
      } else if (/🛡️\s*VPN/i.test(rawTxt)) { contactItems.push('<div style="padding:2px 0;color:#fca5a5;font-weight:700;">' + timeStr + escHtml(cleanTxt) + '</div>'); } else if (/kontakt z adminem/i.test(rawTxt)) {
        let actTs = 0;
        const mAt = String(a.at || '').match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
        if (mAt) actTs = new Date(Number(mAt[1]), Number(mAt[2]) - 1, Number(mAt[3]), Number(mAt[4]), Number(mAt[5])).getTime();
        const seenCut = Number(window._visitsSeenTs || 0);
        if (!isNew || !seenCut || !actTs || actTs > seenCut) {
          const cLabel = cleanTxt.replace(/^📞\s*Kontakt z Adminem\s*/i, '').replace(/[()]/g, '') || 'Kontakt';
          contactItems.push('<div style="padding:2px 0;border-bottom:1px dashed rgba(255,255,255,0.08);">' + timeStr + escHtml(cLabel) + '</div>');
        }
      }
    });

    // Zbieramy wszystkie wejścia na stronę z dokładną datą i godziną (od najnowszej na górze)
    const allVisitDates = [];
    if (v.last_seen) allVisitDates.push(fmtDate(v.last_seen));
    acts.slice().reverse().forEach(a => {
      if (!a.at || !/Wejście na stronę/i.test(a.txt || '')) return;
      const m = String(a.at).match(/^(\d{4})-(\d{2})-(\d{2})[T\s]+(\d{2}:\d{2}(?::\d{2})?)/);
      if (m) {
        const fullPl = m[3] + '.' + m[2] + '.' + m[1] + ' ' + (m[4].length === 5 ? (m[4] + ':00') : m[4]);
        if (!allVisitDates.includes(fullPl)) allVisitDates.push(fullPl);
      }
    });
    if (v.first_seen) {
      const fPl = fmtDate(v.first_seen);
      if (!allVisitDates.includes(fPl)) allVisitDates.push(fPl);
    }
    const topDateStr = allVisitDates[0] || fmtDate(v.last_seen);
    const dateCellHtml = allVisitDates.length > 1
      ? '<details style="cursor:pointer;"><summary style="color:#C8BFB6;font-weight:700;">' + escHtml(topDateStr) + ' <span style="color:#facc15;font-size:10px;">(+' + (allVisitDates.length - 1) + ')</span></summary><div style="margin-top:4px;padding-top:4px;border-top:1px dashed rgba(197,155,72,0.3);">' + allVisitDates.slice(1).map(d => '<div style="padding:2px 0;color:#a89f96;">' + escHtml(d) + '</div>').join('') + '</div></details>'
      : escHtml(topDateStr);

    const cellStyle = 'padding:10px 9px;border-right:1px solid rgba(197,155,72,0.32);vertical-align:top;';
    const lpNum = (Number(rowIdx) || 0) + 1;
    const rep = v.visit_count > 1
      ? '<span style="background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#facc15;font-size:10px;padding:1px 6px;border-radius:4px;margin-left:5px;">Ponowna (' + v.visit_count + 'x)</span>'
      : '<span style="background:rgba(34,197,94,0.18);border:1px solid #22c55e;color:#4ade80;font-size:10px;padding:1px 6px;border-radius:4px;margin-left:5px;">Nowa</span>';

    const revCol = revItems.length
      ? '<details style="cursor:pointer;"><summary style="color:#facc15;font-weight:700;">Wpisy (' + revItems.length + ')</summary><div style="margin-top:5px;max-height:120px;overflow-y:auto;">' + revItems.join('') + '</div></details>'
      : '<span style="color:#666;">—</span>';

    const photoCol = photoItems.length
      ? '<details style="cursor:pointer;"><summary style="color:#38bdf8;font-weight:700;">Zdjęcia (' + photoItems.length + ')</summary><div style="margin-top:5px;max-height:120px;overflow-y:auto;">' + photoItems.join('') + '</div></details>'
      : '<span style="color:#666;">—</span>';

    const cCount = isNew ? contactItems.length : Math.max(Number(v.contact_clicks || 0), contactItems.length);
    const contactCol = cCount > 0
      ? '<details style="cursor:pointer;"><summary style="color:#4ade80;font-weight:800;">📞 ' + cCount + 'x</summary><div style="margin-top:5px;max-height:110px;overflow-y:auto;">' + (contactItems.join('') || 'Kontakt') + '</div></details>'
      : '<span style="color:#666;">0</span>';

    const bSet = window._bannedSet || new Set();
    const isBanned = [v.ip_address, v.client_id, v.client_name ? ('AUTOR:' + v.client_name) : ''].some(k => k && bSet.has(String(k).trim()));
    const banBoxStyle = isBanned ? 'border:2px solid #ef4444!important;background:rgba(153,27,27,0.28)!important;box-shadow:inset 0 0 8px rgba(239,68,68,0.45);' : '';
    const banTag = isBanned ? '<span style="background:#dc2626;color:#fff;font-size:10px;padding:1px 6px;border-radius:4px;margin-left:5px;font-weight:800;">🚫 BAN</span>' : '';

    return '<tr style="border-bottom:1px solid rgba(197,155,72,0.3);background:' + (isNew ? 'rgba(220,38,38,0.08)' : 'transparent') + ';">' +
      '<td onclick="toggleVisitorRowDetails(this.parentElement, this)" data-lp="' + lpNum + '" title="Kliknij, aby rozwinąć lub zwinąć wszystkie informacje z tej pozycji" style="' + cellStyle + 'white-space:nowrap;text-align:center;font-weight:800;color:#141110;background:#C59B48;cursor:pointer;user-select:none;">' + lpNum + ' <span style="font-size:10px;">▶</span></td>' +
      '<td style="' + cellStyle + banBoxStyle + 'white-space:nowrap;font-weight:700;color:#F9F6F0;">' + (v.client_name ? escHtml(v.client_name) : '<span style="color:#777;">Gość</span>') + rep + banTag + '</td>' +
      '<td style="' + cellStyle + 'white-space:nowrap;color:#C8BFB6;font-size:12px;">' + dateCellHtml + '</td>' +
      '<td style="' + cellStyle + 'white-space:nowrap;color:#F9F6F0;">' + escHtml(v.country || '-') + '</td>' +
      '<td style="' + cellStyle + 'white-space:nowrap;color:#F9F6F0;">' + escHtml(v.city || '-') + '</td>' +
      '<td style="' + cellStyle + 'min-width:170px;font-size:12px;color:#eee;">' + revCol + '</td>' +
      '<td style="' + cellStyle + 'min-width:165px;font-size:12px;color:#eee;">' + photoCol + '</td>' +
      '<td style="' + cellStyle + 'min-width:110px;font-size:12px;">' + contactCol + '</td>' +
      '<td style="padding:10px 9px;min-width:140px;vertical-align:top;' + banBoxStyle + '">' +
        '<div style="white-space:nowrap;font-family:monospace;color:' + (isBanned ? '#fca5a5' : '#facc15') + ';font-weight:700;">' + escHtml(v.ip_address || v.client_id || '-') + '</div>' +
        '<button type="button" onclick="deleteVisitorRow(' + v.id + ')" style="margin-top:6px;display:block;background:transparent;border:1px solid #7f1d1d;color:#f87171;border-radius:5px;padding:2px 7px;font-size:10px;cursor:pointer;">🗑️ Usuń</button>' +
      '</td>' +
    '</tr>';
  };
  window._drawVisitBadges = drawVisitBadges;

  window.renderVisitorsHistoryTab = async function() {
    const mount = document.getElementById('admVisitorsMount');
    if (!mount || typeof sb === 'undefined') return;
    mount.innerHTML = '<p style="color:#d4af37;text-align:center;padding:16px;">Wczytywanie rejestru odwiedzin...</p>';
    const [{ data: st }, { data: logs, error }, { data: banRows }] = await Promise.all([
      sb.from('site_settings').select('admin_visits_seen_at').eq('id', 1).maybeSingle(),
      sb.rpc('jaga_get_visitor_logs'),
      sb.from('blacklist').select('ip_or_id')
    ]);
    window._bannedSet = new Set((banRows || []).map(b => String(b.ip_or_id || '').trim()).filter(Boolean));
    if (error) { mount.innerHTML = '<p style="color:#f87171;">Błąd: ' + escHtml(error.message) + '</p>'; return; }

    const seenTs = st?.admin_visits_seen_at ? new Date(st.admin_visits_seen_at).getTime() : 0; window._visitsSeenTs = seenTs;
    const all = logs || [];
    localStorage.removeItem('jaga_hidden_hist_ids'); const newList = all.filter(v => (new Date(v.last_seen).getTime() || 0) > seenTs);
    const oldList = all.filter(v => (new Date(v.last_seen).getTime() || 0) <= seenTs);

    const col = window._visitorSortCol || 'last_seen', dir = window._visitorSortAsc ? 1 : -1;
    oldList.sort((a, b) => col === 'last_seen'
      ? ((new Date(a.last_seen).getTime() || 0) - (new Date(b.last_seen).getTime() || 0)) * dir
      : String(a[col] || '').toLowerCase().localeCompare(String(b[col] || '').toLowerCase(), 'pl') * dir);

    if ((!(typeof allPhotos !== 'undefined' ? allPhotos : []) || !(typeof allPhotos !== 'undefined' ? allPhotos : []).length) && typeof sb !== 'undefined') {
      try { const { data: phRows } = await sb.from('photos').select('id, photo_number, album_name, image_url'); if (phRows && typeof allPhotos !== 'undefined') allPhotos = phRows; } catch (x) {}
    }
        const thS = 'padding:5px 7px;font-size:12px;line-height:1.15;text-align:left;color:#C59B48;background:#141110;border-bottom:2px solid #C59B48;border-right:1px solid rgba(197,155,72,0.4);white-space:nowrap;';
    const th = (c, l) => '<th onclick="sortVisitorArchive(\'' + c + '\')" style="' + thS + 'cursor:pointer;">' + l + (col === c ? (window._visitorSortAsc ? ' ▲' : ' ▼') : '') + '</th>';
    const thead = '<thead><tr style="background:#141110;">' +
      '<th style="' + thS + 'text-align:center;width:48px;">Lp.</th>' +
      th('client_name', 'Nazwa (z opinii)') +
      th('last_seen', 'Data i godzina') +
      th('country', 'Państwo') +
      th('city', 'Miasto') +
      '<th style="' + thS + '">Opinie i lajki opinii</th>' +
      '<th style="' + thS + '">Lajki zdjęć (Album)</th>' +
      th('contact_clicks', 'Kontakt') +
      '<th onclick="sortVisitorArchive(\'ip_address\')" style="padding:5px 7px;font-size:12px;line-height:1.15;text-align:left;color:#C59B48;background:#141110;border-bottom:2px solid #C59B48;white-space:nowrap;cursor:pointer;">IP' + (col === 'ip_address' ? (window._visitorSortAsc ? ' ▲' : ' ▼') : '') + '</th>' +
    '</tr></thead>';

    const buildStickyTable = (rowsHtml) =>
      '<div class="jaga-sticky-table-wrap" style="border:1px solid rgba(197,155,72,0.45);border-radius:8px;position:relative;">' +
        '<div class="jaga-sticky-dock" style="position:sticky;top:72px;z-index:950;background:#141110;border-radius:8px 8px 0 0;box-shadow:0 3px 10px rgba(0,0,0,0.9);">' +
          '<div class="jaga-top-scrollbar" style="overflow-x:auto;overflow-y:hidden;height:16px;background:#141110;border-bottom:1px solid rgba(197,155,72,0.35);">' +
            '<div class="jaga-top-scrollbar-inner" style="height:1px;"></div>' +
          '</div>' +
          '<div class="jaga-head-mirror" style="overflow:hidden;background:#141110;">' +
            '<table class="jaga-mirror-table" style="border-collapse:collapse;font-size:12px;">' + thead + '</table>' +
          '</div>' +
        '</div>' +
        '<div class="jaga-table-scroller" style="overflow-x:auto;overflow-y:visible;">' +
          '<table class="jaga-body-table" style="width:100%;border-collapse:collapse;font-size:13px;">' + thead + '<tbody>' + rowsHtml + '</tbody></table>' +
        '</div>' +
      '</div>';

    mount.innerHTML =
      '<div style="background:#1e1916;border:1px solid ' + (newList.length ? '#ef4444' : 'rgba(197,155,72,0.4)') + ';border-radius:12px;padding:14px;margin-bottom:18px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">' +
          '<div style="display:flex;align-items:center;gap:10px;"><h4 style="color:#facc15;margin:0;">🆕 Nowe i ponowne odwiedziny (' + newList.length + ')</h4><button type="button" onclick="renderVisitorsHistoryTab()" style="background:transparent;border:1px solid #C59B48;color:#C59B48;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;">🔄 Odśwież</button></div>' +
          (newList.length ? '<button type="button" onclick="markVisitsAsSeen()" class="btn-card btn-card-gold" style="padding:8px 14px;font-size:13px;cursor:pointer;">✅ Zapoznałem się (przenieś do starej listy)</button>' : '') +
        '</div>' +
        (newList.length ? buildStickyTable(newList.map((v, idx) => window._renderVisitorRow(v, true, idx)).join('')) : '<p style="color:#8a827a;font-size:13px;margin:0;">Brak nowych niezapoznanych wejść.</p>') +
      '</div>' +
      '<details open style="background:#1e1916;border:1px solid #C59B48;border-radius:12px;padding:14px;">' +
        '<summary style="color:#C59B48;font-weight:700;font-size:15px;cursor:pointer;margin-bottom:10px;">📋 Lista zapoznanych odwiedzin (' + oldList.length + ') — kliknij nagłówek kolumny, aby sortować</summary>' +
        (oldList.length ? buildStickyTable(oldList.map((v, idx) => window._renderVisitorRow(v, false, idx)).join('')) : '<p style="color:#8a827a;font-size:13px;margin:6px 0 0;">Lista jest jeszcze pusta.</p>') +
      '</details>';

    const syncAllTables = () => {
      document.querySelectorAll('.jaga-sticky-table-wrap').forEach(wrap => {
        const topBar = wrap.querySelector('.jaga-top-scrollbar');
        const topInner = wrap.querySelector('.jaga-top-scrollbar-inner');
        const mirrorWrap = wrap.querySelector('.jaga-head-mirror');
        const mirrorTbl = wrap.querySelector('.jaga-mirror-table');
        const scroller = wrap.querySelector('.jaga-table-scroller');
        const bodyTbl = wrap.querySelector('.jaga-body-table');
        if (!topBar || !topInner || !mirrorWrap || !mirrorTbl || !scroller || !bodyTbl) return;

        // Ukrywamy oryginalny thead w ciele tabeli (zastępuje go sztywny lustrzany nagłówek na górze)
        const bodyThead = bodyTbl.querySelector('thead');
        const bodyThs = bodyTbl.querySelectorAll('thead th');
        const mirrorThs = mirrorTbl.querySelectorAll('thead th');
        if (bodyThead) bodyThead.style.visibility = 'collapse';

        mirrorTbl.style.width = bodyTbl.offsetWidth + 'px';
        topInner.style.width = bodyTbl.scrollWidth + 'px';
        bodyThs.forEach((thEl, idx) => {
          if (mirrorThs[idx]) {
            const w = thEl.getBoundingClientRect().width + 'px';
            mirrorThs[idx].style.width = w;
            mirrorThs[idx].style.minWidth = w;
            mirrorThs[idx].style.maxWidth = w;
          }
        });

        if (!wrap.dataset.scrollBound) {
          wrap.dataset.scrollBound = '1';
          let lock = false;
          topBar.addEventListener('scroll', () => {
            if (lock) return; lock = true;
            scroller.scrollLeft = topBar.scrollLeft;
            mirrorWrap.scrollLeft = topBar.scrollLeft;
            lock = false;
          });
          scroller.addEventListener('scroll', () => {
            if (lock) return; lock = true;
            topBar.scrollLeft = scroller.scrollLeft;
            mirrorWrap.scrollLeft = scroller.scrollLeft;
            lock = false;
          });
        }
      });
    };
    const pinDocksOnScroll = () => {
      const headerEl = document.querySelector('header');
      const adminPage = document.getElementById('page-admin');
      const hRect = headerEl ? headerEl.getBoundingClientRect() : null;
      const hBot = (hRect && hRect.bottom > 0 && hRect.top >= -5) ? Math.round(hRect.bottom) : 0;
      const pTop = adminPage ? Math.max(0, Math.round(adminPage.getBoundingClientRect().top)) : 0;
      const topOffset = Math.max(hBot, pTop);

      document.querySelectorAll('.jaga-sticky-table-wrap').forEach(wrap => {
        const dock = wrap.querySelector('.jaga-sticky-dock');
        let spacer = wrap.querySelector('.jaga-dock-spacer');
        if (!dock) return;
        if (!spacer) {
          spacer = document.createElement('div');
          spacer.className = 'jaga-dock-spacer';
          dock.parentNode.insertBefore(spacer, dock);
        }

        const wRect = wrap.getBoundingClientRect();
        const dHeight = dock.offsetHeight || 46;
        const shouldPin = (wRect.width > 0) && (wRect.top < topOffset) && (wRect.bottom > topOffset + dHeight + 36);

        if (shouldPin) {
          spacer.style.height = dHeight + 'px';
          dock.style.position = 'fixed';
          dock.style.top = topOffset + 'px';
          dock.style.left = Math.round(wRect.left) + 'px';
          dock.style.width = Math.round(wRect.width) + 'px';
          dock.style.zIndex = '990';
        } else {
          spacer.style.height = '0px';
          dock.style.position = 'static';
          dock.style.top = '';
          dock.style.left = '';
          dock.style.width = '100%';
          dock.style.zIndex = '950';
        }
      });
    };

    syncAllTables();
    pinDocksOnScroll();
    setTimeout(() => { syncAllTables(); pinDocksOnScroll(); }, 150);

    window.removeEventListener('resize', window._jagaSyncStickyTables);
    document.removeEventListener('scroll', window._jagaPinStickyDocks, true);
    window._jagaSyncStickyTables = () => { syncAllTables(); pinDocksOnScroll(); };
    window._jagaPinStickyDocks = pinDocksOnScroll;
    window.addEventListener('resize', window._jagaSyncStickyTables);
    document.addEventListener('scroll', pinDocksOnScroll, { capture: true, passive: true });
    window._drawVisitBadges?.(newList.length);
  };

  const origLoadStats = window.loadAdminStats;
  window.loadAdminStats = async function() {
    await origLoadStats?.();
    const statsBox = document.getElementById('admStatsBox');
    if (!statsBox) return;
      document.addEventListener('click', async (ev) => {
    const sumBtn = ev.target.closest('#jagaSummarySubTabBtn');
    const visBtn = ev.target.closest('#jagaVisitorsSubTabBtn');
    if (!sumBtn && !visBtn) return;
    ev.preventDefault();
    const sBox = document.getElementById('admStatsBox');
    const vMount = document.getElementById('admVisitorsMount');
    const sB = document.getElementById('jagaSummarySubTabBtn');
    const vB = document.getElementById('jagaVisitorsSubTabBtn');
    if (!sBox || !vMount) return;
    if (sumBtn) {
      sBox.style.display = 'block'; vMount.style.display = 'none';
      if (sB) sB.className = 'btn-card btn-card-gold';
      if (vB) vB.className = 'btn-card btn-card-outline';
    } else if (visBtn) {
      sBox.style.display = 'none'; vMount.style.display = 'block';
      if (vB) vB.className = 'btn-card btn-card-gold';
      if (sB) sB.className = 'btn-card btn-card-outline';
      await window.renderVisitorsHistoryTab?.();
    }
  }, true);
    if (!document.getElementById('jagaStatsSubNav')) {
      statsBox.insertAdjacentHTML('beforebegin',
        '<div id="jagaStatsSubNav" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">' +
          '<button type="button" id="jagaSummarySubTabBtn" class="btn-card btn-card-gold" style="padding:9px 16px;font-size:13px;cursor:pointer;">📊 Podsumowanie</button>' +
          '<button type="button" id="jagaVisitorsSubTabBtn" class="btn-card btn-card-outline" style="padding:9px 16px;font-size:13px;cursor:pointer;">👥 Historia odwiedzających</button>' +
        '</div><div id="admVisitorsMount" style="display:none;"></div>');
      const sumB = document.getElementById('jagaSummarySubTabBtn'), visB = document.getElementById('jagaVisitorsSubTabBtn'), visM = document.getElementById('admVisitorsMount');
      sumB.onclick = () => { statsBox.style.display = 'block'; visM.style.display = 'none'; sumB.className = 'btn-card btn-card-gold'; visB.className = 'btn-card btn-card-outline'; };
      visB.onclick = async () => { statsBox.style.display = 'none'; visM.style.display = 'block'; visB.className = 'btn-card btn-card-gold'; sumB.className = 'btn-card btn-card-outline'; await window.renderVisitorsHistoryTab(); };
    }
    await window.checkUnreadVisitsBadge();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(window.checkUnreadVisitsBadge, 700), { once: true });
  else setTimeout(window.checkUnreadVisitsBadge, 700);
})();

window.deleteVisitorRow = async function(id) { if (!(await window.jagaDialog('Czy na pewno usunąć ten wpis?', true))) return; const { error } = await sb.rpc('jaga_delete_visitor_log', { p_id: id }); if (error) return alert('Błąd: ' + error.message); await window.renderVisitorsHistoryTab(); await window.checkUnreadVisitsBadge(); };

// === DEDYKOWANY TRACKER FORMULARZY KONTAKTOWYCH ===
(function(){
  return;
  window._jagaFormContactTracker = true;

  const logFormChannel = (cType) => {
    const k = 'jaga_last_c_' + cType.replace(/\W+/g, '_');
    const prev = Number(localStorage.getItem(k) || 0);
    if ((Date.now() - prev) < 15 * 60 * 1000) return;
    localStorage.setItem(k, String(Date.now()));
    window.recordAdminContact?.(false);
    window.recordVisitorActivity?.('📞 Kontakt z Adminem (' + cType + ')', '', false, true);
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('a, button, input[type="submit"]');
    if (!el || el.closest('#page-admin')) return;

    const h = (el.getAttribute('href') || '').toLowerCase();
    const oc = (el.getAttribute('onclick') || '').toLowerCase();
    const txt = (el.textContent || el.value || '').trim();
    const inContact = !!el.closest('#bookingForm, #page-kontakt, #page-zamowienia');

    if (inContact) {
      if (oc.includes('sendemail') || /wyślij e-?mail/i.test(txt)) return logFormChannel('Formularz kontaktowy E-mail');
      if (oc.includes('sendsms') || /wyślij sms/i.test(txt)) return logFormChannel('Formularz kontaktowy SMS');
      if (el.type === 'submit' || /wyślij przez whatsapp/i.test(txt)) return logFormChannel('Formularz kontaktowy WhatsApp');
      if (/facebook/i.test(txt) || h.includes('facebook.com') || h.includes('fb.com') || oc.includes('facebook')) return logFormChannel('Formularz kontaktowy Facebook');
    }

    if (h.includes('facebook.com') || h.includes('fb.com') || h.includes('m.me')) logFormChannel('Facebook');
    else if (h.startsWith('tel:')) logFormChannel('Telefon');
    else if (h.startsWith('sms:')) logFormChannel('SMS');
    else if (h.startsWith('mailto:')) logFormChannel('E-mail');
    else if (h.includes('wa.me') || h.includes('whatsapp')) logFormChannel('WhatsApp');
  }, true);
})();

// === MODUŁ: EDYCJA OFERTY SPLOTÓW + MINIATURKI ===
(function(){
  if (window._jagaOfferEditorV23) return;
  window._jagaOfferEditorV23 = true;

  window.DEFAULT_OFFER_ITEMS = [
    { id: 'sys_1', isSystem: true, badge: 'Usługa lokalna • 58-260 Bielawa', title: 'Zaplatanie z dojazdem i u Jagi', desc: 'Profesjonalne zaplatanie włosów w przyjaznej atmosferze. Możesz odwiedzić moje domowe studio w Bielawie (58-260, dolnośląskie) lub zamówić wizytę z dojazdem bezpośrednio do Twojego domu w Bielawie i okolicznych miejscowościach.', btnText: 'Zapytaj o wolny termin →', targetPage: 'kontakt', thumbUrl: '' },
    { id: 'sys_2', isSystem: true, badge: 'Wysyłka cała Polska', title: 'Warkocze na opaskach i treskach', desc: 'Ręcznie zaplatane warkocze syntetyczne zamocowane na wygodnych opaskach, gumkach lub treskach. Idealne na szybkie metamorfozy, festiwale i na co dzień – wykonuję na indywidualne zamówienie i wysyłam pod wskazany adres.', btnText: 'Zamów swój kolor →', targetPage: 'zamowienia', thumbUrl: '' },
    { id: 'sys_3', isSystem: true, badge: 'Stylizacja i zagęszczanie', title: 'Łączenie z włosami syntetycznymi', desc: 'Estetyczne i trwałe wplatanie włosów syntetycznych w Twoje naturalne pasma. Pozwala uzyskać wymarzoną długość, objętość oraz ciekawe efekty kolorystyczne (ombre, pasemka) bez niszczenia naturalnych włosów.', btnText: 'Skonsultuj fryzurę →', targetPage: 'kontakt', thumbUrl: '' }
  ];

  window._cloneOfferDefaults = () => JSON.parse(JSON.stringify(window.DEFAULT_OFFER_ITEMS));

  window.getMergedOfferItems = function(dbItems) {
    const defs = window._cloneOfferDefaults();
    if (!Array.isArray(dbItems) || !dbItems.length) return defs;
    const byId = new Map(dbItems.map(x => [String(x.id), x]));
    const mergedSys = defs.map(d => {
      const saved = byId.get(d.id);
      return saved ? { ...d, ...saved, id: d.id, isSystem: true } : d;
    });
    const custom = dbItems.filter(x => x && !String(x.id).startsWith('sys_')).map(x => ({ ...x, isSystem: false }));
    return [...mergedSys, ...custom];
  };

  window.openSinglePhotoZoom = function(url, title) {
    if (!url) return;
    document.getElementById('jagaZoomOverlay')?.remove(); setTimeout(() => { if (window._lastCollageTrigger && document.body.contains(window._lastCollageTrigger)) window._lastCollageTrigger.scrollIntoView({ block: 'center' }); }, 120);
    const ov = document.createElement('div');
    ov.id = 'jagaZoomOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100dvh;max-height:100dvh;background:rgba(10,9,8,0.97);z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;touch-action:manipulation;user-select:none;';
    ov.innerHTML =
      '<div id="jagaZoomViewport" style="flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;cursor:zoom-out;">' +
        '<img src="' + url + '" style="max-width:95%;max-height:calc(100dvh - 84px);object-fit:contain;border-radius:10px;border:2px solid #d4af37;box-shadow:0 12px 40px rgba(0,0,0,0.85);">' +
      '</div>' +
      '<div style="flex-shrink:0;background:#1e1916;border-top:2px solid #d4af37;padding:10px 16px;color:#eee;box-sizing:border-box;">' +
        '<div style="max-width:860px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
          '<strong style="color:#d4af37;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escHtml(title || 'Podgląd miniaturki') + '</strong>' +
          '<button type="button" id="jagaCloseSingleZoom" style="flex-shrink:0;background:#d4af37;color:#141110;border:none;border-radius:8px;padding:8px 16px;font-weight:800;font-size:13px;cursor:pointer;">✕ Zamknij</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    try { history.pushState({ zoom: true }, '', location.href); } catch (x) {}
    const closeFn = () => window.closeJagaFeed?.(false);
    document.getElementById('jagaCloseSingleZoom').onclick = closeFn;
    document.getElementById('jagaZoomViewport').onclick = closeFn;
  };

  window.renderOfferCardsOnPage = function(items) {
    const page = document.getElementById('page-oferta');
    if (!page) return;
    let grid = page.querySelector('.offer-grid, .cards-grid, .services-grid');
    if (!grid) {
      const h3s = Array.from(page.querySelectorAll('h3'));
      if (h3s.length >= 2) {
        let p = h3s[0].parentElement;
        while (p && p !== page && !p.contains(h3s[1])) p = p.parentElement;
        if (p && p !== page) grid = p;
      }
    }
    if (!grid) return;

    grid.innerHTML = items.map(it => {
      const safeUrl = (it.thumbUrl || '').replace(/'/g, "\\'");
      const safeTitle = (it.title || '').replace(/'/g, "\\'");
      const thumbHtml = it.thumbUrl
        ? '<img src="' + it.thumbUrl + '" alt="' + escHtml(it.title) + '" title="Dotknij, aby powiększyć zdjęcie" onclick="event.stopPropagation();openSinglePhotoZoom(\'' + safeUrl + '\', \'' + safeTitle + '\')" style="position:absolute;top:12px;right:12px;width:62px;height:62px;object-fit:cover;border-radius:12px;border:2px solid #C59B48;box-shadow:0 4px 12px rgba(0,0,0,0.45);cursor:zoom-in;touch-action:manipulation;z-index:10;background:#141110;">'
        : '';
      const padRight = it.thumbUrl ? 'padding-right:76px;' : '';
      const target = ['kontakt', 'zamowienia', 'album', 'opinie'].includes(it.targetPage) ? it.targetPage : 'kontakt';
      return '<div class="service-card" style="position:relative;display:flex;flex-direction:column;justify-content:space-between;">' +
        thumbHtml +
        '<div>' +
          '<div class="service-tag" style="color:#C59B48;font-size:0.82rem;font-weight:700;letter-spacing:0.5px;margin-bottom:8px;' + padRight + '">' + escHtml(it.badge || '') + '</div>' +
          '<h3 style="margin-bottom:10px;' + padRight + '">' + escHtml(it.title || '') + '</h3>' +
          '<p style="margin-bottom:18px;">' + escHtml(it.desc || '') + '</p>' +
        '</div>' +
        '<div><a onclick="showPage(\'' + target + '\')" class="btn-card btn-card-gold" style="display:inline-flex;align-items:center;justify-content:center;width:100%;background:#1e1916!important;color:#facc15!important;border:1.5px solid #C59B48!important;font-weight:700;cursor:pointer;">' + escHtml(it.btnText || 'Zapytaj →') + '</a></div>' +
      '</div>';
    }).join('');
  };

  window.loadOfferItemsFromDb = async function() {
    try {
      const cached = localStorage.getItem('jaga_offer_cache');
      if (cached) {
        window._jagaOfferItems = window.getMergedOfferItems(JSON.parse(cached));
        window.renderOfferCardsOnPage(window._jagaOfferItems);
      }
    } catch (x) {}
    if (typeof sb === 'undefined') return;
    try {
      const { data } = await sb.from('site_settings').select('offer_items').eq('id', 1).maybeSingle();
      const merged = window.getMergedOfferItems(data?.offer_items || null);
      window._jagaOfferItems = merged;
      try { localStorage.setItem('jaga_offer_cache', JSON.stringify(merged)); } catch (x) {}
      window.renderOfferCardsOnPage(merged);
    } catch (x) {}
  };

  window.saveOfferItemsToDb = async function(nextList) {
    if (typeof sb === 'undefined') return false;
    const { error } = await sb.from('site_settings').update({ offer_items: nextList }).eq('id', 1);
    if (error) { alert('Błąd zapisu oferty: ' + error.message); return false; }
    window._jagaOfferItems = nextList;
    try { localStorage.setItem('jaga_offer_cache', JSON.stringify(nextList)); } catch (x) {}
    window.renderOfferCardsOnPage(nextList);
    if (document.getElementById('admOfferListMount')) window.renderAdminOfferManager();
    return true;
  };

  window.uploadOfferThumbFile = async function(file) {
    if (!file) return '';
    if (typeof validateImageFile === 'function') {
      const vErr = validateImageFile(file);
      if (vErr) { alert(vErr); return null; }
    }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = 'offers/offer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6) + '.' + ext;
    const { error } = await sb.storage.from('album-photos').upload(path, file);
    if (error) { alert('Błąd wysyłania miniaturki: ' + error.message); return null; }
    return sb.storage.from('album-photos').getPublicUrl(path).data?.publicUrl || '';
  };

  window.addNewOfferItem = async function() {
    const badge = document.getElementById('newOffBadge')?.value.trim() || 'Oferta specjalna';
    const title = document.getElementById('newOffTitle')?.value.trim();
    const desc = document.getElementById('newOffDesc')?.value.trim();
    const btnText = document.getElementById('newOffBtn')?.value.trim() || 'Zapytaj o szczegóły →';
    const targetPage = document.getElementById('newOffTarget')?.value || 'kontakt';
    const file = document.getElementById('newOffFile')?.files?.[0];
    if (!title || !desc) return alert('Wpisz nazwę usługi oraz jej opis!');
    const btn = document.getElementById('btnAddOfferItem');
    if (btn) { btn.disabled = true; btn.innerText = 'Zapisywanie...'; }
    try {
      let thumbUrl = '';
      if (file) {
        const up = await window.uploadOfferThumbFile(file);
        if (up === null) return;
        thumbUrl = up;
      }
      const list = window._jagaOfferItems ? [...window._jagaOfferItems] : window._cloneOfferDefaults();
      list.push({ id: 'custom_' + Date.now(), isSystem: false, badge, title, desc, btnText, targetPage, thumbUrl });
      if (await window.saveOfferItemsToDb(list)) {
        ['newOffBadge','newOffTitle','newOffDesc','newOffBtn','newOffFile'].forEach(k => { const el = document.getElementById(k); if (el) el.value = ''; });
        alert('Dodano nową pozycję do oferty!');
      }
    } finally {
      if (btn) { btn.disabled = false; btn.innerText = '➕ Dodaj do oferty splotów'; }
    }
  };

  window.saveEditedOfferItem = async function(id) {
    const list = window._jagaOfferItems ? [...window._jagaOfferItems] : window._cloneOfferDefaults();
    const idx = list.findIndex(x => String(x.id) === String(id));
    if (idx === -1) return;
    const badge = document.getElementById('edOffBadge_' + id)?.value.trim() || '';
    const title = document.getElementById('edOffTitle_' + id)?.value.trim();
    const desc = document.getElementById('edOffDesc_' + id)?.value.trim();
    const btnText = document.getElementById('edOffBtn_' + id)?.value.trim() || 'Zapytaj →';
    const targetPage = document.getElementById('edOffTarget_' + id)?.value || 'kontakt';
    const file = document.getElementById('edOffFile_' + id)?.files?.[0];
    if (!title || !desc) return alert('Tytuł i opis nie mogą być puste!');
    let thumbUrl = list[idx].thumbUrl || '';
    if (file) {
      const up = await window.uploadOfferThumbFile(file);
      if (up === null) return;
      thumbUrl = up;
    }
    list[idx] = { ...list[idx], badge, title, desc, btnText, targetPage, thumbUrl };
    if (await window.saveOfferItemsToDb(list)) alert('Zapisano zmiany w karcie oferty!');
  };

  window.removeOfferThumbOnly = async function(id) {
    if (!confirm('Usunąć miniaturkę zdjęcia z tej karty oferty?')) return;
    const list = window._jagaOfferItems ? [...window._jagaOfferItems] : window._cloneOfferDefaults();
    const idx = list.findIndex(x => String(x.id) === String(id));
    if (idx !== -1) { list[idx].thumbUrl = ''; await window.saveOfferItemsToDb(list); }
  };

  window.restoreSystemOfferItem = async function(id) {
    const def = window._cloneOfferDefaults().find(x => x.id === id);
    if (!def || !confirm('Przywrócić domyślny tekst systemowy dla karty "' + def.title + '"?')) return;
    const list = window._jagaOfferItems ? [...window._jagaOfferItems] : window._cloneOfferDefaults();
    const idx = list.findIndex(x => x.id === id);
    if (idx !== -1) { list[idx] = { ...def, thumbUrl: list[idx].thumbUrl || '' }; await window.saveOfferItemsToDb(list); }
  };

  window.deleteCustomOfferItem = async function(id) {
    if (!confirm('Usunąć tę pozycję z oferty?')) return;
    const list = (window._jagaOfferItems || []).filter(x => String(x.id) !== String(id));
    await window.saveOfferItemsToDb(list);
  };

  window.renderAdminOfferManager = async function() {
    const mount = document.getElementById('admOfferListMount');
    if (!mount) return;
    if (!window._jagaOfferItems) await window.loadOfferItemsFromDb();
    const items = window._jagaOfferItems || window._cloneOfferDefaults();

    mount.innerHTML = items.map((it, i) => {
      const sysBadge = it.isSystem
        ? '<span style="background:#C59B48;color:#141110;font-size:11px;padding:2px 8px;border-radius:4px;font-weight:800;">🔒 Karta systemowa #' + (i + 1) + '</span>'
        : '<span style="background:rgba(56,189,248,0.2);border:1px solid #38bdf8;color:#38bdf8;font-size:11px;padding:2px 8px;border-radius:4px;font-weight:700;">✨ Własna karta #' + (i + 1) + '</span>';

      const thumbPreview = it.thumbUrl
        ? '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;"><img src="' + it.thumbUrl + '" onclick="openSinglePhotoZoom(\'' + it.thumbUrl.replace(/'/g, "\\'") + '\',\'' + (it.title || '').replace(/'/g, "\\'") + '\')" style="width:58px;height:58px;object-fit:cover;border-radius:8px;border:1.5px solid #C59B48;cursor:zoom-in;"><button type="button" onclick="removeOfferThumbOnly(\'' + it.id + '\')" style="background:#7f1d1d;color:#fff;border:none;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;">🗑️ Usuń miniaturkę</button></div>'
        : '<div style="font-size:12px;color:#8a827a;margin-top:6px;">Brak miniaturki w prawym górnym rogu karty</div>';

      const rightAction = it.isSystem
        ? '<button type="button" onclick="restoreSystemOfferItem(\'' + it.id + '\')" style="background:transparent;border:1px solid #C59B48;color:#C59B48;border-radius:6px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;">🔄 Przywróć domyślne</button>'
        : '<button type="button" onclick="deleteCustomOfferItem(\'' + it.id + '\')" style="background:#991b1b;border:none;color:#fff;border-radius:6px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;">🗑️ Usuń pozycję</button>';

      return '<div style="background:#1e1916;border:1px solid rgba(197,155,72,0.45);border-radius:12px;padding:16px;margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' + sysBadge + rightAction + '</div>' +
        '<div class="form-group"><label>Nadtytuł / kategoria:</label><input type="text" id="edOffBadge_' + it.id + '" value="' + escHtml(it.badge || '') + '"></div>' +
        '<div class="form-group"><label>Nazwa usługi:</label><input type="text" id="edOffTitle_' + it.id + '" value="' + escHtml(it.title || '') + '"></div>' +
        '<div class="form-group"><label>Opis usługi:</label><textarea id="edOffDesc_' + it.id + '" rows="3" style="width:100%;padding:10px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;font-family:inherit;">' + escHtml(it.desc || '') + '</textarea></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
          '<div class="form-group"><label>Tekst przycisku:</label><input type="text" id="edOffBtn_' + it.id + '" value="' + escHtml(it.btnText || '') + '"></div>' +
          '<div class="form-group"><label>Przekierowanie:</label><select id="edOffTarget_' + it.id + '" style="width:100%;padding:10px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#141110;color:#fff;">' +
            '<option value="kontakt"' + (it.targetPage === 'kontakt' ? ' selected' : '') + '>Zakładka Kontakt</option>' +
            '<option value="zamowienia"' + (it.targetPage === 'zamowienia' ? ' selected' : '') + '>Zakładka Zamówienia</option>' +
            '<option value="album"' + (it.targetPage === 'album' ? ' selected' : '') + '>Zakładka Album</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="form-group"><label>📷 Miniaturka w prawym górnym rogu (dodaj lub zamień):</label><input type="file" id="edOffFile_' + it.id + '" accept="image/*" style="color:#ccc;font-size:13px;">' + thumbPreview + '</div>' +
        '<button type="button" onclick="saveEditedOfferItem(\'' + it.id + '\')" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">💾 Zapisz zmiany w tej karcie</button>' +
      '</div>';
    }).join('');
  };

  window.ensureAdminOfferTab = function() {
    const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
  const lockTab = document.getElementById('admTab-lock');
    document.getElementById('admBtn-offer')?.remove();
    if (lockTab && !document.getElementById('admTab-offer')) {
      lockTab.insertAdjacentHTML('afterend',
        '<div id="admTab-offer" style="display:none;margin-top:18px;">' +
          '<h3 style="color:#d4af37;margin-bottom:14px;">✂️ Edytuj ofertę splotów (Poznaj ofertę splotów)</h3>' +
          '<div style="background:#141110;border:1px solid #C59B48;border-radius:12px;padding:16px;margin-bottom:22px;">' +
            '<h4 style="color:#facc15;margin-bottom:12px;">➕ Dodaj nową pozycję do oferty</h4>' +
            '<div class="form-group"><label>Nadtytuł (np. Nowość • Warkoczyki):</label><input type="text" id="newOffBadge" placeholder="Nowość • 58-260 Bielawa"></div>' +
            '<div class="form-group"><label>Nazwa usługi / splotu:</label><input type="text" id="newOffTitle" placeholder="np. Warkoczyki bokserskie z kolorowymi pasmami"></div>' +
            '<div class="form-group"><label>Opis:</label><textarea id="newOffDesc" rows="3" placeholder="Opisz krótko fryzurę, czas wykonania lub sposób zamówienia..." style="width:100%;padding:10px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#1e1916;color:#fff;font-family:inherit;"></textarea></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
              '<div class="form-group"><label>Tekst przycisku:</label><input type="text" id="newOffBtn" placeholder="Zapytaj o termin →"></div>' +
              '<div class="form-group"><label>Przekierowanie:</label><select id="newOffTarget" style="width:100%;padding:10px;border-radius:8px;border:1px solid rgba(197,155,72,0.4);background:#1e1916;color:#fff;"><option value="kontakt">Zakładka Kontakt</option><option value="zamowienia">Zakładka Zamówienia</option><option value="album">Zakładka Album</option></select></div>' +
            '</div>' +
            '<div class="form-group"><label>📷 Miniaturka zdjęcia w prawym górnym rogu (opcjonalnie):</label><input type="file" id="newOffFile" accept="image/*" style="color:#ccc;font-size:13px;"></div>' +
            '<button type="button" id="btnAddOfferItem" onclick="addNewOfferItem()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">➕ Dodaj do oferty splotów</button>' +
          '</div>' +
          '<h4 style="color:#d4af37;margin-bottom:12px;">📋 Aktualna lista oferty (3 karty systemowe + dodane)</h4>' +
          '<div id="admOfferListMount"></div>' +
        '</div>'
      );
    }
  };

    window.switchAdmTab = function(n) {
    window.ensureAdminOfferTab?.();
    window.ensureAdminStatsTab?.();
    ['photos', 'blacklist', 'lock', 'stats', 'offer'].forEach(t => {
      const el = document.getElementById('admTab-' + t);
      if (el) el.style.display = (t === n ? 'block' : 'none');
    });
    if (typeof window.syncAdminTabHighlight === 'function') window.syncAdminTabHighlight(n);
    if (n === 'stats' && typeof window.loadAdminStats === 'function') window.loadAdminStats();
    if (n === 'lock' && typeof window.buildFullSettingsTab === 'function') window.buildFullSettingsTab();
    if (n === 'offer' && typeof window.renderAdminOfferManager === 'function') window.renderAdminOfferManager();
  };

  const bootOffer = () => { window.ensureAdminOfferTab(); window.loadOfferItemsFromDb(); }; window.addEventListener('hashchange', () => { if (location.hash === '#oferta') window.loadOfferItemsFromDb(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootOffer, { once: true });
  else bootOffer();
})();

// === KOLEKTOR TELEMETRII ANALITYCZNEJ ===
(function(){
  if (window._jagaTelemetryCollectorV24) return;
  window._jagaTelemetryCollectorV24 = true;

  const detectDevice = () => {
    const ua = navigator.userAgent || '';
    const isMob = /Android|iPhone|iPod|Mobile/i.test(ua);
    const isTab = /iPad|Tablet/i.test(ua) || (navigator.maxTouchPoints > 1 && window.innerWidth >= 768 && window.innerWidth <= 1366);
    const type = isTab ? 'Tablet' : (isMob ? 'Telefon' : 'Komputer');

    let os = 'Inny';
    if (/Windows NT 10/i.test(ua)) os = 'Windows 10/11';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let br = 'Inna';
    const mEdg = ua.match(/Edg\/([\d.]+)/), mChr = ua.match(/Chrome\/([\d.]+)/), mFir = ua.match(/Firefox\/([\d.]+)/), mSaf = ua.match(/Version\/([\d.]+).*Safari/);
    if (mEdg) br = 'Edge ' + mEdg[1].split('.')[0];
    else if (mChr && !/OPR|Brave/i.test(ua)) br = 'Chrome ' + mChr[1].split('.')[0];
    else if (mFir) br = 'Firefox ' + mFir[1].split('.')[0];
    else if (mSaf) br = 'Safari ' + mSaf[1].split('.')[0];

    return {
      type, os, browser: br,
      screen: screen.width + 'x' + screen.height,
      viewport: window.innerWidth + 'x' + window.innerHeight,
      lang: navigator.language || '',
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      touch: ('ontouchstart' in window || navigator.maxTouchPoints > 0),
      orient: window.innerWidth >= window.innerHeight ? 'Pozioma' : 'Pionowa'
    };
  };

  window.getExtendedGeoInfo = async function() {
    if (window._jagaExtGeo) return window._jagaExtGeo;
    try {
      const r = await fetch('https://ipwho.is');
      if (r.ok) {
        const d = await r.json();
        if (d && d.success !== false && d.ip) {
          const conn = d.connection || {};
          const sec = d.security || {};
          window._jagaExtGeo = {
            ip: d.ip,
            city: d.city || '',
            region: d.region || '',
            country: d.country || '',
            postal: d.postal || '',
            isp: conn.isp || conn.org || '',
            asn: conn.asn ? ('AS' + conn.asn) : '',
            is_vpn: !!(sec.vpn || sec.proxy || sec.tor || sec.hosting)
          };
          window._jagaGeoCache = { ip: d.ip, city: d.city || 'Nieznane', country: d.country || 'Nieznane' };
          return window._jagaExtGeo;
        }
      }
    } catch (x) {}
    return { ip: '', city: '', region: '', country: '', postal: '', isp: '', asn: '', is_vpn: false };
  };

  window.sendTelemetryPulse = async function(pageName, addSec, secEvt) {
    if (typeof sb === 'undefined' || window.isOwnerDeviceExcluded?.()) return;
    try {
      const { data: sess } = await sb.auth.getSession();
      if (sess?.session) return;
      const geo = await window.getExtendedGeoInfo();
      if (geo.ip && geo.ip === localStorage.getItem('jaga_owner_ip')) return;
      const cid = window.getJagaClientId?.() || '';
      const key = geo.ip ? ('IP:' + geo.ip) : ('CID:' + cid);
      await Promise.resolve();
    } catch (x) {}
  };

  // Śledzenie otwieranych zakładek i czasu aktywności
  const pageNames = { home: 'Wizytówka', oferta: 'Oferta', album: 'Album', opinie: 'Opinie', kontakt: 'Kontakt', zamowienia: 'Zamówienia' };
  const logTabOpen = () => {
    const raw = (location.hash || '#home').replace(/^#?(page-)?/, '') || 'home';
    if (raw === 'admin') return;
    window.sendTelemetryPulse(pageNames[raw] || raw, 0, '');
  };

  window.addEventListener('load', () => setTimeout(logTabOpen, 1200));
  window.addEventListener('hashchange', logTabOpen);

  // Co 20 sekund aktywnej karty dopisuje czas spędzony w aplikacji (maks. 30 min na sesję)
  let activeTicks = 0;
  setInterval(() => {
    if (document.visibilityState === 'visible' && activeTicks < 90) {
      activeTicks++;
      window.sendTelemetryPulse('', 20, '');
    }
  }, 20000);

  // Rozpoczęcie wypełniania formularza kontaktowego
  let formStarted = false;
  document.addEventListener('input', (e) => {
    if (!formStarted && e.target.closest('#bookingForm, #page-kontakt')) {
      formStarted = true;
      window.sendTelemetryPulse('Formularz (rozpoczęto wpisywanie)', 0, '');
    }
  }, true);

  // Rejestracja prób naruszeń (zbanowany użytkownik lub próba dodania opinii bez gwiazdek/pustej)
  const origBanCheck = window.checkClientBanStatus;
  window.checkClientBanStatus = async function() {
    const banned = await origBanCheck?.();
    if (banned) window.sendTelemetryPulse('', 0, '🚫 Próba wejścia/akcji przez zbanowanego użytkownika');
    return banned;
  };
})();

// === PRZYCISKI UDOSTĘPNIJ I POLUB POD RAMKĄ ZE ZDJĘCIEM NA STRONIE GŁÓWNEJ ===
(function(){
  if (window._jagaHeroShareLikeV26) return;
  window._jagaHeroShareLikeV26 = true;

  window.initHeroShareAndLike = async function() {
    const heroBox = document.querySelector('#page-home .hero-image-box');
    if (!heroBox || document.getElementById('jagaHeroSocialBar') || typeof sb === 'undefined') return;

    const barHtml =
      '<div id="jagaHeroSocialBar" style="display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-top:12px;">' +
        '<button type="button" onclick="shareWholeApp()" style="flex:1;max-width:190px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 14px;border-radius:10px;background:rgba(255,255,255,0.05);border:1.5px solid #C59B48;color:#F9F6F0;font-size:13px;font-weight:700;cursor:pointer;">' +
          '<span>📤</span><span>Udostępnij</span>' +
        '</button>' +
        '<button type="button" id="btnLikeWholeSite" onclick="toggleWholeSiteLike()" style="flex:1;max-width:190px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 14px;border-radius:10px;background:rgba(197,155,72,0.16);border:1.5px solid #C59B48;color:#F9F6F0;font-size:13px;font-weight:700;cursor:pointer;transition:all 0.2s;">' +
          '<span id="siteLikeHeart" style="font-size:15px;">🤍</span>' +
          '<span id="siteLikeLabel">Polub</span>' +
          '<strong id="siteLikeCount" style="color:#facc15;font-size:14px;">0</strong>' +
        '</button>' +
      '</div>';

    heroBox.insertAdjacentHTML((window.innerWidth >= 769) ? 'beforebegin' : 'afterend', barHtml);
    window._syncSiteLikeVisual();

    try {
      const { data } = await sb.from('site_settings').select('site_likes').eq('id', 1).maybeSingle();
      const cntEl = document.getElementById('siteLikeCount');
      if (cntEl) cntEl.textContent = String(Number(data?.site_likes || 0));
    } catch (x) {}
  };

  const hasLikedAppFlag = () => {
    if (localStorage.getItem('jaga_site_liked') === '1') return true;
    if (document.cookie.split(';').some(c => c.trim().startsWith('jaga_site_liked=1'))) return true;
    return false;
  };
  const setLikedAppFlag = () => {
    try { localStorage.setItem('jaga_site_liked', '1'); } catch (e) {}
    try { document.cookie = 'jaga_site_liked=1; max-age=315360000; path=/; SameSite=Lax'; } catch (e) {}
  };

  window._syncSiteLikeVisual = function() {
    const liked = hasLikedAppFlag();
    const btn = document.getElementById('btnLikeWholeSite');
    const heart = document.getElementById('siteLikeHeart');
    const lbl = document.getElementById('siteLikeLabel');
    if (!btn) return;
    if (heart) {
      heart.textContent = liked ? '❤️' : '🤍';
      heart.style.filter = liked ? 'drop-shadow(0 0 8px rgba(239,68,68,0.95)) brightness(1.25)' : 'none';
    }
    if (lbl) lbl.textContent = liked ? 'Polubiono' : 'Polub';
    btn.style.background = liked ? 'rgba(197,155,72,0.28)' : 'rgba(197,155,72,0.16)';
    btn.style.borderColor = liked ? '#facc15' : '#C59B48';
    btn.style.cursor = liked ? 'default' : 'pointer';
  };

  let likeBusy = false;
  window.toggleWholeSiteLike = async function() {
    if (likeBusy || typeof sb === 'undefined') return;
    if (hasLikedAppFlag()) {
      window._syncSiteLikeVisual();
      return alert('Dziękujemy! Już polubiłeś(aś) naszą aplikację (1 polubienie na osobę).');
    }
    likeBusy = true;
    try {
      const geo = await (window.getVisitorGeoInfo?.() || Promise.resolve({ ip: '' }));
      const cid = window.getJagaClientId?.() || '';
      const { data: logs } = await sb.rpc('jaga_get_visitor_logs');
      const alreadyInDb = Array.isArray(logs) && logs.some(v => {
        const sameUser = (geo.ip && v.ip_address === geo.ip) || (cid && v.client_id === cid);
        const acts = Array.isArray(v.actions) ? v.actions : [];
        return sameUser && acts.some(a => /Polubił\(a\) aplikację/i.test(String(a.txt || '')));
      });
      if (alreadyInDb) {
        setLikedAppFlag();
        window._syncSiteLikeVisual();
        return alert('Dziękujemy! Twoje polubienie jest już zapisane.');
      }

      const cntEl = document.getElementById('siteLikeCount');
      const curVal = Number(cntEl?.textContent || 0) || 0;
      setLikedAppFlag();
      if (cntEl) cntEl.textContent = String(curVal + 1);
      window._syncSiteLikeVisual();

      const { data, error } = await sb.rpc('jaga_toggle_site_like', { p_delta: 1 });
      if (!error && cntEl && typeof data === 'number') {
        cntEl.textContent = String(Math.max(1, data));
      }
      await window.recordVisitorActivity?.('❤️ Polubił(a) aplikację');
    } finally {
      setTimeout(() => { likeBusy = false; }, 400);
    }
  };

  window.shareWholeApp = async function() {
    const url = location.origin + location.pathname;
    window.recordVisitorActivity?.('📤 Udostępnił(a) aplikację');
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Jaga-Studio Splotów – Bielawa',
          text: 'Warkocze, afro loki, stylizacje z dojazdem i wysyłką całą Polskę! Zobacz aplikację:',
          url: url
        });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      alert('Skopiowano link do aplikacji! Możesz go teraz wysłać znajomym:\n' + url);
    } catch (e) {
      prompt('Skopiuj link do aplikacji:', url);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.initHeroShareAndLike, { once: true });
  else window.initHeroShareAndLike();
})();

window.renderReplyLikeBtn = function(revId, mIdx, likesVal) {
  let lr = [];
  try { lr = JSON.parse(localStorage.getItem('jaga_liked_replies') || '[]'); } catch (x) {}
  const isRepLiked = lr.includes(Number(revId) + ':' + Number(mIdx));
  const repLikes = Math.max(0, Number(likesVal || 0));
  const col = isRepLiked ? '#d97706' : '#8a827a';
  const txtCol = isRepLiked ? '#d97706' : '#5C524B';
  const svg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="' + col + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
  return '<button type="button" data-rep-like="' + revId + ':' + mIdx + '" onfocus="this.blur()" onclick="event.preventDefault();event.stopPropagation();likeReplyMessage(' + revId + ',' + mIdx + ', this)" style="margin-left:10px;background:transparent!important;border:none!important;outline:none!important;box-shadow:none!important;padding:2px 5px;cursor:pointer;font-weight:700;font-size:0.8rem;display:inline-flex;align-items:center;gap:4px;vertical-align:middle;color:' + txtCol + ';">' + svg + '<span>' + repLikes + '</span></button>';
};

const _replyLikeBusy = new Set();
window.likeReplyMessage = async function(revId, msgIdx, btnEl) {
  const rId = Number(revId), idx = Number(msgIdx);
  const key = rId + ':' + idx;
  if (!rId || _replyLikeBusy.has(key) || typeof sb === 'undefined') return;

  const rev = (window._allReviews || []).find(x => Number(x.id) === rId);
  if (!rev) return;
  const thread = parseReviewThread(rev.admin_reply);
  const item = thread[idx];
  if (!item) return;

  // Blokada polubienia własnej odpowiedzi (klientki lub zalogowanego Admina)
  const myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').map(Number);
  const myCid = window.getJagaClientId?.() || '';
  const isMyReview = myIds.includes(rId) || (myCid && rev.client_id && rev.client_id === myCid);
  const isAdmNow = document.documentElement.classList.contains('jaga-adm-ok') && Object.keys(localStorage).some(k => k.includes('auth-token'));

  if ((item.role === 'client' && isMyReview) || (item.role === 'admin' && isAdmNow)) {
    return alert('Nie możesz polubić własnej odpowiedzi.');
  }

  _replyLikeBusy.add(key);
  try {
    let likedList = [];
    try { likedList = JSON.parse(localStorage.getItem('jaga_liked_replies') || '[]'); } catch (x) {}
    const had = likedList.includes(key);
    const delta = had ? -1 : 1;
    const nextLikes = Math.max(0, Number(item.likes || 0) + delta);

    if (had) likedList = likedList.filter(k => k !== key);
    else likedList.push(key);
    localStorage.setItem('jaga_liked_replies', JSON.stringify(likedList));

    item.likes = nextLikes;
    rev.admin_reply = JSON.stringify(thread);

    // Aktualizacja wizualna samego przycisku na miejscu (ZERO skoku strony do góry!)
    const targetBtn = btnEl || document.querySelector('button[data-rep-like="' + key + '"]');
    if (targetBtn) {
      const nowLiked = !had;
      targetBtn.style.color = nowLiked ? '#d97706' : '#5C524B';
      const svgPath = targetBtn.querySelector('svg');
      if (svgPath) svgPath.setAttribute('fill', nowLiked ? '#d97706' : '#8a827a');
      const cntSpan = targetBtn.querySelector('span');
      if (cntSpan) cntSpan.textContent = String(nextLikes);
    }

    const { data: updatedRaw, error } = await sb.rpc('jaga_like_reply', { p_rev_id: rId, p_msg_idx: idx, p_delta: delta });
    if (!error && updatedRaw) rev.admin_reply = updatedRaw;
    if (!error && !had) window.recordVisitorActivity?.('👍 Polubił(a) odpowiedź w wątku opinii (' + rev.author_name + ')');
  } finally {
    setTimeout(() => _replyLikeBusy.delete(key), 450);
  }
};




// === NOWA ZAKŁADKA "PANEL ADMINA" + PRZENIESIENIE ZDJĘĆ + UPUBLICZNIJ NA FB ===
(function(){
  if (window._jagaAdminHubV28) return;
  window._jagaAdminHubV28 = true;

  window.publishPhotoToFacebook = async function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph) return alert('Nie znaleziono danych zdjęcia.');
    const descPart = (ph.description && ph.description.trim()) ? (ph.description.trim() + '\n\n') : '';
    const postText = descPart + '✨ Jaga-Studio Splotów • Bielawa (58-260, dolnośląskie) • Wysyłka cała Polska\n📸 Zobacz więcej realizacji w albumie: https://jaga-sploty.pl';
    try { await navigator.clipboard.writeText(postText); } catch (e) {}
    const fbBase = 'https://facebook.com' + '/sharer/sharer.php?u=';
    const shareUrl = fbBase + encodeURIComponent('https://jaga-sploty.pl') + '&quote=' + encodeURIComponent(postText);
    const w = window.open(shareUrl, '_blank', 'noopener,noreferrer,width=640,height=680');
    if (!w) setTimeout(() => { location.href = shareUrl; }, 1600);
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#1877F2;color:#fff;padding:12px 18px;border-radius:10px;font-size:13px;font-weight:700;z-index:2147483647;box-shadow:0 6px 20px rgba(0,0,0,0.6);text-align:center;max-width:92%;';
    toast.innerText = '📋 Opis skopiowany! W oknie FB ustaw "Tylko ja" i wklej opis (Ctrl+V / Wklej).';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 6500);
  };

  window.injectFbButtonsInAdmin = function() { return;
    const box = document.getElementById('adminPhotoGrid');
    if (!box || typeof allPhotos === 'undefined') return;
    const srt = [...allPhotos].sort((a, b) => Number(a.photo_number) - Number(b.photo_number));
    box.querySelectorAll('.admin-photo-card').forEach((card, idx) => {
      const p = srt[idx];
      if (!p || card.querySelector('.btn-fb-publish')) return;
      const gridBtns = card.querySelector('div[style*="grid-template-columns"]');
      if (gridBtns) {
        gridBtns.insertAdjacentHTML('beforeend',
          '<button type="button" class="btn-fb-publish" onclick="publishPhotoToFacebook(' + p.id + ')" style="grid-column:1/-1;padding:7px;background:#1877F2;color:#ffffff;border:none;border-radius:4px;font-weight:700;cursor:pointer;margin-top:2px;">📢 Upublicznij na FB</button>'
        );
      }
    });
  };

  window.ensureAdminHubTab = function() {
    const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
    const photosTab = document.getElementById('admTab-photos');
    if (!tabsBar || !photosTab) return;

    if (!document.getElementById('admBtn-hub')) {
      tabsBar.insertAdjacentHTML('afterbegin',
        '<button type="button" id="admBtn-hub" class="btn-card btn-card-gold" onclick="switchAdmTab(\'hub\')" style="cursor:pointer;">🎛️ Panel Admina</button>'
      );
    }

    if (!document.getElementById('admTab-hub')) {
      const cardBtn = (tab, icon, title, desc) =>
        '<button type="button" onclick="switchAdmTab(\'' + tab + '\')" style="text-align:left;background:#1e1916;border:1.5px solid #C59B48;border-radius:12px;padding:16px;color:#F9F6F0;cursor:pointer;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="font-size:24px;">' + icon + '</div>' +
          '<strong style="color:#facc15;font-size:15px;">' + title + '</strong>' +
          '<span style="font-size:12px;color:#C8BFB6;line-height:1.35;">' + desc + '</span>' +
        '</button>';

      photosTab.insertAdjacentHTML('beforebegin',
        '<div id="admTab-hub" style="display:block;margin-top:18px;">' +
          '<h3 style="color:#d4af37;margin-bottom:6px;">🎛️ Centrum Zarządzania (Panel Admina)</h3>' +
          '<p style="font-size:13px;color:#C8BFB6;margin-bottom:16px;">Wybierz sekcję, którą chcesz zarządzać. Wszystkie zdjęcia znajdują się w zakładce „Zdjęcia i Albumy”.</p>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">' +
            cardBtn('photos', '🖼️', 'Zdjęcia i Albumy', 'Dodawanie zdjęć, własne albumy, opisy oraz publikacja na Facebooku') +
            cardBtn('offer', '✂️', 'Edytuj ofertę splotów', 'Edycja 3 kart systemowych, własne usługi i miniaturki') +
            cardBtn('blacklist', '🚫', 'Czarna Lista / Anty-Spam', 'Blokady IP/ID oraz kwarantanna ukrytych opinii') +
            cardBtn('lock', '⚙️', 'Ustawienia', 'Telefon, e-mail, złota ramka promocyjna oraz blokada strony') +
            cardBtn('stats', '📊', 'Statystyki', 'Licznik odwiedzin, polubień oraz rejestr odwiedzających') +
          '</div>' +
        '</div>'
      );
    }
  };

  window.switchAdmTab = function(n) {
    window.ensureAdminOfferTab?.();
    window.ensureAdminStatsTab?.();
    window.ensureAdminHubTab();
    const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
    ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].forEach(t => {
      const el = document.getElementById('admTab-' + t);
      if (el) el.style.display = (t === target ? 'block' : 'none');
    });
    window.syncAdminTabHighlight?.(target);
    if (target === 'photos') { window.renderAdminPhotos?.(); window.renderCustomAlbumsManager?.(); window.injectFbButtonsInAdmin(); }
    if (target === 'stats') window.loadAdminStats?.();
    if (target === 'lock') window.buildFullSettingsTab?.();
    if (target === 'offer') window.renderAdminOfferManager?.();
  };

  const _origRenderAdmPhotos28 = window.renderAdminPhotos;
  window.renderAdminPhotos = function() {
    _origRenderAdmPhotos28?.();
    window.injectFbButtonsInAdmin();
  };

  setInterval(() => {
    const panel = document.getElementById('adminPanelBox');
    if (panel && panel.style.display !== 'none') {
      if (!document.getElementById('admBtn-hub')) {
        window.ensureAdminHubTab();
        window.switchAdmTab('hub');
      }
      window.injectFbButtonsInAdmin();
    }
  }, 600);
})();

// === AUTOMATYCZNY BOT FB (WEBHOOK MAKE.COM) ===
(function(){
  if (window._jagaFbBotWebhookV31) return;
  window._jagaFbBotWebhookV31 = true;
  const DEFAULT_HOOK = 'https://hook.eu1.make.com/6rc98n4qt6ai1udemujgoglrq91ulrvj';

  window.saveFbWebhookUrl = function() {
    const val = (document.getElementById('admFbWebhookInput')?.value || '').trim();
    localStorage.setItem('jaga_fb_webhook_url', val);
    alert(val ? 'Zapisano link Webhooka bota FB!' : 'Przywrócono domyślny link bota FB.');
  };

  const _origSettingsBot31 = window.buildFullSettingsTab;
  window.buildFullSettingsTab = async function() {
    if (typeof _origSettingsBot31 === 'function') await _origSettingsBot31();
    const lockTab = document.getElementById('admTab-lock');
    if (lockTab && !document.getElementById('admFbWebhookInput')) {
      const saved = localStorage.getItem('jaga_fb_webhook_url') || DEFAULT_HOOK;
      lockTab.insertAdjacentHTML('beforeend',
        '<hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;">' +
        '<h3 style="color:#1877F2;margin-bottom:8px;">🤖 Automatyczny Bot Facebook (Webhook Make.com)</h3>' +
        '<div class="form-group"><label>Adres Webhook URL:</label><input type="url" id="admFbWebhookInput" value="' + saved.replace(/"/g, '&quot;') + '"></div>' +
        '<button type="button" onclick="saveFbWebhookUrl()" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">💾 Zapisz link bota FB</button>'
      );
    }
  };

  window.publishPhotoToFacebook = async function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph) return alert('Nie znaleziono danych zdjęcia.');
    const webhookUrl = (localStorage.getItem('jaga_fb_webhook_url') || DEFAULT_HOOK).trim();
    const desc = (ph.description && ph.description.trim()) ? ph.description.trim() : 'Nowa realizacja w Jaga-Studio Splotów!';
    const caption = desc + '\n\n✨ Jaga-Studio Splotów • 58-260 Bielawa (dolnośląskie) • Wysyłka cała Polska\n🌐 Zobacz więcej i zamów termin: https://jaga-sploty.pl';

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo_id: ph.id,
          photo_number: ph.photo_number,
          album_name: ph.album_name || 'Ogólny',
          image_url: ph.image_url,
          description: desc,
          caption: caption,
          site_url: 'https://jaga-sploty.pl'
        })
      });
      if (res.ok) {
        alert('✅ Wysłano zdjęcie Nr ' + ph.photo_number + ' wraz z opisem i linkiem do bota Make.com!');
      } else {
        alert('⚠️ Bot odpowiedział błędem HTTP ' + res.status + '.');
      }
    } catch (e) {
      alert('❌ Błąd połączenia z botem: ' + String(e));
    }
  };
})();

// === PRZEBUDOWA NAWIGACJI PANELU ADMINA (BEZ DUBLI + WYLOGUJ + LICZNIK + TAK/NIE) ===
(function(){
  if (window._jagaCleanAdminNavV32) return;
  window._jagaCleanAdminNavV32 = true;

  const SECTIONS = [
    { id: 'hub',       icon: '🎛️', title: 'Panel Admina',          desc: 'Główne centrum zarządzania stroną i studiem' },
    { id: 'photos',    icon: '🖼️', title: 'Zdjęcia i Albumy',      desc: 'Dodawanie zdjęć, własne albumy, opisy oraz publikacja na FB' },
    { id: 'offer',     icon: '✂️', title: 'Edytuj ofertę splotów', desc: 'Edycja 3 kart systemowych, własne usługi i miniaturki' },
    { id: 'blacklist', icon: '🚫', title: 'Czarna Lista / Anty-Spam', desc: 'Blokady IP/ID oraz kwarantanna ukrytych opinii' },
    { id: 'lock',      icon: '⚙️', title: 'Ustawienia',            desc: 'Telefon, e-mail, złota ramka promocyjna, bot FB i blokada' },
    { id: 'stats',     icon: '📊', title: 'Statystyki',            desc: 'Licznik odwiedzin, polubień oraz rejestr odwiedzających' }
  ];

  window.getNewVisitsBadgeHtml = function() {
    const src = document.querySelector('#admBtn-stats span, #admBtn-stats .badge, #admStatsBadge');
    const txt = src ? src.textContent.trim() : '';
    const num = parseInt(txt, 10);
    if (!num || num <= 0) return '';
    return ' <span style="display:inline-flex;align-items:center;justify-content:center;background:#dc2626;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;margin-left:6px;">' + num + '</span>';
  };

  window.renderDynamicAdminNav = function(activeTab) {
    const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
    const hubBox  = document.getElementById('admTab-hub');
    const badge   = window.getNewVisitsBadgeHtml();

    if (tabsBar) {
      if (activeTab === 'hub') {
        tabsBar.style.display = 'none';
      } else {
        tabsBar.style.display = 'flex';
        tabsBar.style.flexWrap = 'wrap';
        tabsBar.style.gap = '8px';
        const others = SECTIONS.filter(s => s.id !== activeTab);
        tabsBar.innerHTML = others.map(s =>
          '<button type="button" id="admBtn-' + s.id + '" class="btn-card' + (s.id === 'hub' ? ' btn-card-gold' : '') + '" onclick="switchAdmTab(\'' + s.id + '\')" style="cursor:pointer;">' +
            s.icon + ' ' + s.title + (s.id === 'stats' ? badge : '') +
          '</button>'
        ).join('') +
        '<button type="button" class="btn-card" onclick="adminLogout()" style="cursor:pointer;border-color:#ef4444;color:#fca5a5;">🚪 Wyloguj</button>';
      }
    }

    if (hubBox) {
      const cards = SECTIONS.filter(s => s.id !== 'hub').map(s =>
        '<button type="button" onclick="switchAdmTab(\'' + s.id + '\')" style="text-align:left;background:#1e1916;border:1.5px solid #C59B48;border-radius:12px;padding:16px;color:#F9F6F0;cursor:pointer;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="font-size:24px;display:flex;align-items:center;">' + s.icon + (s.id === 'stats' ? badge : '') + '</div>' +
          '<strong style="color:#facc15;font-size:15px;display:flex;align-items:center;">' + s.title + (s.id === 'stats' ? badge : '') + '</strong>' +
          '<span style="font-size:12px;color:#C8BFB6;line-height:1.35;">' + s.desc + '</span>' +
        '</button>'
      ).join('') +
      '<button type="button" onclick="adminLogout()" style="text-align:left;background:#261414;border:1.5px solid #ef4444;border-radius:12px;padding:16px;color:#F9F6F0;cursor:pointer;display:flex;flex-direction:column;gap:6px;">' +
        '<div style="font-size:24px;">🚪</div>' +
        '<strong style="color:#fca5a5;font-size:15px;">Wyloguj</strong>' +
        '<span style="font-size:12px;color:#C8BFB6;line-height:1.35;">Bezpieczne wylogowanie z panelu administratora</span>' +
      '</button>';

      hubBox.innerHTML =
        '<h3 style="color:#d4af37;margin-bottom:6px;">🎛️ Centrum Zarządzania (Panel Admina)</h3>' +
        '<p style="font-size:13px;color:#C8BFB6;margin-bottom:16px;">Wybierz sekcję, którą chcesz zarządzać. Wszystkie zdjęcia znajdują się w zakładce „Zdjęcia i Albumy”.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">' + cards + '</div>';
    }
  };

  const _origSwitchV32 = window.switchAdmTab;
  window.switchAdmTab = function(n) {
    if (typeof _origSwitchV32 === 'function') _origSwitchV32(n);
    const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
    window.renderDynamicAdminNav(target);
  };

  window.injectFbButtonsInAdmin = function() { return;
    const box = document.getElementById('adminPhotoGrid');
    if (!box || typeof allPhotos === 'undefined') return;
    const srt = [...allPhotos].sort((a, b) => Number(a.photo_number) - Number(b.photo_number));
    box.querySelectorAll('.admin-photo-card').forEach((card, idx) => {
      const p = srt[idx];
      if (!p) return;
      card.querySelectorAll('.btn-fb-publish, .btn-fb-delete, .fb-btn-row').forEach(el => el.remove());
      const gridBtns = card.querySelector('div[style*="grid-template-columns"]');
      if (gridBtns) {
        const hasFbPost = !!(p.fb_post_id && String(p.fb_post_id).trim());
        const delStyle = hasFbPost
          ? 'padding:7px;background:#dc2626;color:#ffffff;border:none;border-radius:4px;font-weight:700;cursor:pointer;'
          : 'padding:7px;background:#374151;color:#9ca3af;border:1px solid #4b5563;border-radius:4px;font-weight:700;cursor:not-allowed;opacity:0.65;';
        gridBtns.insertAdjacentHTML('beforeend',
          '<div class="fb-btn-row" style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;">' +
            '<button type="button" class="btn-fb-publish" onclick="publishPhotoToFacebook(' + p.id + ')" style="padding:7px;background:#1877F2;color:#ffffff;border:none;border-radius:4px;font-weight:700;cursor:pointer;">📢 Upublicznij FB</button>' +
            '<button type="button" class="btn-fb-delete" ' + (hasFbPost ? ('onclick="deletePhotoFromFacebook(' + p.id + ')"') : 'disabled title="Zdjęcie nie zostało jeszcze upublicznione na FB"') + ' style="' + delStyle + '">🗑️ Usuń z FB</button>' +
          '</div>'
        );
      }
    });
  };

  const _origPubFbV32 = window.publishPhotoToFacebook;
  window.publishPhotoToFacebook = async function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph) return alert('Nie znaleziono danych zdjęcia.');
    const descTxt = (ph.description && ph.description.trim()) ? ('Opis: "' + ph.description.trim() + '"') : 'Bez opisu?';
    if (!confirm('Czy na pewno chcesz upublicznić zdjęcie Nr ' + ph.photo_number + ' na Facebooku?\n\n' + descTxt)) return;
    if (typeof _origPubFbV32 === 'function') await _origPubFbV32(photoId);
  };

  window.deletePhotoFromFacebook = async function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph || !ph.fb_post_id) return;
    if (!(await window.jagaDialog('Czy na pewno chcesz USUNĄĆ post ze zdjęciem Nr ' + ph.photo_number + ' z Facebooka?', true))) return;
    alert('Gotowe do podpięcia Webhooka usuwania w kroku 2 (ID posta: ' + ph.fb_post_id + ').');
  };

  setInterval(() => {
    const hubBox = document.getElementById('admTab-hub');
    if (hubBox && hubBox.style.display !== 'none') {
      window.renderDynamicAdminNav('hub');
    }
  }, 1500);
})();

// === CZYSTA NAWIGACJA ADMINA (TYLKO PRZYCISK PANEL ADMINA + COFANIE NA TELEFONIE + "I OPIS") ===
(function(){
  if (window._jagaCleanNavV33) return;
  window._jagaCleanNavV33 = true;
  window._currentAdmSubTab = 'hub';

  window.renderDynamicAdminNav = function(activeTab) {
    window._currentAdmSubTab = activeTab;
    const tabsBar = document.querySelector('#adminPanelBox .admin-tabs');
    if (tabsBar) {
      if (activeTab === 'hub') {
        tabsBar.style.display = 'none';
      } else {
        tabsBar.style.display = 'flex';
        tabsBar.style.justifyContent = 'flex-start';
        tabsBar.style.marginBottom = '12px';
        tabsBar.innerHTML =
          '<button type="button" id="admBtn-hub" class="btn-card btn-card-gold" onclick="switchAdmTab(\'hub\')" style="cursor:pointer;">🎛️ Panel Admina</button>';
      }
    }
  };

  const _origSwitchV33 = window.switchAdmTab;
  window.switchAdmTab = function(n, fromPop) {
    const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
    if (!fromPop && target !== 'hub' && window._currentAdmSubTab === 'hub') {
      try { history.replaceState({ jagaAdmSub: target }, '', '#admin-' + target); } catch (e) {}
    }
    if (typeof _origSwitchV33 === 'function') _origSwitchV33(target);
    window.renderDynamicAdminNav(target);
  };

  window.addEventListener('popstate', function(e) {
    const admView = document.getElementById('view-admin');
    const isAdmVisible = admView && (admView.classList.contains('active') || admView.style.display === 'block');
    if (isAdmVisible && window._currentAdmSubTab && window._currentAdmSubTab !== 'hub') {
      e.stopImmediatePropagation();
      window.switchAdmTab('hub', true);
    }
  }, true);

  const _origPubFbV33 = window.publishPhotoToFacebook;
  window.publishPhotoToFacebook = async function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph) return alert('Nie znaleziono danych zdjęcia.');
    const descTxt = (ph.description && ph.description.trim()) ? ('I Opis: "' + ph.description.trim() + '"') : 'Bez opisu?';
    if (!confirm('Czy na pewno chcesz upublicznić zdjęcie Nr ' + ph.photo_number + ' na Facebooku?\n\n' + descTxt)) return;

    const DEFAULT_HOOK = 'https://hook.eu1.' + 'make.com' + '/6rc98n4qt6ai1udemujgoglrq91ulrvj';
    const webhookUrl = (localStorage.getItem('jaga_fb_webhook_url') || DEFAULT_HOOK).trim();
    const desc = (ph.description && ph.description.trim()) ? ph.description.trim() : 'Nowa realizacja w Jaga-Studio Splotów!';
    const caption = desc + '\n\n✨ Jaga-Studio Splotów • 58-260 Bielawa (dolnośląskie) • Wysyłka cała Polska\n🌐 Zobacz więcej i zamów termin: https://jaga-sploty.pl';

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo_id: ph.id,
          photo_number: ph.photo_number,
          album_name: ph.album_name || 'Ogólny',
          image_url: ph.image_url,
          description: desc,
          caption: caption,
          site_url: 'https://jaga-sploty.pl'
        })
      });
      if (res.ok) {
        alert('✅ Wysłano zdjęcie Nr ' + ph.photo_number + ' wraz z opisem i linkiem do bota Make.com!');
      } else {
        alert('⚠️ Bot odpowiedział błędem HTTP ' + res.status + '.');
      }
    } catch (err) {
      alert('❌ Błąd połączenia z botem: ' + String(err));
    }
  };
})();

// === PRZYWRÓCENIE KAFELKA WYLOGUJ + 2-STOPNIOWE COFANIE NA TELEFONIE W ADMINIE ===
(function(){
  if (window._jagaAdminMobileBackV34) return;
  window._jagaAdminMobileBackV34 = true;

  const ensureLogoutCardInHub = () => {
    const hubBox = document.getElementById('admTab-hub');
    if (!hubBox) return;
    const grid = hubBox.querySelector('div[style*="grid-template-columns"]');
    if (grid && !grid.querySelector('.jaga-hub-logout-btn')) {
      grid.insertAdjacentHTML('beforeend',
        '<button type="button" class="jaga-hub-logout-btn" onclick="adminLogout()" style="text-align:left;background:#261414;border:1.5px solid #ef4444;border-radius:12px;padding:16px;color:#F9F6F0;cursor:pointer;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="font-size:24px;">🚪</div>' +
          '<strong style="color:#fca5a5;font-size:15px;">Wyloguj</strong>' +
          '<span style="font-size:12px;color:#C8BFB6;line-height:1.35;">Bezpieczne wylogowanie z panelu administratora</span>' +
        '</button>'
      );
    }
  };

  const _origNavV34 = window.renderDynamicAdminNav;
  window.renderDynamicAdminNav = function(activeTab) {
    if (typeof _origNavV34 === 'function') _origNavV34(activeTab);
    ensureLogoutCardInHub();
  };

  const _origSwitchV34 = window.switchAdmTab;
  window.switchAdmTab = function(n, fromPop) {
    const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
    if (!fromPop && target !== 'hub') {
      try {
        if (!history.state || history.state.jagaAdmSub !== target) {
          history.replaceState({ jagaAdmSub: target }, '', '#admin-' + target);
        }
      } catch (e) {}
    }
    if (typeof _origSwitchV34 === 'function') _origSwitchV34(target, true);
    ensureLogoutCardInHub();
  };

  window.addEventListener('popstate', function(e) {
    if (document.getElementById('jagaMoveModal') || document.getElementById('jagaDelGroupModal')) {
      e.stopImmediatePropagation();
      window.closeJagaAdminModal?.(true);
      return;
    }
    const admPage = document.getElementById('page-admin');
    const isAdmOpen = admPage && admPage.classList.contains('active');
    if (false && isAdmOpen) {
      e.stopImmediatePropagation();
      window.switchAdmTab('hub', true);
    }
  }, true);

  setInterval(() => {
    const hubBox = document.getElementById('admTab-hub');
    if (hubBox && hubBox.style.display !== 'none') ensureLogoutCardInHub();
  }, 800);
})();

// === PRZYCISK WYLOGUJ TYLKO W GŁÓWNYM PANELU ADMINA (V37) ===
(function(){
  if (window._jagaOnlyHubLogoutV37) return;
  window._jagaOnlyHubLogoutV37 = true;

  window.adminLogout = async function() {
    try { if (typeof sb !== 'undefined' && sb.auth) await sb.auth.signOut(); } catch (e) {}
    window._jagaAdminUnlockedInTab = false;
    window._currentAdmSubTab = 'hub';
    localStorage.removeItem('jaga_adm_dev');
    localStorage.setItem('jaga_owner_device', '0');
    document.documentElement.classList.remove('jaga-adm-ok');
    document.getElementById('jagaLiveVisitorsBox')?.remove();
    if (typeof window.updateAdminUI === 'function') window.updateAdminUI(false);
    if (typeof window.syncAdminNavVisibility === 'function') await window.syncAdminNavVisibility();
    if (typeof window.cleanHeaderAndLayout === 'function') window.cleanHeaderAndLayout();
    if (typeof window.showPage === 'function') window.showPage('home');
  };

  const cleanSubLogout = () => {
    document.querySelectorAll('#adminPanelBox .admin-tabs .jaga-sub-logout-btn').forEach(b => b.remove());
  };

  const _origNav37 = window.renderDynamicAdminNav;
  window.renderDynamicAdminNav = function(activeTab) {
    if (typeof _origNav37 === 'function') _origNav37(activeTab);
    cleanSubLogout();
  };

  setInterval(cleanSubLogout, 250);
  window.addEventListener('load', cleanSubLogout);
})();

// === SYGNAŁ O ODWIEDZINACH NA NOWYM KAFELKU STATYSTYKI (V40) ===
(function(){
  return;
  window._jagaStatsHubTileV40 = true;

  const syncNewStatsTileSignal = () => {
    const oldPill = document.querySelector('#admBtn-stats .jaga-visit-pill, .jaga-visit-pill');
    const cnt = oldPill ? (parseInt(oldPill.textContent.trim(), 10) || 0) : Number(window._unreadVisitsCount || 0);
    window._unreadVisitsCount = cnt;

    const hubBox = document.getElementById('admTab-hub');
    if (!hubBox) return;

    const tile = Array.from(hubBox.querySelectorAll('button')).find(b => /Statystyki/i.test(b.textContent || ''));
    if (!tile) return;

    tile.querySelectorAll('.jaga-hub-visit-pill').forEach(el => el.remove());
    if (cnt > 0) {
      const target = tile.querySelector('strong') || tile;
      target.insertAdjacentHTML('beforeend',
        ' <span class="jaga-hub-visit-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;margin-left:8px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;box-shadow:0 0 8px rgba(220,38,38,0.85);">' + cnt + '</span>'
      );
    }
  };

  setInterval(syncNewStatsTileSignal, 600);
  window.addEventListener('load', () => setTimeout(syncNewStatsTileSignal, 800));
  window.addEventListener('hashchange', () => setTimeout(syncNewStatsTileSignal, 300));
})();
// === FINALNA GWARANCJA: 5 UDERZEŃ W ZDJĘCIE (ADMIN) + UKRYCIE "ZOBACZ ALBUM" NA TELEFONIE ===
(function(){
  if (window._jagaFinalHeroAndAlbumFix) return;
  window._jagaFinalHeroAndAlbumFix = true;

  const removeHomeAlbumBtn = () => {
    document.querySelectorAll('#page-home a, #page-home button').forEach(el => {
      if (/Zobacz Album/i.test(el.textContent || '')) el.remove();
    });
  };
  removeHomeAlbumBtn();
  window.addEventListener('DOMContentLoaded', removeHomeAlbumBtn);
  window.addEventListener('load', removeHomeAlbumBtn);

  const revealAdminNow = () => {
    window._jagaAdminUnlockedInTab = true;
    document.documentElement.classList.add('jaga-adm-ok');
    const b = document.getElementById('nav-admin');
    const li = b ? b.closest('li') : null;
    const isPh = document.documentElement.classList.contains('is-phone');
    if (b) b.style.setProperty('display', isPh ? 'flex' : 'inline-block', 'important');
    if (li) li.style.setProperty('display', isPh ? 'flex' : 'inline-flex', 'important');
    window.cleanHeaderAndLayout?.();
  };

  window.syncAdminNavVisibility = async function() {
    let isLogged = false;
    try {
      if (typeof sb !== 'undefined' && sb?.auth) {
        const { data } = await sb.auth.getSession();
        isLogged = !!data?.session;
      }
    } catch (e) {}
    const show = isLogged || !!window._jagaAdminUnlockedInTab || document.documentElement.classList.contains('jaga-adm-ok');
    if (show) {
      revealAdminNow();
    } else {
      document.documentElement.classList.remove('jaga-adm-ok');
      const b = document.getElementById('nav-admin');
      const li = b ? b.closest('li') : null;
      if (b) b.style.setProperty('display', 'none', 'important');
      if (li) li.style.setProperty('display', 'none', 'important');
      window.cleanHeaderAndLayout?.();
    }
  };

  let tapCount = 0, tapResetTimer = null, lastHit = 0;
  const registerHeroTap = (e) => {
    const target = e.target && e.target.closest ? e.target.closest('#page-home .hero-image-box, .hero-image-box, img[src*="hero-sploty"]') : null;
    if (!target) return;
    const now = Date.now();
    if (now - lastHit < 150) return;
    lastHit = now;
    tapCount++;
    clearTimeout(tapResetTimer);
    tapResetTimer = setTimeout(() => { tapCount = 0; }, 4500);
    if (tapCount >= 5) {
      tapCount = 0;
      revealAdminNow();
    }
  };

  document.addEventListener('pointerup', registerHeroTap, true);
})();
// === MODUŁ KOLAŻY (CZĘŚĆ 1: PEŁNY ZOOM 5X + PRZEWIJANIE + OSOBNY LAJK DLA KAŻDEGO ZDJĘCIA) ===
window.openCollageLightbox = function(itemsData, startIdx, titleBase) { window._lastCollageTrigger = document.activeElement;
  if (!Array.isArray(itemsData) || !itemsData.length) return;
  let idx = Math.max(0, Math.min(itemsData.length - 1, Number(startIdx) || 0));
  document.getElementById('jagaZoomOverlay')?.remove(); setTimeout(() => { if (window._lastCollageTrigger && document.body.contains(window._lastCollageTrigger)) window._lastCollageTrigger.scrollIntoView({ block: 'center' }); }, 120);
  const ov = document.createElement('div');
  ov.id = 'jagaZoomOverlay';
  ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:rgba(10,9,8,0.97);z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;touch-action:none;user-select:none;';
  const nav = itemsData.length > 1 ? '<button type="button" id="jagaColPrev" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);background:rgba(36,31,28,0.92);border:1.5px solid #d4af37;color:#facc15;width:44px;height:44px;border-radius:50%;font-size:22px;font-weight:800;cursor:pointer;z-index:25;">‹</button><button type="button" id="jagaColNext" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:rgba(36,31,28,0.92);border:1.5px solid #d4af37;color:#facc15;width:44px;height:44px;border-radius:50%;font-size:22px;font-weight:800;cursor:pointer;z-index:25;">›</button>' : '';
  ov.innerHTML = '<div id="jagaZoomViewport" style="flex:1;width:100%;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:zoom-in;">' + nav + '<img id="jagaZoomTarget" src="" draggable="false" style="max-width:94%;max-height:94%;object-fit:contain;transform-origin:center center;touch-action:none;pointer-events:none;border-radius:6px;box-shadow:0 12px 40px rgba(0,0,0,0.8);"></div><div style="flex-shrink:0;background:#1e1916;border-top:2px solid #d4af37;padding:12px 16px;color:#eee;z-index:20;"><div style="max-width:860px;margin:0 auto;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;"><strong id="jagaColCounter" style="color:#d4af37;font-size:14px;"></strong><div style="display:flex;align-items:center;gap:8px;"><button type="button" id="jagaColLikeBtn" style="background:rgba(197,155,72,0.16);border:1.5px solid #d4af37;border-radius:8px;padding:6px 12px;font-weight:800;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;"></button><button type="button" id="jagaCloseZoomBtn" style="background:#d4af37;color:#141110;border:none;border-radius:8px;padding:7px 14px;font-weight:800;font-size:13px;cursor:pointer;">✕ Zamknij</button></div></div><div id="jagaColDescBox" style="font-size:14px;line-height:1.4;max-height:14vh;overflow-y:auto;color:#f5f0ea;"></div></div></div>';
  document.body.appendChild(ov);
  document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
  const vp = document.getElementById('jagaZoomViewport'), img = document.getElementById('jagaZoomTarget'), cntEl = document.getElementById('jagaColCounter'), descEl = document.getElementById('jagaColDescBox'), likeBtn = document.getElementById('jagaColLikeBtn');
  const syncSlide = () => {
    const it = itemsData[idx];
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(it.id)) : null;
    const likes = ph ? Number(ph.likes || 0) : Number(it.likes || 0);
    const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]').includes(it.id);
    img.src = it.url;
    cntEl.textContent = titleBase + ' • Ujęcie ' + (idx + 1) + ' z ' + itemsData.length + ' (Nr ' + (it.num || '') + ')';
    const dTxt = (ph?.description ?? it.desc ?? '').trim();
    descEl.innerHTML = dTxt ? escHtml(dTxt) : '<span style="color:#8a827a;font-style:italic;">Brak opisu</span>';
    likeBtn.style.color = liked ? '#facc15' : '#F9F6F0';
    likeBtn.innerHTML = '<span style="font-size:15px;">' + (liked ? '👍' : '🤍') + '</span><span>' + likes + '</span>';
  };
  likeBtn.onclick = async (e) => { e.stopPropagation(); const it = itemsData[idx]; if (typeof window.likePhoto === 'function') { await window.likePhoto(it.id); syncSlide(); } };
  let scale = 1, posX = 0, posY = 0, startDist = 0, startScale = 1, startX = 0, startY = 0, swipeX = 0, isDrag = false, moved = false, tapTs = 0;
  const upd = (sm) => { img.style.transition = sm ? 'transform 0.15s ease-out' : 'none'; img.style.transform = `translate3d(${posX}px,${posY}px,0) scale(${scale})`; vp.style.cursor = scale > 1 ? 'grab' : 'zoom-in'; };
  const go = (d) => { scale = 1; posX = 0; posY = 0; upd(false); idx = (idx + d + itemsData.length) % itemsData.length; syncSlide(); };
  document.getElementById('jagaColPrev')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); go(-1); });
  document.getElementById('jagaColNext')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); go(1); });
  document.getElementById('jagaCloseZoomBtn').onclick = () => window.closeJagaFeed?.(false);
  vp.addEventListener('touchstart', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (e.touches.length === 2) { moved = true; startDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); startScale = scale; } else if (e.touches.length === 1) { tapTs = Date.now(); moved = false; swipeX = e.touches[0].clientX; startX = swipeX - posX; startY = e.touches[0].clientY - posY; } }, { passive: false });
  vp.addEventListener('touchmove', (e) => { e.preventDefault(); if (e.touches.length === 2) { moved = true; const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); scale = Math.min(5, Math.max(1, startScale * (dist / (startDist || 1)))); if (scale <= 1.03) { scale = 1; posX = 0; posY = 0; } upd(false); } else if (e.touches.length === 1) { if (scale > 1) { const nx = e.touches[0].clientX - startX, ny = e.touches[0].clientY - startY; if (Math.hypot(nx - posX, ny - posY) > 6) moved = true; posX = nx; posY = ny; upd(false); } else if (Math.abs(e.touches[0].clientX - swipeX) > 12) moved = true; } }, { passive: false });
  vp.addEventListener('touchend', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (e.touches.length === 0) { const dx = (e.changedTouches[0]?.clientX || swipeX) - swipeX; if (scale <= 1.03 && itemsData.length > 1 && Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); else if (!moved && (Date.now() - tapTs) < 300) window.closeJagaFeed?.(false); } else if (e.touches.length === 1) { startX = e.touches[0].clientX - posX; startY = e.touches[0].clientY - posY; } }, { passive: false });
  vp.addEventListener('wheel', (e) => { e.preventDefault(); scale = Math.min(5, Math.max(1, scale + (e.deltaY < 0 ? 0.35 : -0.35))); if (scale <= 1.03) { scale = 1; posX = 0; posY = 0; } upd(true); }, { passive: false });
  vp.addEventListener('mousedown', (e) => { if (e.target.closest('button')) return; isDrag = true; moved = false; startX = e.clientX - posX; startY = e.clientY - posY; });
  window.addEventListener('mousemove', (e) => { if (!isDrag || scale <= 1) return; const nx = e.clientX - startX, ny = e.clientY - startY; if (Math.hypot(nx - posX, ny - posY) > 5) moved = true; posX = nx; posY = ny; upd(false); });
  window.addEventListener('mouseup', (e) => { if (!isDrag) return; isDrag = false; if (!moved && e.target.closest('#jagaZoomViewport')) window.closeJagaFeed?.(false); });
  syncSlide();
};

// === MODUŁ KOLAŻY (CZĘŚĆ 2: OGÓLNY = WSZYSTKIE ZDJĘCIA + GRUPOWANIE W KATALOGACH) ===
window._jagaBuildAlbumData = function() {
  const isAdm = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));
  const vis = (allPhotos || []).filter(p => isAdm || String(p.album_name || 'Ogólny').split(' / ')[0].trim().toUpperCase() !== 'TEST');
  const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
  const favTab = '\uD83D\uDC4D Ulubione';
  const baseSet = [...new Set([...vis.map(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim())].filter(a => a && a !== 'Ogólny'))];
  const albums = ['Ogólny', favTab, ...baseSet];
  if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) currentAlbum = 'Ogólny';
  const q = (typeof activeSearchQuery !== 'undefined') ? activeSearchQuery : '';
  let flt = [];
  if (q.length > 0) { const baseList = vis.slice().sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0)); flt = baseList.filter((p, idx) => String(p.photo_number || '').replace(/\D/g, '') === q || String(idx + 1) === q); }
  else if (currentAlbum === favTab) flt = vis.filter(p => liked.includes(p.id)).sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
  else if (currentAlbum === 'Ogólny') flt = vis.slice().sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  else flt = vis.filter(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim() === currentAlbum).sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));

  const cards = [], colMap = new Map();
  flt.forEach(p => {
    const raw = String(p.album_name || 'Ogólny').trim();
    if (raw.includes(' / ') && q.length === 0 && currentAlbum !== favTab && currentAlbum !== 'Ogólny') {
      if (!colMap.has(raw)) { const e = { isCollage: true, items: [] }; colMap.set(raw, e); cards.push(e); }
      colMap.get(raw).items.push(p);
    } else cards.push({ isCollage: false, items: [p] });
  });
  return { albums, flt, cards, liked, favTab, q };
};
// === MODUŁ KOLAŻY (CZĘŚĆ 3: RYSOWANIE KART KOLAŻY 1-3 ZDJĘĆ) ===
window.renderAlbum = function() {
  const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
  if (!tabs || !grid || typeof allPhotos === 'undefined' || !window._jagaBuildAlbumData) return;
  grid.style.setProperty('align-items', 'stretch', 'important');
  const { albums, flt, cards, liked, favTab, q } = window._jagaBuildAlbumData();
  tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
  window.lbList = flt.map(p => p.image_url);
  const total = cards.length, flatBtn = 'background:transparent!important;border:none!important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
  grid.innerHTML = cards.length ? cards.map((card, i) => {
    const list = card.items, p = list[0], baseName = String(p.album_name || 'Ogólny').split(' / ')[0].trim();
    const isL = liked.includes(p.id), tc = isL ? '#facc15' : '#8a827a', nc = isL ? '#facc15' : '#C8BFB6';
    const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
    const dObj = list.find(x => x.description && x.description.trim()), dRaw = dObj ? dObj.description.trim() : '', dHtml = dRaw ? escHtml(dRaw) : '';
    if (card.isCollage && list.length >= 2) {
      const itemsJson = escHtml(JSON.stringify(list.map(x => ({ id: x.id, url: x.image_url, num: x.photo_number, likes: x.likes || 0, desc: x.description || '' }))));
      const sub = String(p.album_name || '').split(' / ')[1] || 'Kolaż', lbl = 'Nr ' + (i + 1) + ' z ' + total + ' • ' + sub + ' (' + list.length + ' zdj.)';
      const med = list.length === 2
        ? '<div style="display:grid;grid-template-columns:50% 50%;width:100%;height:220px;min-height:220px;max-height:220px;overflow:hidden;background:#141110;cursor:zoom-in;">' + list.map(x => '<img src="' + x.image_url + '" style="width:100%!important;height:220px!important;min-height:220px!important;max-height:220px!important;object-fit:cover!important;display:block!important;">').join('') + '</div>'
        : '<div style="display:grid;grid-template-columns:50% 50%;grid-template-rows:110px 110px;width:100%;height:220px;min-height:220px;max-height:220px;overflow:hidden;background:#141110;cursor:zoom-in;"><img src="' + list[0].image_url + '" style="grid-row:1/3;width:100%!important;height:220px!important;min-height:220px!important;max-height:220px!important;object-fit:cover!important;display:block!important;"><img src="' + list[1].image_url + '" style="width:100%!important;height:110px!important;min-height:110px!important;max-height:110px!important;object-fit:cover!important;display:block!important;"><img src="' + list[2].image_url + '" style="width:100%!important;height:110px!important;min-height:110px!important;max-height:110px!important;object-fit:cover!important;display:block!important;"></div>';
      return '<div class="album-item" style="display:flex;flex-direction:column;position:relative;"><div class="photo-badge-corner">🧩 Kolaż (' + list.length + ')</div><div onclick="openCollageLightbox(' + itemsJson + ',0,\'' + lbl.replace(/'/g, "\\'") + '\')">' + med + '</div><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + lbl + '</span><span style="color:#8a827a;font-size:0.75rem;">Kliknij, aby powiększyć</span></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + dHtml + '</div></div>';
    }
    const sIdx = window.lbList.indexOf(p.image_url), lbl = (q.length > 0 || currentAlbum === favTab) ? ('Nr ' + p.photo_number + ' • ' + baseName) : ('Nr ' + (i + 1) + ' z ' + total + ' • ' + baseName);
    return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + sIdx + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.84rem;line-height:1.2;">' + lbl + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.35;color:#ddd;scrollbar-width:thin;">' + dHtml + '</div></div>';
  }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (q.length > 0 ? 'Nie ma takiego numeru' : 'Brak zdjęć w wybranym albumie.') + '</p>';
};

// === SYNCHRONIZACJA ZAKŁADKI TEST W ALBUMIE + ROZŁĄCZANIE KOLAŻY U ADMINA ===
window.unmergeCollageGroup = async function(fullColName) {
  const base = String(fullColName || '').split(' / ')[0].trim() || 'Ogólny';
  if (!confirm('Rozłączyć kolaż "' + fullColName + '" na pojedyncze zdjęcia w albumie "' + base + '"?')) return;
  const { error } = await sb.from('photos').update({ album_name: base }).eq('album_name', fullColName);
  if (error) return alert('Błąd: ' + error.message);
  if (typeof loadPhotos === 'function') await loadPhotos(base);
};

(function(){
  const obs = new MutationObserver(() => {
    if (document.documentElement.classList.contains('jaga-adm-ok') && typeof window.renderAlbum === 'function') {
      window.renderAlbum();
    }
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
// === ZARZĄDZANIE FOLDERAMI I KOLAŻAMI (USUWANIE FOLDERU LUB ZE ZDJĘCIAMI + ZMIANA NAZWY KOLAŻU) ===
window.openDeleteGroupDialog = function(groupName, isCollage) {
  if (!groupName || groupName === 'Ogólny') return alert('Album systemowy "Ogólny" nie może zostać usunięty.');
  document.getElementById('jagaDelGroupModal')?.remove();
  const base = String(groupName).split(' / ')[0].trim();
  const list = (allPhotos || []).filter(p => isCollage ? (p.album_name === groupName) : (String(p.album_name || '').split(' / ')[0].trim() === base));
  const ov = document.createElement('div');
  ov.id = 'jagaDelGroupModal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML = '<div style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:18px;width:100%;max-width:380px;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);"><h4 style="color:#facc15;margin:0 0 8px 0;font-size:16px;">🗑️ Usuń: ' + escHtml(groupName) + '</h4><p style="font-size:13px;color:#C8BFB6;margin-bottom:14px;">Liczba zdjęć w tym miejscu: <strong>' + list.length + '</strong>. Wybierz sposób usunięcia:</p><button type="button" id="btnDelFolderOnly" style="width:100%;padding:11px;margin-bottom:8px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:13px;cursor:pointer;">📁 Usuń tylko ' + (isCollage ? 'kolaż' : 'folder') + ' (przenieś zdjęcia do Ogólny)</button><button type="button" id="btnDelFolderAndPhotos" style="width:100%;padding:11px;margin-bottom:10px;border-radius:8px;background:#991b1b;color:#fff;border:1px solid #ef4444;font-weight:800;font-size:13px;cursor:pointer;">🔥 Usuń ' + (isCollage ? 'kolaż' : 'folder') + ' WRAZ ZE ZDJĘCIAMI (' + list.length + ')</button><button type="button" id="btnDelGroupCancel" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button></div>';
  document.body.appendChild(ov);
  document.getElementById('btnDelFolderOnly').onclick = async () => {
    ov.remove();
    if (isCollage) await sb.from('photos').update({ album_name: 'Ogólny' }).eq('album_name', groupName);
    else for (const p of list) await sb.from('photos').update({ album_name: 'Ogólny' }).eq('id', p.id);
    if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
    window.renderCustomAlbumsManager?.();
  };
  document.getElementById('btnDelFolderAndPhotos').onclick = async () => {
    if (!(await window.jagaDialog('Czy na pewno TRWALE usunąć ' + list.length + ' zdjęć wraz z folderem "' + groupName + '"?', true))) return;
    ov.remove();
    const paths = list.map(p => p.storage_path).filter(Boolean);
    if (paths.length) await sb.storage.from('album-photos').remove(paths);
    for (const p of list) await sb.from('photos').delete().eq('id', p.id);
    if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
    window.renderCustomAlbumsManager?.();
  };
  document.getElementById('btnDelGroupCancel').onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
};

window.renameCollageGroup = function(fullColName) {
  const parts = String(fullColName || '').split(' / ');
  const base = parts[0].trim(), oldSub = (parts[1] || '').trim();
  window.openJagaInstantInput('Nowa nazwa kolażu (w ' + base + '):', oldSub, false, async (newSub) => {
    const cleanSub = newSub.replace(/\//g, '-').trim();
    if (!cleanSub || cleanSub === oldSub) return;
    await sb.from('photos').update({ album_name: base + ' / ' + cleanSub }).eq('album_name', fullColName);
    if (typeof loadPhotos === 'function') await loadPhotos(base);
    window.renderCustomAlbumsManager?.();
  });
};
// === WIDOK ZARZĄDZANIA FOLDERAMI I KOLAŻAMI U ADMINA ===
window.renderCustomAlbumsManager = function() {
  const photosTab = document.getElementById('admTab-photos');
  if (!photosTab || typeof allPhotos === 'undefined') return;
  let mgr = document.getElementById('admCustomAlbumsBox');
  if (!mgr) {
    const modHeader = Array.from(photosTab.querySelectorAll('h3')).find(h => /Moderacja zdjęć/i.test(h.textContent || ''));
    const htmlBox = '<div id="admCustomAlbumsBox" style="margin:18px 0 22px;padding:14px;background:#141110;border:1px solid rgba(212,175,55,0.35);border-radius:10px;"></div>';
    if (modHeader) modHeader.insertAdjacentHTML('beforebegin', htmlBox); else photosTab.insertAdjacentHTML('beforeend', htmlBox);
    mgr = document.getElementById('admCustomAlbumsBox');
  }
  const baseFolders = [...new Set(allPhotos.map(p => String(p.album_name || '').split(' / ')[0].trim()).filter(a => a && a !== 'Ogólny'))].sort();
  const collages = [...new Set(allPhotos.map(p => String(p.album_name || '').trim()).filter(a => a.includes(' / ')))].sort();

  const foldersHtml = baseFolders.length ? baseFolders.map(alb => {
    const cnt = allPhotos.filter(p => String(p.album_name || '').split(' / ')[0].trim() === alb).length;
    const safe = alb.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const edBtn = alb === 'TEST' ? '' : '<button type="button" onclick="renameCustomAlbum(\'' + safe + '\')" style="background:#C59B48;color:#141110;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">✏️ Edytuj</button>';
    return '<div style="display:inline-flex;align-items:center;gap:7px;background:#241F1C;border:1px solid #C59B48;border-radius:8px;padding:7px 11px;font-size:13px;"><span>📁 <strong>' + escHtml(alb) + '</strong> (' + cnt + ')</span>' + edBtn + '<button type="button" onclick="openDeleteGroupDialog(\'' + safe + '\',false)" style="background:#991b1b;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">🗑️ Usuń</button></div>';
  }).join('') : '<p style="font-size:13px;color:#8a827a;margin:0;">Brak dodatkowych folderów.</p>';

  const colsHtml = collages.length ? '<h4 style="color:#38bdf8;margin:14px 0 8px;">🧩 Zarządzanie kolażami (zmiana nazwy lub usuwanie)</h4><div style="display:flex;flex-wrap:wrap;gap:8px;">' + collages.map(c => {
    const cnt = allPhotos.filter(p => p.album_name === c).length;
    const safe = c.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return '<div style="display:inline-flex;align-items:center;gap:7px;background:#1e293b;border:1px solid #38bdf8;border-radius:8px;padding:7px 11px;font-size:13px;"><span>🧩 <strong>' + escHtml(c) + '</strong> (' + cnt + '/3)</span><button type="button" onclick="renameCollageGroup(\'' + safe + '\')" style="background:#0284c7;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">✏️ Edytuj</button><button type="button" onclick="openDeleteGroupDialog(\'' + safe + '\',true)" style="background:#991b1b;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">🗑️ Usuń</button></div>';
  }).join('') + '</div>' : '';

  mgr.innerHTML = '<h4 style="color:#d4af37;margin-bottom:10px;">📁 Zarządzanie własnymi albumami (oprócz systemowego „Ogólny”)</h4><div style="display:flex;flex-wrap:wrap;gap:8px;">' + foldersHtml + '</div>' + colsHtml;
};
// === GWARANCJA IDENTYCZNEGO OKNA USUWANIA FOLDERÓW I KOLAŻY NA LAPTOPIE I TELEFONIE ===
window.deleteCustomAlbum = function(albumName) {
  window.openDeleteGroupDialog(albumName, false);
};
setTimeout(() => { if (typeof window.renderCustomAlbumsManager === 'function') window.renderCustomAlbumsManager(); }, 500);

// === OBSLUGA PRZYCISKU WSTECZ DLA RAMEK MODALNYCH (WZORZEC LIGHTBOX) ===
(function(){
  if (window._jagaCleanModalV3) return;
  window._jagaCleanModalV3 = true;

  const lockBgScroll = (lock) => {
    document.documentElement.style.overflow = lock ? 'hidden' : '';
    document.body.style.overflow = lock ? 'hidden' : '';
    document.documentElement.style.overscrollBehavior = lock ? 'none' : '';
    document.body.style.overscrollBehavior = lock ? 'none' : '';
  };

  window.closeJagaAdminModal = function(fromPop) {
    const m1 = document.getElementById('jagaMoveModal');
    const m2 = document.getElementById('jagaDelGroupModal');
    const wasOpen = !!(m1 || m2);
    if (m1) m1.remove();
    if (m2) m2.remove();
    lockBgScroll(false);
    const isPhone = document.documentElement.classList.contains('is-phone'); if (isPhone && wasOpen && !fromPop && history.state && history.state.jagaModal) {
      
    }
  };

  const origMove = window.movePhoto;
  if (typeof origMove === 'function') {
    window.movePhoto = function(id, oldA) {
      const wasOpen = !!document.getElementById('jagaMoveModal');
      origMove(id, oldA);
      const ov = document.getElementById('jagaMoveModal');
      if (!wasOpen && ov) {
        lockBgScroll(true);
        ov.style.overscrollBehavior = 'contain';
        
        const cancelBtn = document.getElementById('jagaMoveCancelBtn');
        if (cancelBtn) cancelBtn.onclick = () => window.closeJagaAdminModal(false);
        ov.onclick = (e) => { if (e.target === ov) window.closeJagaAdminModal(false); };
      }
    };
  }

  const origDel = window.openDeleteGroupDialog;
  if (typeof origDel === 'function') {
    window.openDeleteGroupDialog = function(groupName, isCollage) {
      const wasOpen = !!document.getElementById('jagaDelGroupModal');
      origDel(groupName, isCollage);
      const ov = document.getElementById('jagaDelGroupModal');
      if (!wasOpen && ov) {
        lockBgScroll(true);
        ov.style.overscrollBehavior = 'contain';
        
        const cancelBtn = document.getElementById('btnDelGroupCancel');
        if (cancelBtn) cancelBtn.onclick = () => window.closeJagaAdminModal(false);
        ov.onclick = (e) => { if (e.target === ov) window.closeJagaAdminModal(false); };
      }
    };
  }
})();

// === PODSWIETLANIE AKTYWNEJ ZAKLADKI W MENU GLOWNYM (WIZYTOWKA / OFERTA / ALBUM / ADMIN ITD.) ===
window.syncActiveNavLink = function(pageId) {
  const clean = String(pageId || location.hash || 'home').replace(/^#?(page-)?/, '').trim() || 'home';
  const targetId = 'nav-' + clean;
  document.querySelectorAll('header .nav-links a').forEach(a => {
    const isAct = (a.id === targetId);
    a.classList.toggle('active-link', isAct);
    if (isAct) {
      a.style.setProperty('color', '#facc15', 'important');
      a.style.setProperty('text-decoration', 'underline', 'important');
      a.style.setProperty('text-underline-offset', '6px', 'important');
      a.style.setProperty('text-decoration-thickness', '2px', 'important');
    } else {
      a.blur();
      a.style.setProperty('color', '#F9F6F0', 'important');
      a.style.setProperty('text-decoration', 'none', 'important');
    }
  });
};
document.addEventListener('DOMContentLoaded', () => window.syncActiveNavLink());
window.addEventListener('hashchange', () => window.syncActiveNavLink());

// === PLYNNA ANIMACJA OTWIERANIA I ZAMYKANIA ZDJEC (MALY KAFELEK <-> PELNY EKRAN + RESET ZOOMU 5X) ===
(function(){
  if (window._jagaFlipZoomV2) return;
  window._jagaFlipZoomV2 = true;

  let lastThumbRect = null;
  document.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('.album-item');
    if (item) {
      const img = item.querySelector('img');
      if (img) lastThumbRect = img.getBoundingClientRect();
    }
  }, true);

  const animateOverlayIn = (ov, img) => {
    if (!ov || !img) return;
    ov.style.animation = 'none';
    ov.style.background = 'rgba(10,9,8,0)';
    ov.style.transition = 'background 0.45s ease';
    const r = lastThumbRect;
    const run = () => {
      const ir = img.getBoundingClientRect();
      if (r && ir.width > 10 && ir.height > 10) {
        const dx = (r.left + r.width / 2) - (ir.left + ir.width / 2);
        const dy = (r.top + r.height / 2) - (ir.top + ir.height / 2);
        const sx = Math.max(0.12, r.width / ir.width);
        const sy = Math.max(0.12, r.height / ir.height);
        img.style.transition = 'none';
        img.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) scale(' + sx + ', ' + sy + ')';
        img.style.opacity = '0.35';
        void img.offsetWidth;
        requestAnimationFrame(() => {
          ov.style.background = 'rgba(10,9,8,0.97)';
          img.style.transition = 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease';
          img.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
          img.style.opacity = '1';
        });
      } else {
        img.style.opacity = '0';
        img.style.transform = 'scale(0.35)';
        void img.offsetWidth;
        requestAnimationFrame(() => {
          ov.style.background = 'rgba(10,9,8,0.97)';
          img.style.transition = 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease';
          img.style.transform = 'scale(1)';
          img.style.opacity = '1';
        });
      }
    };
    if (img.complete && img.naturalWidth > 0) run();
    else img.addEventListener('load', run, { once: true });
  };

  const getCurrentScale = (img) => {
    const tr = img?.style?.transform || '';
    const m = tr.match(/scale\(([\d.]+)/);
    return m ? parseFloat(m[1]) : 1;
  };

  const origOpenLb = window.openLightbox;
  window.openLightbox = function(i) {
    origOpenLb?.(i);
    const ov = document.getElementById('jagaZoomOverlay');
    const img = document.getElementById('jagaZoomTarget');
    animateOverlayIn(ov, img);
  };

  const origOpenCol = window.openCollageLightbox;
  window.openCollageLightbox = function(itemsData, startIdx, titleBase) { window._lastCollageTrigger = document.activeElement;
    origOpenCol?.(itemsData, startIdx, titleBase);
    const ov = document.getElementById('jagaZoomOverlay');
    const img = document.getElementById('jagaZoomTarget');
    animateOverlayIn(ov, img);
  };

  const origCloseFeed = window.closeJagaFeed;
  window.closeJagaFeed = function(fromPop) {
    const ov = document.getElementById('jagaZoomOverlay');
    const img = document.getElementById('jagaZoomTarget');
    if (!ov || !img) return origCloseFeed?.(fromPop);
    if (ov.dataset.closing === '1') return;
    ov.dataset.closing = '1';

    const hideChromeBeforeShrink = () => {
      const footer = document.getElementById('jagaZoomFooter') || ov.lastElementChild;
      if (footer && footer.id !== 'jagaZoomViewport') {
        footer.style.transition = 'opacity 0.12s ease';
        footer.style.opacity = '0';
        footer.style.pointerEvents = 'none';
      }
      document.getElementById('jagaColPrev')?.remove();
      document.getElementById('jagaColNext')?.remove();
    };

    const shrinkToThumb = () => {
      hideChromeBeforeShrink();
      const r = lastThumbRect;
      const ir = img.getBoundingClientRect();
      ov.style.transition = 'background 0.42s ease, opacity 0.42s ease';
      ov.style.background = 'rgba(10,9,8,0)';
      if (r && ir.width > 10 && ir.height > 10) {
        const dx = (r.left + r.width / 2) - (ir.left + ir.width / 2);
        const dy = (r.top + r.height / 2) - (ir.top + ir.height / 2);
        const sx = Math.max(0.1, r.width / ir.width);
        const sy = Math.max(0.1, r.height / ir.height);
        img.style.transition = 'transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease';
        img.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) scale(' + sx + ', ' + sy + ')';
        img.style.opacity = '0.15';
      } else {
        img.style.transition = 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease';
        img.style.transform = 'scale(0.25)';
        img.style.opacity = '0';
      }
      setTimeout(() => { origCloseFeed?.(fromPop); }, 440);
    };

    const curScale = getCurrentScale(img);
    if (curScale > 1.04) {
      hideChromeBeforeShrink();
      img.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
      img.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      setTimeout(shrinkToThumb, 290);
    } else {
      shrinkToThumb();
    }
  };
})();

// === INTELIGENTNA KURTYNA INICJALIZACJA... (CZEKA NA PELNE ZALADOWANIE PRZYCISKOW I DANYCH) ===
(function(){
  if (window._jagaSmartInitCurtainV2) return;
  window._jagaSmartInitCurtainV2 = true;

  const triggerFlashOnEl = (el) => {
    if (!el) return;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = 'jagaPageAppear 0.9s cubic-bezier(0.22, 1, 0.36, 1) both';
  };

  window.runWithInitCurtain = async function(taskFn, targetElSelector, minMs) {
    if (document.getElementById('jagaBootCurtain')) {
      if (typeof taskFn === 'function') await taskFn();
      return;
    }
    document.getElementById('jagaSubCurtain')?.remove();
    const cur = document.createElement('div');
    cur.id = 'jagaSubCurtain';
    cur.style.cssText = 'position:fixed;inset:0;background:#141110;z-index:2147483645;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;opacity:1;transition:opacity 0.22s ease;';
    cur.innerHTML =
      '<div style="font-family:\'Playfair Display\',Georgia,serif;font-size:1.35rem;font-weight:700;color:#C59B48;letter-spacing:0.6px;">Jaga-Studio Splotów</div>' +
      '<div style="display:inline-flex;align-items:center;gap:9px;padding:7px 16px;border-radius:999px;border:1px solid rgba(197,155,72,0.45);background:rgba(197,155,72,0.1);color:#F9F6F0;font-size:13px;font-weight:600;">' +
        '<span style="width:10px;height:10px;border-radius:50%;background:#facc15;box-shadow:0 0 10px #facc15;"></span>' +
        '<span>Inicjalizacja...</span>' +
      '</div>';
    document.body.appendChild(cur);

    const t0 = Date.now();
    try {
      if (typeof taskFn === 'function') await taskFn();
    } catch (e) {}
    const waitLeft = Math.max(0, (minMs || 420) - (Date.now() - t0));
    if (waitLeft > 0) await new Promise(r => setTimeout(r, waitLeft));

    const el = targetElSelector ? document.querySelector(targetElSelector) : document.querySelector('.page-view.active');
    triggerFlashOnEl(el);
    cur.style.opacity = '0';
    setTimeout(() => cur.remove(), 230);
  };

  const origSwitchAdm = window.switchAdmTab;
  if (typeof origSwitchAdm === 'function') {
    window.switchAdmTab = function(n, fromPop) {
      const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
      window.runWithInitCurtain(async () => {
        origSwitchAdm(target, fromPop);
        if (target === 'stats' && typeof window.loadAdminStats === 'function') await window.loadAdminStats();
        if (target === 'offer' && typeof window.renderAdminOfferManager === 'function') await window.renderAdminOfferManager();
        if (target === 'lock' && typeof window.buildFullSettingsTab === 'function') await window.buildFullSettingsTab();
        if (target === 'blacklist' && typeof window.loadBlacklist === 'function') await window.loadBlacklist();
      }, '#admTab-' + target, 420);
    };
  }

  document.addEventListener('click', (e) => {
    const subBtn = e.target.closest('#jagaSummarySubTabBtn, #jagaVisitorsSubTabBtn, #jagaDesktopAnalyticsBtn');
    if (!subBtn) return;
    window.runWithInitCurtain(async () => {
      await new Promise(r => setTimeout(r, 260));
    }, '#admTab-stats', 450);
  }, true);
})();

// === CZYSTY FORMULARZ SESJI KLIENTA (CZĘŚĆ 1) ===
(function(){
  const unlock = () => { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; document.documentElement.style.overscrollBehavior = ''; document.body.style.overscrollBehavior = ''; };
  const wrapM = (id) => { document.getElementById(id)?.querySelectorAll('button').forEach(b => { const fn = b.onclick; b.onclick = async function(e) { unlock(); if (fn) await fn.call(this, e); unlock(); window.renderCustomAlbumsManager?.(); }; }); };
  const oDel = window.openDeleteGroupDialog; if (oDel) window.openDeleteGroupDialog = function(g, c) { oDel(g, c); wrapM('jagaDelGroupModal'); };
  const oMov = window.movePhoto; if (oMov) window.movePhoto = function(id, a) { oMov(id, a); wrapM('jagaMoveModal'); };
  const oLoad = window.loadPhotos; if (oLoad) window.loadPhotos = async function(k) { await oLoad(k); unlock(); window.renderCustomAlbumsManager?.(); };
  const bootTs = Date.now(), oRun = window.runWithInitCurtain;
  if (oRun) window.runWithInitCurtain = async function(fn, sel, ms) { if ((Date.now() - bootTs) < 2500 || document.getElementById('jagaBootCurtain')) { if (fn) await fn(); return; } return oRun(fn, sel, ms); };

  const syncPills = () => {
    const cnt = Number(window._unreadVisitsCount || 0);
    document.querySelectorAll('.jaga-visit-pill, .jaga-hub-visit-pill, .jaga-nav-adm-pill').forEach(el => el.remove());
    if (cnt <= 0) return;
    const p = (c) => '<span class="' + c + '" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + cnt + '</span>';
    document.getElementById('nav-admin')?.insertAdjacentHTML('beforeend', p('jaga-nav-adm-pill'));
    document.getElementById('jagaVisitorsSubTabBtn')?.insertAdjacentHTML('beforeend', p('jaga-visit-pill'));
    document.querySelectorAll('#admTab-hub button').forEach(b => { if (/Statystyki/i.test(b.textContent || '')) (b.querySelector('strong') || b).insertAdjacentHTML('beforeend', p('jaga-hub-visit-pill')); });
  };
  window._drawVisitBadges = (c) => { window._unreadVisitsCount = Number(c || 0); syncPills(); };
  window.checkUnreadVisitsBadge = async function() {
    if (typeof sb === 'undefined') return;
    try {
      const [{ data: st }, { data: logs }] = await Promise.all([sb.from('site_settings').select('admin_visits_seen_at').eq('id', 1).maybeSingle(), sb.rpc('jaga_get_visitor_logs')]);
      const seenTs = st?.admin_visits_seen_at ? new Date(st.admin_visits_seen_at).getTime() : 0;
      window._drawVisitBadges((logs || []).filter(v => (new Date(v.last_seen).getTime() || 0) > seenTs).length);
    } catch (x) {}
  };
  const oMark = window.markVisitsAsSeen;
  window.markVisitsAsSeen = async function() { window._drawVisitBadges(0); if (oMark) await oMark.apply(this, arguments); window._drawVisitBadges(0); };
  // replaced-by-or-logic-v85 setInterval(() => window.checkUnreadVisitsBadge(), 10000); setTimeout(() => window.checkUnreadVisitsBadge(), 400);

  const ses = { committed: false, lastLbl: '', lastTs: 0, tag: () => '[SES:' + Date.now() + ']' };
  const commitVisit = async () => {
    if (ses.committed || window.isOwnerDeviceExcluded?.()) return;
    ses.committed = true; localStorage.setItem('jaga_last_visit_ts', String(Date.now()));
    await window.recordVisitorActivity?.('Wejście na stronę ' + ses.tag(), '', true, false);
  };
  window.addEventListener('load', () => setTimeout(() => {
    const lastTs = Number(localStorage.getItem('jaga_last_visit_ts') || 0);
    setTimeout(() => { if (!ses.committed) commitVisit(); }, 2 * 60 * 1000);
  }, 900));
  window._jagaRecordSessionStep = async function(lbl, isC) {
    const now = Date.now(); if (lbl === ses.lastLbl && (now - ses.lastTs) < 1500) return;
    ses.lastLbl = lbl; ses.lastTs = now;
    if (!ses.committed) await commitVisit();
    if (isC) window.recordAdminContact?.(false);
    await window.recordVisitorActivity?.(lbl + ' ' + ses.tag(), '', false, !!isC);
  };
})();

// === CZYSTY FORMULARZ SESJI KLIENTA (CZĘŚĆ 2) ===
(function(){
  const step = (l, c) => window._jagaRecordSessionStep?.(l, c);
  const handleNav = (raw) => {
    const k = String(raw || location.hash || '').replace(/^#?(page-)?/, '').toLowerCase();
    if (k === 'kontakt') step('📞 Kontakt z Adminem (Wejście w Kontakt)', true);
    if (k === 'zamowienia') step('📞 Kontakt z Adminem (Wejście w Zamówienia)', true);
  };
  const oShow = window.showPage; if (oShow) window.showPage = function(id) { oShow(id); handleNav(id); };
  window.addEventListener('hashchange', () => handleNav());
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('a, button, input[type="submit"]'); if (!el || el.closest('#page-admin')) return;
    const h = (el.getAttribute('href') || '').toLowerCase(), oc = (el.getAttribute('onclick') || '').toLowerCase(), t = (el.textContent || el.value || '').trim();
    if (el.id === 'nav-kontakt' || oc.includes("showpage('kontakt')") || oc.includes('showpage("kontakt")') || h === '#kontakt') step('📞 Kontakt z Adminem (Wejście w Kontakt)', true);
    else if (el.id === 'nav-zamowienia' || oc.includes("showpage('zamowienia')") || oc.includes('showpage("zamowienia")') || h === '#zamowienia') step('📞 Kontakt z Adminem (Wejście w Zamówienia)', true);
    else if (h.startsWith('sms:') || oc.includes('sendsms') || /wyślij sms/i.test(t)) step('📞 Kontakt z Adminem (SMS)', true);
    else if (h.startsWith('tel:') || /zadzwoń|telefon/i.test(t)) step('📞 Kontakt z Adminem (Telefon)', true);
    else if (h.startsWith('mailto:') || oc.includes('sendemail') || /wyślij e-?mail/i.test(t)) step('📞 Kontakt z Adminem (E-mail)', true);
    else if (h.includes('wa.me') || h.includes('whatsapp') || el.type === 'submit' || /whatsapp/i.test(t)) step('📞 Kontakt z Adminem (WhatsApp)', true);
    else if (h.includes('facebook.com') || h.includes('fb.com') || /facebook/i.test(t)) step('📞 Kontakt z Adminem (Facebook)', true);
  }, true);

  const getSesTs = (txt) => { const m = String(txt || '').match(/\[SES:(\d+)\]/); return m ? Number(m[1]) : 0; };
  const oVisTab = window.renderVisitorsHistoryTab;
  if (oVisTab) window.renderVisitorsHistoryTab = async function() {
    try { const { data: rList } = await sb.from('reviews').select('author_name, client_ip, client_id').order('created_at', { ascending: false }); window._revAuthorMap = new Map(); (rList || []).forEach(r => { if (r.client_ip && !window._revAuthorMap.has(r.client_ip)) window._revAuthorMap.set(r.client_ip, r.author_name); if (r.client_id && !window._revAuthorMap.has(r.client_id)) window._revAuthorMap.set(r.client_id, r.author_name); }); } catch (x) {}
    return oVisTab.apply(this, arguments);
  };
  const oRow = window._renderVisitorRow;
  if (oRow) window._renderVisitorRow = function(v, isNew, idx) {
    const copy = Object.assign({}, v);
    if (!copy.client_name && window._revAuthorMap) copy.client_name = window._revAuthorMap.get(copy.ip_address) || window._revAuthorMap.get(copy.client_id) || '';
    const cut = Number(window._visitsSeenTs || 0);
    if (Array.isArray(copy.actions)) {
      let list = copy.actions.map(a => Object.assign({}, a, { txt: String(a.txt || '').replace(/\s*\[SES:\d+\]/g, '') }));
      if (isNew && cut > 0) {
        list = copy.actions.filter(a => !getSesTs(a.txt) || getSesTs(a.txt) > cut).map(a => Object.assign({}, a, { txt: String(a.txt || '').replace(/\s*\[SES:\d+\]/g, '') }));
        if (list.some(a => /kontakt z adminem \((sms|whatsapp|e-mail|telefon|facebook)\)/i.test(a.txt))) list = list.filter(a => !/wejście w (kontakt|zamówienia)/i.test(a.txt));
      }
      copy.actions = list; copy.contact_clicks = list.filter(a => /kontakt z adminem/i.test(a.txt)).length;
    }
    const saved = window._visitsSeenTs; window._visitsSeenTs = 0; const html = oRow(copy, isNew, idx); window._visitsSeenTs = saved; return html;
  };
  const st = document.createElement('style'); st.textContent = '#page-admin, #page-admin > *, #page-admin .admin-box { animation: none !important; transform: none !important; filter: none !important; }'; document.head.appendChild(st);
  setInterval(() => {
    const hdr = document.querySelector('header'), hR = hdr ? hdr.getBoundingClientRect() : null, topOff = (hR && hR.bottom > 0 && hR.top >= -2) ? Math.round(hR.bottom) : 0;
    document.querySelectorAll('.jaga-sticky-table-wrap').forEach(wrap => {
      let sp = wrap.querySelector('.jaga-dock-spacer'); if (!sp) { sp = document.createElement('div'); sp.className = 'jaga-dock-spacer'; wrap.prepend(sp); }
      let dock = wrap.querySelector('.jaga-sticky-dock') || document.querySelector('.jaga-sticky-dock[data-owner-wrap="' + (wrap.dataset.wid || '') + '"]'); if (!dock) return;
      if (!wrap.dataset.wid) wrap.dataset.wid = 'w_' + Math.random().toString(36).slice(2, 8); dock.dataset.ownerWrap = wrap.dataset.wid;
      const r = wrap.getBoundingClientRect(), dh = dock.offsetHeight || sp.offsetHeight || 44;
      if (r.width > 0 && r.top < topOff && r.bottom > topOff + dh + 20) { sp.style.height = dh + 'px'; if (dock.parentElement !== document.body) document.body.appendChild(dock); dock.style.cssText = 'position:fixed!important;top:' + topOff + 'px!important;left:' + Math.round(r.left) + 'px!important;width:' + Math.round(r.width) + 'px!important;z-index:2147483000!important;background:#141110!important;box-shadow:0 4px 14px rgba(0,0,0,0.92)!important;border-bottom:1px solid #C59B48!important;'; }
      else { sp.style.height = '0px'; if (dock.parentElement !== wrap) sp.after(dock); dock.style.cssText = 'position:static!important;width:100%!important;z-index:950!important;background:#141110!important;box-shadow:none!important;'; }
    });
  }, 50);
})();

// === BLOKADA TELEMETRII DLA KRÓTKICH POWROTÓW (< 5 MIN / < 2 MIN) ===
(function(){
  const lastTs = Number(localStorage.getItem('jaga_last_visit_ts') || 0);
  window._jagaAllowTelemetry = (!lastTs || (Date.now() - lastTs) > 5 * 60 * 1000);
  if (!window._jagaAllowTelemetry) {
    setTimeout(() => { window._jagaAllowTelemetry = true; }, 2 * 60 * 1000);
  }
  const origPulse = window.sendTelemetryPulse;
  if (typeof origPulse === 'function') {
    window.sendTelemetryPulse = async function(pg, sec, evt) {
      if (!window._jagaAllowTelemetry && !evt) return;
      return origPulse.apply(this, arguments);
    };
  }
  const origStep = window._jagaRecordSessionStep;
  if (typeof origStep === 'function') {
    window._jagaRecordSessionStep = async function(lbl, isC) {
      window._jagaAllowTelemetry = true;
      return origStep.apply(this, arguments);
    };
  }
})();

// === DOMKNIĘCIE PRZYCISKÓW KONTAKTU Z WIZYTÓWKI + 2 MIN OPÓŹNIENIA DLA PUSTYCH WEJŚĆ ===
(function(){
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('a, button');
    if (!el || el.closest('#page-admin')) return;
    const txt = (el.textContent || '').trim();
    if (/Umów termin|Napisz e-mail/i.test(txt)) {
      window._jagaRecordSessionStep?.('📞 Kontakt z Adminem (Wejście w Kontakt)', true);
    }
  }, true);
})();

// === ROZPOZNANIE VPN W STATYSTYKACH + BLOKADA KONTAKTU/ZAMÓWIEŃ DLA VPN ===
(function(){
  const isVpnActive = async () => {
    const isAdm = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));
    if (isAdm) return false;
    const geo = await (window.getExtendedGeoInfo?.() || Promise.resolve({ is_vpn: false }));
    return !!geo.is_vpn;
  };

  const renderVpnWall = (pageId) => {
    const sec = document.getElementById('page-' + pageId);
    if (!sec) return;
    Array.from(sec.children).forEach(ch => { if (ch.id !== 'jagaVpnWallBox') ch.style.display = 'none'; });
    if (document.getElementById('jagaVpnWallBox')) return;
    sec.insertAdjacentHTML('afterbegin',
      '<div id="jagaVpnWallBox" style="max-width:520px;margin:30px auto;background:#1e1916;border:2px solid #ef4444;border-radius:14px;padding:24px;text-align:center;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);">' +
        '<div style="font-size:42px;margin-bottom:10px;">🛡️🚫</div>' +
        '<h3 style="color:#fca5a5;margin:0 0 10px 0;">Wykryto połączenie VPN / Proxy</h3>' +
        '<p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa formularz kontaktowy i składanie zamówień są niedostępne przez sieci VPN lub serwery Proxy. Wyłącz VPN, aby przejść dalej.</p>' +
        '<button type="button" onclick="window._jagaRecheckVpnNow(\'' + pageId + '\')" class="btn-card btn-card-gold" style="justify-content:center;width:100%;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button>' +
      '</div>'
    );
  };

  window._jagaRecheckVpnNow = async function(pageId) {
    window._jagaExtGeo = null;
    if (await isVpnActive()) return alert('Nadal wykrywamy aktywne połączenie VPN/Proxy. Wyłącz VPN i spróbuj ponownie.');
    const sec = document.getElementById('page-' + pageId);
    document.getElementById('jagaVpnWallBox')?.remove();
    if (sec) Array.from(sec.children).forEach(ch => { ch.style.display = ''; });
  };

  const guardContactPages = async (raw) => {
    const k = String(raw || location.hash || '').replace(/^#?(page-)?/, '').toLowerCase();
    if (k !== 'kontakt' && k !== 'zamowienia') return;
    if (await isVpnActive()) {
      renderVpnWall(k);
      window.sendTelemetryPulse?.('', 0, '🛡️ Zablokowano wejście w ' + k.toUpperCase() + ' (wykryto VPN/Proxy)');
    }
  };
  const oShow = window.showPage;
  if (oShow) window.showPage = function(id) { oShow(id); guardContactPages(id); };
  window.addEventListener('hashchange', () => guardContactPages());
  window.addEventListener('load', () => setTimeout(() => guardContactPages(), 600));

  const oRow = window._renderVisitorRow;
  if (oRow) window._renderVisitorRow = function(v, isNew, idx) {
    let html = oRow(v, isNew, idx);
    if (v && v.is_vpn) {
      html = html.replace('</div><button type="button" onclick="deleteVisitorRow', ' <span style="background:#991b1b;color:#fecaca;border:1px solid #ef4444;font-size:10px;padding:1px 5px;border-radius:4px;margin-left:4px;font-weight:800;">🛡️ VPN</span></div><button type="button" onclick="deleteVisitorRow');
    }
    return html;
  };
})();

// === ULEPSZONE WYKRYWANIE VPN / PROXY (IPAPI.IS + STREFY CZASOWE + BAZA) ===
(function(){
  window._jagaDetectVpnFull = async function() {
    if (window._jagaVpnCache !== undefined) return window._jagaVpnCache;
    let isVpn = false;
    try {
      const r = await fetch('https://ipapi.is');
      if (r.ok) {
        const d = await r.json();
        if (d && (d.is_vpn || d.is_proxy || d.is_tor || d.is_datacenter || d.is_abuser)) isVpn = true;
        if (d?.location?.country && /Poland/i.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') && !/Poland/i.test(d.location.country)) isVpn = true;
      }
    } catch (e) {}
    const ext = await (window.getExtendedGeoInfo?.() || Promise.resolve({}));
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (ext.is_vpn || (tz === 'Europe/Warsaw' && ext.country && !/Poland|Polska/i.test(ext.country))) isVpn = true;
    window._jagaVpnCache = isVpn;
    if (isVpn && ext.ip && typeof sb !== 'undefined') {
      sb.from('visitor_logs').update({ is_vpn: true }).eq('ip_address', ext.ip).then(() => {});
    }
    return isVpn;
  };

  window._jagaRecheckVpnNow = async function(pageId) {
    window._jagaExtGeo = null; window._jagaVpnCache = undefined;
    if (await window._jagaDetectVpnFull()) return alert('Nadal wykrywamy aktywne połączenie VPN/Proxy. Wyłącz VPN i spróbuj ponownie.');
    const sec = document.getElementById('page-' + pageId);
    document.getElementById('jagaVpnWallBox')?.remove();
    if (sec) Array.from(sec.children).forEach(ch => { ch.style.display = ''; });
  };

  const guardAll = async (raw) => {
    const isAdm = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));
    if (isAdm) return;
    const k = String(raw || location.hash || '').replace(/^#?(page-)?/, '').toLowerCase();
    if (k !== 'kontakt' && k !== 'zamowienia') return;
    if (await window._jagaDetectVpnFull()) {
      const sec = document.getElementById('page-' + k);
      if (sec) {
        Array.from(sec.children).forEach(ch => { if (ch.id !== 'jagaVpnWallBox') ch.style.display = 'none'; });
        if (!document.getElementById('jagaVpnWallBox')) {
          sec.insertAdjacentHTML('afterbegin', '<div id="jagaVpnWallBox" style="max-width:520px;margin:30px auto;background:#1e1916;border:2px solid #ef4444;border-radius:14px;padding:24px;text-align:center;color:#F9F6F0;"><div style="font-size:42px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;">Wykryto połączenie VPN / Proxy</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa formularz kontaktowy i składanie zamówień są niedostępne przez sieci VPN lub Proxy. Wyłącz VPN, aby przejść dalej.</p><button type="button" onclick="window._jagaRecheckVpnNow(\'' + k + '\')" class="btn-card btn-card-gold" style="justify-content:center;width:100%;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>');
        }
      }
    }
  };
  const oShow = window.showPage; if (oShow) window.showPage = function(id) { oShow(id); guardAll(id); };
  window.addEventListener('hashchange', () => guardAll());
  window.addEventListener('load', () => { setTimeout(() => window._jagaDetectVpnFull(), 1000); setTimeout(() => guardAll(), 600); });
})();

// === NIEZAWODNA BLOKADA KONTAKTU DLA VPN + ZNACZNIK VPN W TABELI ===
(function(){
  const isVpnCountryOrIsp = (country, isp) => {
    const c = String(country || '').trim();
    const s = String(isp || '').toLowerCase();
    const lang = (navigator.language || '').toLowerCase();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (c && !/poland|polska/i.test(c) && (lang.startsWith('pl') || tz === 'Europe/Warsaw')) return true;
    if (/vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(s)) return true;
    return false;
  };

  window._jagaDetectVpnFull = async function() {
    const geo = await (window.getExtendedGeoInfo?.() || Promise.resolve({}));
    const baseGeo = await (window.getVisitorGeoInfo?.() || Promise.resolve({}));
    const country = geo.country || baseGeo.country || '';
    const isp = geo.isp || '';
    return !!(geo.is_vpn || isVpnCountryOrIsp(country, isp));
  };

  const showVpnWall = (k) => {
    const sec = document.getElementById('page-' + k);
    if (!sec) return;
    Array.from(sec.children).forEach(ch => { if (ch.id !== 'jagaVpnWallBox') ch.style.display = 'none'; });
    if (document.getElementById('jagaVpnWallBox')) return;
    sec.insertAdjacentHTML('afterbegin', '<div id="jagaVpnWallBox" style="max-width:520px;margin:30px auto;background:#1e1916;border:2px solid #ef4444;border-radius:14px;padding:24px;text-align:center;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);"><div style="font-size:42px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;">Wykryto połączenie VPN / Proxy</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa formularz kontaktowy i składanie zamówień są niedostępne przez sieci VPN lub serwery Proxy. Wyłącz VPN, aby przejść dalej.</p><button type="button" onclick="window._jagaRecheckVpnNow(\'' + k + '\')" class="btn-card btn-card-gold" style="justify-content:center;width:100%;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>');
  };

  window._jagaRecheckVpnNow = async function(k) {
    window._jagaExtGeo = null; window._jagaGeoCache = null;
    if (await window._jagaDetectVpnFull()) return alert('Nadal wykrywamy aktywne połączenie VPN/Proxy. Wyłącz VPN i spróbuj ponownie.');
    document.getElementById('jagaVpnWallBox')?.remove();
    const sec = document.getElementById('page-' + k);
    if (sec) Array.from(sec.children).forEach(ch => { ch.style.display = ''; });
  };

  const guardContactVpn = async (raw) => {
    const k = String(raw || location.hash || '').replace(/^#?(page-)?/, '').toLowerCase();
    if (k !== 'kontakt' && k !== 'zamowienia') return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (x) {}
    if (await window._jagaDetectVpnFull()) showVpnWall(k);
  };
  const oShow = window.showPage; if (oShow) window.showPage = function(id) { oShow(id); guardContactVpn(id); };
  window.addEventListener('hashchange', () => guardContactVpn());
  window.addEventListener('load', () => setTimeout(() => guardContactVpn(), 500));

  const oRow = window._renderVisitorRow;
  if (oRow) window._renderVisitorRow = function(v, isNew, idx) {
    let html = oRow(v, isNew, idx);
    const vpnFlag = !!(v && (v.is_vpn || isVpnCountryOrIsp(v.country, v.isp)));
    if (vpnFlag && !html.includes('🛡️ VPN')) {
      html = html.replace('<button type="button" onclick="deleteVisitorRow', '<span style="display:inline-block;margin-top:4px;background:#374151;color:#9ca3af;border:1px solid #4b5563;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;">🛡️ VPN</span><button type="button" onclick="deleteVisitorRow');
    }
    return html;
  };
})();

// === MODUL ZARZADZANIA KOLAZAMI W PANELU ADMINA (V42) ===
(function(){
  if (window._jagaCollageFolderManagerV42) return;
  window._jagaCollageFolderManagerV42 = true;
  window._admCollageFolderOpen = false;

  const getCollageGroups = () => {
    const map = new Map();
    (typeof allPhotos !== 'undefined' ? allPhotos : []).forEach(p => {
      const raw = String(p.album_name || '').trim();
      if (!raw.includes(' / ')) return;
      if (!map.has(raw)) map.set(raw, []);
      map.get(raw).push(p);
    });
    return Array.from(map.entries()).map(([full, items]) => {
      items.sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
      const parts = full.split(' / ');
      return {
        full, base: parts[0].trim(), sub: (parts[1] || '').trim(), items,
        likes: items.reduce((s, x) => s + Number(x.likes || 0), 0),
        desc: (items.find(x => x.description && x.description.trim())?.description || '').trim()
      };
    }).sort((a, b) => a.full.localeCompare(b.full, 'pl'));
  };

  window.openCollageFolderView = function() {
    if (!getCollageGroups().length) {
      return alert('Brak kolaży — zrób kolaż (użyj przycisku „Przenieś” przy wybranym zdjęciu, aby utworzyć nowy kolaż).');
    }
    window._admCollageFolderOpen = true;
    window.renderCustomAlbumsManager();
  };

  window.closeCollageFolderView = function() {
    window._admCollageFolderOpen = false;
    window.renderCustomAlbumsManager();
  };

  window.editCollageDescription = function(fullColName) {
    const grp = getCollageGroups().find(g => g.full === fullColName);
    if (!grp) return;
    window.openJagaInstantInput('Opis dla kolażu "' + grp.sub + '":', grp.desc, true, async (clean) => {
      for (const p of grp.items) await sb.from('photos').update({ description: clean }).eq('id', p.id);
      if (typeof loadPhotos === 'function') await loadPhotos(grp.base);
      window.renderCustomAlbumsManager();
    });
  };

  window.moveCollageGroup = function(fullColName) {
    const grp = getCollageGroups().find(g => g.full === fullColName);
    if (!grp) return;
    const baseFolders = [...new Set(['Ogólny', 'TEST', ...(typeof allPhotos !== 'undefined' ? allPhotos : []).map(p => String(p.album_name || '').split(' / ')[0].trim())].filter(Boolean))].sort();
    document.getElementById('jagaMoveModal')?.remove();
    const ov = document.createElement('div');
    ov.id = 'jagaMoveModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;';
    const btns = baseFolders.map(b => {
      const isCur = b === grp.base;
      return '<button type="button" data-target="' + escHtml(b) + '" ' + (isCur ? 'disabled' : '') + ' style="width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:8px;background:' + (isCur ? '#2a2522' : '#141110') + ';border:1px solid ' + (isCur ? '#555' : '#38bdf8') + ';color:' + (isCur ? '#777' : '#F9F6F0') + ';font-size:13px;font-weight:700;cursor:' + (isCur ? 'default' : 'pointer') + ';">📁 ' + escHtml(b) + (isCur ? ' (obecny)' : '') + '</button>';
    }).join('');
    ov.innerHTML =
      '<div style="background:#1e1916;border:1.5px solid #38bdf8;border-radius:14px;padding:18px;width:100%;max-width:380px;color:#F9F6F0;">' +
        '<h4 style="color:#38bdf8;margin:0 0 10px 0;">🧩 Przenieś kolaż "' + escHtml(grp.sub) + '" do folderu:</h4>' +
        '<div style="max-height:35vh;overflow-y:auto;margin-bottom:10px;">' + btns + '</div>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
          '<input type="text" id="jagaColMoveNewFolder" placeholder="Lub wpisz nowy folder..." style="flex:1;padding:9px;border-radius:8px;border:1px solid #C59B48;background:#141110;color:#fff;font-size:12px;">' +
          '<button type="button" id="jagaColMoveNewBtn" style="padding:9px 12px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:700;cursor:pointer;">OK</button>' +
        '</div>' +
        '<button type="button" id="jagaMoveCancelBtn" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
      '</div>';
    document.body.appendChild(ov);
    const applyMove = async (newBase) => {
      const cleanBase = String(newBase || '').replace(/\//g, '-').trim();
      window.closeJagaAdminModal?.(false);
      if (!cleanBase || cleanBase === grp.base) return;
      await sb.from('photos').update({ album_name: cleanBase + ' / ' + grp.sub }).eq('album_name', fullColName);
      if (typeof loadPhotos === 'function') await loadPhotos(cleanBase);
      window.renderCustomAlbumsManager();
    };
    ov.querySelectorAll('button[data-target]').forEach(b => { if (!b.disabled) b.onclick = () => applyMove(b.getAttribute('data-target')); });
    document.getElementById('jagaColMoveNewBtn').onclick = () => applyMove(document.getElementById('jagaColMoveNewFolder').value);
    document.getElementById('jagaMoveCancelBtn').onclick = () => window.closeJagaAdminModal?.(false);
    ov.onclick = (e) => { if (e.target === ov) window.closeJagaAdminModal?.(false); };
  };

  window.publishCollageToFacebook = async function(fullColName) {
    const grp = getCollageGroups().find(g => g.full === fullColName);
    if (!grp || !grp.items.length) return;
    if (!confirm('Czy na pewno chcesz upublicznić kolaż "' + grp.sub + '" (' + grp.items.length + ' zdj.) na Facebooku?')) return;
    if (typeof window.publishPhotoToFacebook === 'function') await window.publishPhotoToFacebook(grp.items[0].id);
  };

  window.openCollageDeleteWizard = function(fullColName) {
    const grp = getCollageGroups().find(g => g.full === fullColName);
    if (!grp) return;
    document.getElementById('jagaDelGroupModal')?.remove();
    const ov = document.createElement('div');
    ov.id = 'jagaDelGroupModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.9);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML =
      '<div id="jagaColDelBox" style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:18px;width:100%;max-width:410px;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);">' +
        '<h4 style="color:#facc15;margin:0 0 8px 0;font-size:16px;">🗑️ Usuwanie kolażu: ' + escHtml(grp.sub) + '</h4>' +
        '<p style="font-size:13px;color:#C8BFB6;margin-bottom:14px;">Wybierz zakres usuwania dla kolażu <strong>' + escHtml(grp.full) + '</strong> (' + grp.items.length + ' zdj.):</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px;">' +
          '<button type="button" id="btnColDelPhoto" style="padding:11px 6px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-weight:800;font-size:12px;cursor:pointer;">🖼️ Zdjęcie</button>' +
          '<button type="button" id="btnColDelFolder" style="padding:11px 6px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:12px;cursor:pointer;">📁 Folder</button>' +
          '<button type="button" id="btnColDelAll" style="padding:11px 6px;border-radius:8px;background:#991b1b;color:#fff;border:1px solid #ef4444;font-weight:800;font-size:12px;cursor:pointer;">🔥 Folder i zdjęcia</button>' +
        '</div>' +
        '<button type="button" id="btnDelGroupCancel" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('btnDelGroupCancel').onclick = () => window.closeJagaAdminModal?.(false);
    ov.onclick = (e) => { if (e.target === ov) window.closeJagaAdminModal?.(false); };

    document.getElementById('btnColDelFolder').onclick = async () => {
      window.closeJagaAdminModal?.(false);
      await sb.from('photos').update({ album_name: 'Ogólny' }).eq('album_name', fullColName);
      if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
      if (!getCollageGroups().length) window._admCollageFolderOpen = false;
      window.renderCustomAlbumsManager();
    };

    document.getElementById('btnColDelAll').onclick = async () => {
      if (!(await window.jagaDialog('Czy na pewno TRWALE usunąć kolaż "' + grp.sub + '" wraz ze wszystkimi zdjęciami (' + grp.items.length + ')?', true))) return;
      window.closeJagaAdminModal?.(false);
      const paths = grp.items.map(p => p.storage_path).filter(Boolean);
      if (paths.length) await sb.storage.from('album-photos').remove(paths);
      for (const p of grp.items) await sb.from('photos').delete().eq('id', p.id);
      if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
      if (!getCollageGroups().length) window._admCollageFolderOpen = false;
      window.renderCustomAlbumsManager();
    };

    const renderPhotoPickerStep = () => {
      const curGrp = getCollageGroups().find(g => g.full === fullColName);
      const box = document.getElementById('jagaColDelBox');
      if (!box) return;
      if (!curGrp || curGrp.items.length === 0) {
        const canRemoveBase = grp.base && grp.base !== 'Ogólny' && grp.base !== 'TEST';
        if (!canRemoveBase) {
          window.closeJagaAdminModal?.(false);
          if (!getCollageGroups().length) window._admCollageFolderOpen = false;
          window.renderCustomAlbumsManager();
          return alert('Wszystkie zdjęcia z kolażu zostały przeniesione do albumu „Ogólny”.');
        }
        box.innerHTML =
          '<h4 style="color:#facc15;margin:0 0 8px 0;font-size:16px;">📁 Kolaż jest już pusty (0 zdjęć)</h4>' +
          '<p style="font-size:13px;color:#C8BFB6;margin-bottom:14px;">Wszystkie zdjęcia wróciły do albumu „Ogólny”. Czy chcesz zostawić folder nadrzędny <strong>' + escHtml(grp.base) + '</strong>?</p>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
            '<button type="button" id="btnKeepBaseYes" style="padding:11px;border-radius:8px;background:#15803d;color:#fff;border:none;font-weight:800;cursor:pointer;">✅ Tak, zostaw folder</button>' +
            '<button type="button" id="btnKeepBaseNo" style="padding:11px;border-radius:8px;background:#991b1b;color:#fff;border:none;font-weight:800;cursor:pointer;">🗑️ Nie, usuń folder</button>' +
          '</div>';
        document.getElementById('btnKeepBaseYes').onclick = () => {
          window.closeJagaAdminModal?.(false);
          if (!getCollageGroups().length) window._admCollageFolderOpen = false;
          window.renderCustomAlbumsManager();
        };
        document.getElementById('btnKeepBaseNo').onclick = async () => {
          window.closeJagaAdminModal?.(false);
          const rest = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').split(' / ')[0].trim() === grp.base);
          for (const p of rest) await sb.from('photos').update({ album_name: 'Ogólny' }).eq('id', p.id);
          if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
          if (!getCollageGroups().length) window._admCollageFolderOpen = false;
          window.renderCustomAlbumsManager();
        };
        return;
      }

      const thumbsHtml = curGrp.items.map(p =>
        '<button type="button" data-rem-pid="' + p.id + '" style="background:#141110;border:1.5px solid #38bdf8;border-radius:10px;padding:6px;color:#F9F6F0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;">' +
          '<img src="' + p.image_url + '" style="width:100%;height:86px;object-fit:cover;border-radius:6px;">' +
          '<span style="font-size:12px;font-weight:700;color:#facc15;">Nr ' + p.photo_number + '</span>' +
          '<span style="font-size:11px;color:#38bdf8;">Wypnij z kolażu</span>' +
        '</button>'
      ).join('');
      box.innerHTML =
        '<h4 style="color:#facc15;margin:0 0 8px 0;font-size:16px;">🖼️ Wybierz zdjęcie do usunięcia z kolażu</h4>' +
        '<p style="font-size:13px;color:#C8BFB6;margin-bottom:12px;">Kliknij ikonkę zdjęcia, aby wypiąć je z kolażu (pozostanie w <strong>Ogólny</strong>). Pozostało: <strong>' + curGrp.items.length + '</strong></p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-bottom:12px;">' + thumbsHtml + '</div>' +
        '<button type="button" id="btnColPhotoDone" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Zakończ</button>';
      box.querySelectorAll('button[data-rem-pid]').forEach(btn => {
        btn.onclick = async () => {
          btn.disabled = true; btn.style.opacity = '0.5';
          await sb.from('photos').update({ album_name: 'Ogólny' }).eq('id', Number(btn.getAttribute('data-rem-pid')));
          if (typeof loadPhotos === 'function') await loadPhotos('Ogólny');
          window.renderCustomAlbumsManager();
          renderPhotoPickerStep();
        };
      });
      document.getElementById('btnColPhotoDone').onclick = () => window.closeJagaAdminModal?.(false);
    };
    document.getElementById('btnColDelPhoto').onclick = renderPhotoPickerStep;
  };

  window.renderCustomAlbumsManager = function() {
    const photosTab = document.getElementById('admTab-photos');
    if (!photosTab || typeof allPhotos === 'undefined') return;
    let mgr = document.getElementById('admCustomAlbumsBox');
    if (!mgr) {
      const modHeader = Array.from(photosTab.querySelectorAll('h3')).find(h => /Moderacja zdjęć/i.test(h.textContent || ''));
      const htmlBox = '<div id="admCustomAlbumsBox" style="margin:18px 0 22px;padding:14px;background:#141110;border:1px solid rgba(212,175,55,0.35);border-radius:10px;"></div>';
      if (modHeader) modHeader.insertAdjacentHTML('beforebegin', htmlBox); else photosTab.insertAdjacentHTML('beforeend', htmlBox);
      mgr = document.getElementById('admCustomAlbumsBox');
    }
    const collages = getCollageGroups();
    if (!collages.length) window._admCollageFolderOpen = false;
    const modHeaderEl = Array.from(photosTab.querySelectorAll('h3')).find(h => /Moderacja zdjęć/i.test(h.textContent || ''));
    const adminGridEl = document.getElementById('adminPhotoGrid');

    if (window._admCollageFolderOpen) {
      if (modHeaderEl) modHeaderEl.style.display = 'none';
      if (adminGridEl) adminGridEl.style.display = 'none';
      const cardsHtml = collages.map(c => {
        const safeFull = c.full.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const thumbs = c.items.slice(0, 3).map(x => '<img src="' + x.image_url + '" style="width:100%;height:140px;object-fit:cover;border-radius:6px;">').join('');
        const colsCss = c.items.length === 1 ? '1fr' : (c.items.length === 2 ? '1fr 1fr' : '1fr 1fr 1fr');
        const hasFb = c.items.some(x => x.fb_post_id && String(x.fb_post_id).trim());
        const delFbStyle = hasFb ? 'padding:7px;background:#dc2626;color:#fff;border:none;border-radius:4px;font-weight:700;cursor:pointer;' : 'padding:7px;background:#374151;color:#9ca3af;border:1px solid #4b5563;border-radius:4px;font-weight:700;cursor:not-allowed;opacity:0.65;';
        return '<div class="admin-photo-card" style="border-color:#38bdf8;">' +
          '<div style="display:grid;grid-template-columns:' + colsCss + ';gap:4px;margin-bottom:8px;">' + thumbs + '</div>' +
          '<div style="font-size:0.85rem;margin-bottom:4px;"><strong style="color:#38bdf8;">🧩 ' + escHtml(c.sub) + '</strong> (' + escHtml(c.base) + ' • ' + c.items.length + '/3) • ♥ ' + c.likes + '</div>' +
          '<div style="font-size:0.78rem;color:#ccc;margin-bottom:8px;">' + (c.desc ? escHtml(c.desc) : '<em>Brak legendy kolażu</em>') + '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">' +
            '<button type="button" onclick="renameCollageGroup(\'' + safeFull + '\')" style="padding:6px;background:#d4af37;color:#141110;border:none;font-weight:700;cursor:pointer;">Edytuj</button>' +
            '<button type="button" onclick="editCollageDescription(\'' + safeFull + '\')" style="padding:6px;cursor:pointer;">Opis</button>' +
            '<button type="button" onclick="moveCollageGroup(\'' + safeFull + '\')" style="padding:6px;cursor:pointer;">Przenieś</button>' +
            '<button type="button" onclick="openCollageDeleteWizard(\'' + safeFull + '\')" style="padding:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">Usuń</button>' +
            '<div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;">' +
              '<button type="button" onclick="publishCollageToFacebook(\'' + safeFull + '\')" style="padding:7px;background:#1877F2;color:#fff;border:none;border-radius:4px;font-weight:700;cursor:pointer;">📢 Upublicznij FB</button>' +
              '<button type="button" ' + (hasFb ? ('onclick="deletePhotoFromFacebook(' + c.items[0].id + ')"') : 'disabled') + ' style="' + delFbStyle + '">🗑️ Usuń z FB</button>' +
            '</div>' +
          '</div></div>';
      }).join('');
      mgr.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;"><h4 style="color:#38bdf8;margin:0;font-size:16px;">🧩 Folder: Kolaże (' + collages.length + ')</h4></div><div class="admin-photo-grid">' + cardsHtml + '</div>';
      return;
    }

    if (modHeaderEl) modHeaderEl.style.display = '';
    if (adminGridEl) adminGridEl.style.display = '';
    const baseFolders = [...new Set(allPhotos.map(p => String(p.album_name || '').split(' / ')[0].trim()).filter(a => a && a !== 'Ogólny'))].sort();
    const foldersHtml = baseFolders.map(alb => {
      const cnt = allPhotos.filter(p => String(p.album_name || '').split(' / ')[0].trim() === alb).length;
      const safe = alb.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const edBtn = alb === 'TEST' ? '' : '<button type="button" onclick="renameCustomAlbum(\'' + safe + '\')" style="background:#C59B48;color:#141110;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">✏️ Edytuj</button>';
      return '<div style="display:inline-flex;align-items:center;gap:7px;background:#241F1C;border:1px solid #C59B48;border-radius:8px;padding:7px 11px;font-size:13px;"><span>📁 <strong>' + escHtml(alb) + '</strong> (' + cnt + ')</span>' + edBtn + '<button type="button" onclick="openDeleteGroupDialog(\'' + safe + '\',false)" style="background:#991b1b;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;">🗑️ Usuń</button></div>';
    }).join('');
    const collageFolderBtn = '<button type="button" onclick="openCollageFolderView()" style="display:inline-flex;align-items:center;gap:8px;background:#1e293b;border:1.5px solid #38bdf8;border-radius:8px;padding:8px 14px;color:#e0f2fe;font-size:13px;font-weight:800;cursor:pointer;"><span>🧩 Kolaże (' + collages.length + ')</span><span style="color:#38bdf8;">Otwórz →</span></button>';
    mgr.innerHTML = '<h4 style="color:#d4af37;margin-bottom:10px;">📁 Zarządzanie własnymi albumami i kolażami</h4><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' + collageFolderBtn + foldersHtml + '</div>';
  };
  setTimeout(() => { if (typeof window.renderCustomAlbumsManager === 'function') window.renderCustomAlbumsManager(); }, 350);
})();

// === PRZENIESIENIE PLAKIETKI VPN POD NAZWE KLIENTA + ANALIZA STREFY PL (V56) ===
(function(){
  if (window._jagaVpnBadgeUnderNameV56) return;
  window._jagaVpnBadgeUnderNameV56 = true;

  const isVpnDetected = (v) => {
    if (!v) return false;
    if (v.is_vpn) return true;
    const c = String(v.country || '').trim();
    const s = String(v.isp || '').toLowerCase();
    const d = v.device_info || {};
    const tz = String(d.tz || '');
    const lg = String(d.lang || '').toLowerCase();
    if (c && !/poland|polska/i.test(c) && (tz === 'Europe/Warsaw' || lg.startsWith('pl'))) return true;
    if (/vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(s)) return true;
    return false;
  };

  const prevRenderRow = window._renderVisitorRow;
  if (typeof prevRenderRow === 'function') {
    window._renderVisitorRow = function(v, isNew, idx) {
      let html = prevRenderRow(v, isNew, idx);
      html = html.replace(/<span[^>]*>\s*🛡️\s*VPN\s*<\/span>/g, '');
      if (isVpnDetected(v)) {
        const d = v.device_info || {};
        const tzInfo = (d.tz === 'Europe/Warsaw' || String(d.lang || '').toLowerCase().startsWith('pl')) ? ' • PL' : '';
        const vpnBadge = '<div style="margin-top:4px;"><span style="display:inline-block;background:#374151;color:#9ca3af;border:1px solid #4b5563;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;">🛡️ VPN' + tzInfo + '</span></div>';
        html = html.replace(/(<\/span>(?:<span[^>]*🚫 BAN<\/span>)?)(<\/td>)/, '$1' + vpnBadge + '$2');
      }
      return html;
    };
  }
})();

// === POPRAWKA POZYCJI PLAKIETKI VPN POD NAZWA KLIENTA (BEZ ZNIKANIA PO KLIKNIECIU LP) ===
(function(){
  const prevRowFn = window._renderVisitorRow;
  if (typeof prevRowFn === 'function') {
    window._renderVisitorRow = function(v, isNew, idx) {
      let html = prevRowFn(v, isNew, idx);
      const vpnMatch = html.match(/<div style="margin-top:4px;"><span[^>]*>🛡️ VPN[^<]*<\/span><\/div>/);
      if (vpnMatch) {
        const badgeBlock = vpnMatch[0];
        html = html.replace(badgeBlock, '');
        html = html.replace(/(<td[^>]*>(?:<span style="color:#777;">Gość<\/span>|[^<]+)<span[^>]*>(?:Nowa|Ponowna[^<]*)<\/span>(?:<span[^>]*🚫 BAN<\/span>)?)(<\/td>)/, '$1' + badgeBlock + '$2');
      }
      return html;
    };
  }
})();

// === GLOBALNA BLOKADA WEJSCIA I PRZELACZANIA PODSTRON DLA VPN + ZAPIS STATYSTYK (V57) ===
(function(){
  return;
  window._jagaGlobalVpnBlockV57 = true;

  const showFullVpnLock = () => {
    if (document.getElementById('jagaGlobalVpnOverlay')) return;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const ov = document.createElement('div');
    ov.id = 'jagaGlobalVpnOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#141110;z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    ov.innerHTML =
      '<div style="max-width:480px;width:100%;background:#1e1916;border:2px solid #ef4444;border-radius:16px;padding:26px 20px;text-align:center;color:#F9F6F0;box-shadow:0 16px 45px rgba(0,0,0,0.9);">' +
        '<div style="font-size:44px;margin-bottom:10px;">🛡️🚫</div>' +
        '<h3 style="color:#fca5a5;margin:0 0 10px 0;font-size:19px;">Dostęp zablokowany (Wykryto VPN / Proxy)</h3>' +
        '<p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa strona <strong>Jaga-Studio Splotów</strong> nie obsługuje połączeń przez sieci VPN ani serwery Proxy. Wyłącz VPN, aby przeglądać ofertę, album i opinie.</p>' +
        '<button type="button" id="btnRecheckGlobalVpn" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('btnRecheckGlobalVpn').onclick = () => checkGlobalVpnEntry(true);
  };

  let lastLoggedVpnIp = '';
  const checkGlobalVpnEntry = async (isRecheck) => {
    if (typeof sb === 'undefined') return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (e) {}
    if (window.isOwnerDeviceExcluded?.()) return;
    window._jagaExtGeo = null; window._jagaGeoCache = null; window._jagaVpnCache = undefined;
    const isVpn = await (window._jagaDetectVpnFull?.() || Promise.resolve(false));
    if (!isVpn) {
      lastLoggedVpnIp = '';
      document.getElementById('jagaGlobalVpnOverlay')?.remove();
      document.documentElement.style.overflow = ''; document.body.style.overflow = '';
      if (isRecheck) alert('Połączenie zweryfikowane poprawnie. Witamy na stronie!');
      return;
    }
    const curIp = window._jagaExtGeo?.ip || window._jagaGeoCache?.ip || 'VPN';
    if (curIp !== lastLoggedVpnIp) {
      lastLoggedVpnIp = curIp;
      localStorage.setItem('jaga_last_visit_ts', String(Date.now()));
      await window.recordVisitorActivity?.('🛡️ Próba wejścia z VPN (zablokowano stronę: ' + '#home' + ') [SES:' + Date.now() + ']', '', true, false);
      await window.sendTelemetryPulse?.('Blokada VPN (' + '#home' + ')', 0, '🛡️ Zablokowano wejście na stronę (VPN/Proxy)');
    }
    showFullVpnLock();
  };

  window.addEventListener('load', () => setTimeout(() => checkGlobalVpnEntry(false), 600));
  window.addEventListener('hashchange', () => checkGlobalVpnEntry(false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkGlobalVpnEntry(false); });
  setInterval(() => { if (document.visibilityState === 'visible') checkGlobalVpnEntry(false); }, 25000);
})();

// === SZYBKA WERYFIKACJA VPN (0ms + TIMEOUT 1.2s + OCHRONA AKCJI W LOCIE - V58) ===
(function(){
  return;
  window._jagaFastVpnV58 = true;
  let verifyingNow = false, lastVpnIp = '';

  const showLockNow = () => {
    if (document.getElementById('jagaGlobalVpnOverlay')) return;
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    const ov = document.createElement('div'); ov.id = 'jagaGlobalVpnOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#141110;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    ov.innerHTML = '<div style="max-width:480px;width:100%;background:#1e1916;border:2px solid #ef4444;border-radius:16px;padding:26px 20px;text-align:center;color:#F9F6F0;box-shadow:0 16px 45px rgba(0,0,0,0.9);"><div style="font-size:44px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;font-size:19px;">Dostęp zablokowany (Wykryto VPN / Proxy)</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa strona <strong>Jaga-Studio Splotów</strong> nie obsługuje połączeń przez sieci VPN ani serwery Proxy. Wyłącz VPN, aby przeglądać ofertę, album i opinie.</p><button type="button" id="btnRecheckFastVpn" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>';
    document.body.appendChild(ov);
    document.getElementById('btnRecheckFastVpn').onclick = () => fastVerify(true);
  };

  if (sessionStorage.getItem('jaga_vpn_active') === '1') showLockNow();

  const probeIpFast = async () => {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 1200);
    try {
      const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(tid);
      if (!r.ok) return null;
      const d = await r.json();
      if (!d || d.success === false) return null;
      const sec = d.security || {}, conn = d.connection || {};
      const isp = String(conn.isp || conn.org || '');
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const lang = (navigator.language || '').toLowerCase();
      const vpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lang.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(isp));
      return { ip: d.ip || '', city: d.city || '', country: d.country || '', isp, vpn };
    } catch (e) { clearTimeout(tid); return null; }
  };

  const fastVerify = async (isManual) => {
    if (verifyingNow) return;
    if (window.isOwnerDeviceExcluded?.() || Object.keys(localStorage).some(k => k.includes('auth-token'))) return;
    verifyingNow = true;
    try {
      const info = await probeIpFast();
      if (!info) return;
      if (!info.vpn) {
        lastVpnIp = ''; sessionStorage.removeItem('jaga_vpn_active');
        document.getElementById('jagaGlobalVpnOverlay')?.remove();
        document.documentElement.style.overflow = ''; document.body.style.overflow = '';
        if (isManual) alert('Połączenie zweryfikowane poprawnie!');
        return;
      }
      sessionStorage.setItem('jaga_vpn_active', '1');
      showLockNow();
      if (info.ip && info.ip !== lastVpnIp) {
        lastVpnIp = info.ip;
        window.recordVisitorActivity?.('🛡️ Próba wejścia z VPN (zablokowano stronę: ' + '#home' + ') [SES:' + Date.now() + ']', '', true, false);
        window.sendTelemetryPulse?.('Blokada VPN (' + '#home' + ')', 0, '🛡️ Zablokowano wejście na stronę (VPN/Proxy)');
      }
    } finally { verifyingNow = false; }
  };

  document.addEventListener('click', (e) => { if (verifyingNow && !e.target.closest('#jagaGlobalVpnOverlay')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  fastVerify(false);
  window.addEventListener('hashchange', () => fastVerify(false));
  window.addEventListener('online', () => fastVerify(false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') fastVerify(false); });
  setInterval(() => { if (document.visibilityState === 'visible') fastVerify(false); }, 8000);
})();

// === ZERO-MS BLOKADA INTERAKCJI PRZY ZMIANIE OKNA I WYSYLANIU FORMULARZY (V59) ===
(function(){
  return;
  window._jagaZeroMsVpnV59 = true;
  let lockPending = false, lastIp59 = '';

  const isExcluded = () => !!(window.isOwnerDeviceExcluded?.() || Object.keys(localStorage).some(k => k.includes('auth-token')));

  const openVpnWall59 = () => {
    try { document.activeElement?.blur(); } catch (e) {}
    if (document.getElementById('jagaGlobalVpnOverlay')) return;
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    const ov = document.createElement('div'); ov.id = 'jagaGlobalVpnOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#141110;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    ov.innerHTML = '<div style="max-width:480px;width:100%;background:#1e1916;border:2px solid #ef4444;border-radius:16px;padding:26px 20px;text-align:center;color:#F9F6F0;box-shadow:0 16px 45px rgba(0,0,0,0.9);"><div style="font-size:44px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;font-size:19px;">Dostęp zablokowany (Wykryto VPN / Proxy)</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Ze względów bezpieczeństwa strona <strong>Jaga-Studio Splotów</strong> nie obsługuje połączeń przez sieci VPN ani serwery Proxy. Wyłącz VPN, aby korzystać ze strony.</p><button type="button" id="btnRecheckVpn59" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>';
    document.body.appendChild(ov);
    document.getElementById('btnRecheckVpn59').onclick = () => checkVpnStrict(true);
  };

  const checkVpnStrict = async (manual) => {
    if (isExcluded()) { lockPending = false; return false; }
    lockPending = true;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1100);
    try {
      const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(t);
      const d = r.ok ? await r.json() : null;
      if (d && d.success !== false) {
        const sec = d.security || {}, conn = d.connection || {}, isp = String(conn.isp || conn.org || '');
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
        const vpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(isp));
        if (vpn) {
          sessionStorage.setItem('jaga_vpn_active', '1');
          openVpnWall59();
          if (d.ip && d.ip !== lastIp59) {
            lastIp59 = d.ip;
            window.recordVisitorActivity?.('🛡️ Próba wejścia z VPN (zablokowano: ' + '#home' + ') [SES:' + Date.now() + ']', '', true, false);
            window.sendTelemetryPulse?.('Blokada VPN (' + '#home' + ')', 0, '🛡️ Zablokowano wejście na stronę (VPN/Proxy)');
          }
          return true;
        }
        lastIp59 = ''; sessionStorage.removeItem('jaga_vpn_active');
        document.getElementById('jagaGlobalVpnOverlay')?.remove();
        document.documentElement.style.overflow = ''; document.body.style.overflow = '';
        if (manual) alert('Połączenie zweryfikowane poprawnie!');
      }
      return false;
    } catch (e) { clearTimeout(t); return false; }
    finally { lockPending = false; }
  };

  const freezeIfNotAdmin = () => { if (!isExcluded()) lockPending = true; };
  window.addEventListener('blur', freezeIfNotAdmin);
  window.addEventListener('focus', () => checkVpnStrict(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) freezeIfNotAdmin(); else checkVpnStrict(false); });
  ['pointerdown', 'click', 'submit', 'keydown'].forEach(ev => {
    document.addEventListener(ev, (e) => {
      if (e.target?.closest?.('#jagaGlobalVpnOverlay')) return;
      if (sessionStorage.getItem('jaga_vpn_active') === '1' || lockPending) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (sessionStorage.getItem('jaga_vpn_active') === '1') openVpnWall59();
        else checkVpnStrict(false);
      }
    }, true);
  });
})();

// === BEZWARUNKOWY REJESTRATOR PELNYCH DANYCH VPN DO PELNEJ ANALITYKI (V60) ===
(function(){
  return;
  window._jagaVpnForensicsV60 = true;

  window.logVpnForensicsAlways = async function(d, pageHash) {
    if (typeof sb === 'undefined' || !d || !d.ip) return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (e) {}
    const cid = window.getJagaClientId?.() || '';
    const conn = d.connection || {}, sec = d.security || {};
    const isp = String(conn.isp || conn.org || '');
    const asn = conn.asn ? ('AS' + conn.asn) : '';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lg = navigator.language || '';
    const flags = [sec.vpn && 'VPN', sec.proxy && 'Proxy', sec.tor && 'Tor', sec.hosting && 'Datacenter'].filter(Boolean).join(', ') || 'Wykryto heurystycznie';
    const dev = {
      type: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Telefon' : 'Komputer',
      os: navigator.platform || '', browser: navigator.userAgent.slice(0, 65),
      screen: screen.width + 'x' + screen.height, lang: lg, tz: tz,
      vpn_details: { ip: d.ip, city: d.city || '', region: d.region || '', country: d.country || '', postal: d.postal || '', isp, asn, flags, page: pageHash || '#home', at: new Date().toLocaleString('pl-PL') }
    };
    const key = cid ? ('CID:' + cid) : ('IP:' + d.ip);
    const evtTxt = '🛡️ VPN [' + d.ip + ' | ' + (d.country || '?') + ', ' + (d.city || '?') + ' | ' + (isp || 'ISP?') + ' | Flagi: ' + flags + ' | Strefa: ' + tz + ']';
    try {
      await Promise.resolve();
    } catch (e) {}
  };

  const origFetch = window.fetch;
  window.fetch = async function(res, init) {
    const resp = await origFetch.apply(this, arguments);
    try {
      if (typeof res === 'string' && res.includes('ipwho.is') && resp.ok) {
        const clone = resp.clone();
        clone.json().then(d => {
          if (!d || d.success === false) return;
          const sec = d.security || {}, conn = d.connection || {}, isp = String(conn.isp || conn.org || '');
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
          const isVpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(isp));
          if (isVpn) window.logVpnForensicsAlways(d, location.hash || '#home');
        }).catch(() => {});
      }
    } catch (e) {}
    return resp;
  };
})();

// === GWARANCJA ZAPISU STATYSTYK VPN W BAZIE (V61) ===
(function(){
  return;
  window._jagaVpnSaveGuaranteeV61 = true;

  window.logVpnForensicsAlways = async function(d, pageHash) {
    if (typeof sb === 'undefined' || !d || !d.ip) return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (e) {}
    const cid = window.getJagaClientId?.() || ('KL-' + Date.now().toString(36).toUpperCase());
    const conn = d.connection || {}, sec = d.security || {};
    const isp = String(conn.isp || conn.org || ''), asn = conn.asn ? ('AS' + conn.asn) : '';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = navigator.language || '';
    const flags = [sec.vpn && 'VPN', sec.proxy && 'Proxy', sec.tor && 'Tor', sec.hosting && 'Datacenter'].filter(Boolean).join(', ') || 'Wykryto heurystycznie';
    const key = 'IP:' + d.ip;
    const savedName = (localStorage.getItem('jaga_saved_author_name') || '').trim();
    const evtTxt = '🛡️ Próba wejścia z VPN [' + d.ip + ' | ' + (d.country || '?') + ', ' + (d.city || '?') + ' | ' + (isp || 'ISP?') + ' | Flagi: ' + flags + ' | Strefa: ' + tz + '] [SES:' + Date.now() + ']';
    const dev = {
      type: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Telefon' : 'Komputer',
      os: navigator.platform || '', browser: navigator.userAgent.slice(0, 65),
      screen: screen.width + 'x' + screen.height, lang: lg, tz: tz,
      vpn_details: { ip: d.ip, city: d.city || '', region: d.region || '', country: d.country || '', postal: d.postal || '', isp, asn, flags, page: pageHash || '#home', at: new Date().toLocaleString('pl-PL') }
    };
    try {
      await Promise.resolve();
      await Promise.resolve();
    } catch (e) {}
  };
})();

// === BEZPOSREDNI ZAPIS KAZDEJ PROBY VPN Z AWAIT DO SUPABASE (V62) ===
(function(){
  return;
  window._jagaVpnDirectSaveV62 = true;
  let lastSavedVpnKey = '';

  const checkAndRecordVpnNow = async () => {
    if (typeof sb === 'undefined') return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (e) {}
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 1400);
    try {
      const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(tid);
      if (!r.ok) return;
      const d = await r.json();
      if (!d || d.success === false || !d.ip) return;
      const sec = d.security || {}, conn = d.connection || {}, isp = String(conn.isp || conn.org || '');
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
      const isVpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(isp));
      if (!isVpn) { lastSavedVpnKey = ''; return; }
      const tag = d.ip + '@' + '#home';
      if (tag === lastSavedVpnKey) return;
      lastSavedVpnKey = tag;
      await window.logVpnForensicsAlways?.(d, location.hash || '#home');
    } catch (e) { clearTimeout(tid); }
  };

  setTimeout(checkAndRecordVpnNow, 300);
  window.addEventListener('hashchange', checkAndRecordVpnNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkAndRecordVpnNow(); });
  window.addEventListener('focus', checkAndRecordVpnNow);
})();

// === SCALANIE PROBY VPN POD WSPOLNY KLUCZ KLIENTA BEZ DUBLOWANIA (V63) ===
(function(){
  return;
  window._jagaVpnMergeClientV63 = true;

  window.logVpnForensicsAlways = async function(d, pageHash) {
    if (typeof sb === 'undefined' || !d || !d.ip) return;
    try { const { data } = await sb.auth.getSession(); if (data?.session) return; } catch (e) {}
    const cid = window.getJagaClientId?.() || ('KL-' + Date.now().toString(36).toUpperCase());
    const conn = d.connection || {}, sec = d.security || {};
    const isp = String(conn.isp || conn.org || ''), asn = conn.asn ? ('AS' + conn.asn) : '';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = navigator.language || '';
    const flags = [sec.vpn && 'VPN', sec.proxy && 'Proxy', sec.tor && 'Tor', sec.hosting && 'Datacenter'].filter(Boolean).join(', ') || 'Wykryto heurystycznie';
    const savedName = (localStorage.getItem('jaga_saved_author_name') || '').trim();
    const realIp = (localStorage.getItem('jaga_last_clean_ip') || '').trim();
    const key = realIp ? ('IP:' + realIp) : (cid ? ('CID:' + cid) : ('IP:' + d.ip));
    const evtTxt = '🛡️ VPN [' + d.ip + ' | ' + (d.country || '?') + ', ' + (d.city || '?') + ' | ' + (isp || 'ISP?') + ' | Flagi: ' + flags + '] [SES:' + Date.now() + ']';
    const dev = {
      type: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Telefon' : 'Komputer',
      os: navigator.platform || '', browser: navigator.userAgent.slice(0, 65),
      screen: screen.width + 'x' + screen.height, lang: lg, tz: tz,
      vpn_details: { ip: d.ip, city: d.city || '', region: d.region || '', country: d.country || '', postal: d.postal || '', isp, asn, flags, page: pageHash || '#home', at: new Date().toLocaleString('pl-PL') }
    };
    try {
      await Promise.resolve();
      await Promise.resolve();
    } catch (e) {}
  };

  window.addEventListener('load', () => {
    setTimeout(async () => {
      try {
        const g = await (window.getExtendedGeoInfo?.() || Promise.resolve({}));
        if (g.ip && !g.is_vpn && /poland|polska/i.test(g.country || '')) localStorage.setItem('jaga_last_clean_ip', g.ip);
      } catch (e) {}
    }, 1500);
  });
})();

// === UKRYWANIE W HISTORII BEZ KASOWANIA Z PELNEJ ANALITYKI + ZERO CACHE PO WYLACZENIU VPN (V64) ===
(function(){
  if (window._jagaV64Fixes) return;
  window._jagaV64Fixes = true;

  const clearAllVpnCaches = () => {
    sessionStorage.removeItem('jaga_vpn_active');
    window._jagaVpnCache = false;
    window._jagaExtGeo = null;
    window._jagaGeoCache = null;
    document.getElementById('jagaGlobalVpnOverlay')?.remove();
    document.querySelectorAll('[id*="vpn" i][id*="lock" i], [id*="vpn" i][id*="overlay" i]').forEach(el => el.remove());
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  };

  const origDetect = window._jagaDetectVpnFull;
  window._jagaDetectVpnFull = async function() {
    if (sessionStorage.getItem('jaga_vpn_active') !== '1' && window._jagaVpnCache === false) return false;
    const res = await origDetect?.();
    if (!res) clearAllVpnCaches();
    return !!res;
  };

  document.addEventListener('click', (e) => {
    if (e.target?.id === 'btnRecheckVpn59' || e.target?.id === 'btnRecheckFastVpn' || e.target?.id === 'btnRecheckGlobalVpn') {
      clearAllVpnCaches();
    }
  }, true);

  document.addEventListener('click', async (e) => {
    const btn = e.target?.closest?.('button[type="submit"], #btnSubmitReview, #btnSendWa, #btnSendSms, #btnSendMail, .btn-submit-order');
    if (!btn || btn.dataset.vpnVerified === '1') return;
    if (window.isOwnerDeviceExcluded?.() || Object.keys(localStorage).some(k => k.includes('auth-token'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 1100);
    try {
      const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' }); clearTimeout(t);
      const d = r.ok ? await r.json() : null;
      const sec = d?.security || {}, conn = d?.connection || {}, isp = String(conn.isp || conn.org || '');
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
      const isVpn = !!(d && d.success !== false && (sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(isp)));
      if (isVpn) {
        sessionStorage.setItem('jaga_vpn_active', '1');
        await window.logVpnForensicsAlways?.(d, location.hash || '#home');
        window.dispatchEvent(new Event('focus'));
        return;
      }
      clearAllVpnCaches();
      btn.dataset.vpnVerified = '1'; btn.click(); setTimeout(() => { delete btn.dataset.vpnVerified; }, 800);
    } catch (err) { clearTimeout(t); btn.dataset.vpnVerified = '1'; btn.click(); }
  }, true);

  const origDelRow = window.deleteVisitorRow;
  window.deleteVisitorRow = async function(id) {
    if (!(await window.jagaDialog('Usunąć ten wpis z Historii odwiedzających? (Dane pozostaną zachowane w Pełnej analityce)', true))) return;
    const hidden = JSON.parse(localStorage.getItem('jaga_hidden_hist_ids') || '[]');
    if (!hidden.includes(String(id))) { hidden.push(String(id)); localStorage.setItem('jaga_hidden_hist_ids', JSON.stringify(hidden)); }
    document.querySelector('tr[data-vid="' + id + '"]')?.remove();
    document.querySelector('tr[data-vdet="' + id + '"]')?.remove();
  };

  const origRow64 = window._renderVisitorRow;
  if (typeof origRow64 === 'function') {
    window._renderVisitorRow = function(v, isNew, idx) {
      const hidden = JSON.parse(localStorage.getItem('jaga_hidden_hist_ids') || '[]');
      if (v && !isNew && hidden.includes(String(v.id))) return '';
      return origRow64(v, isNew, idx);
    };
  }
})();



// === PRAWIDLOWY LICZNIK COMMITOW jagaSploty/jaga-sploty + NATYCHMIASTOWE USUWANIE W HISTORII (V70) ===
(function(){
  if (window._jagaV70FinalClean) return;
  window._jagaV70FinalClean = true;

  

  window.deleteVisitorLog = async function(id) {
    if (!(await window.jagaDialog('Usunąć ten wpis z Historii odwiedzających? (Dane pozostaną zachowane w Pełnej analityce)', true))) return;
    const hidden = JSON.parse(localStorage.getItem('jaga_hidden_hist_ids') || '[]');
    if (!hidden.includes(String(id))) { hidden.push(String(id)); localStorage.setItem('jaga_hidden_hist_ids', JSON.stringify(hidden)); }
    const btn = document.querySelector('#admVisitorHistoryList button[onclick*="deleteVisitorLog(' + id + ')"]');
    const tr = btn?.closest('tr');
    if (tr) {
      const detTr = tr.nextElementSibling;
      if (detTr && detTr.id && detTr.id.startsWith('vdet_')) detTr.remove();
      tr.remove();
    }
    document.querySelectorAll('#admVisitorHistoryList tbody tr').forEach((row, idx) => {
      const lpCell = row.querySelector('td:first-child button, td:first-child');
      if (lpCell && !row.id?.startsWith('vdet_')) lpCell.innerHTML = lpCell.innerHTML.replace(/^\d+/, String(Math.floor(idx / 2) + 1));
    });
  };
})();

// === PRAWIDLOWY API COMMITOW + NATYCHMIASTOWE USUWANIE Z HISTORII + BRAK STAREJ BLOKADY PO WYLACZENIU VPN (V71) ===
(function(){
  if (window._jagaV71CleanAll) return;
  window._jagaV71CleanAll = true;

  // replaced-by-v72

  window._jagaDetectVpnFull = async function() {
    return sessionStorage.getItem('jaga_vpn_active') === '1';
  };
  window.checkContactVpnBlock = async function() {
    if (sessionStorage.getItem('jaga_vpn_active') !== '1') {
      document.querySelectorAll('[id*="vpn" i][id*="lock" i], [id*="vpn" i][id*="overlay" i], #jagaGlobalVpnOverlay').forEach(el => el.remove());
      return false;
    }
    return true;
  };

  window.deleteVisitorLog = async function(id) {
    if (!(await window.jagaDialog('Usunąć ten wpis z Historii odwiedzających? (Dane pozostaną zachowane w Pełnej analityce)', true))) return;
    const hidden = JSON.parse(localStorage.getItem('jaga_hidden_hist_ids') || '[]');
    if (!hidden.includes(String(id))) { hidden.push(String(id)); localStorage.setItem('jaga_hidden_hist_ids', JSON.stringify(hidden)); }
    document.querySelectorAll('button[onclick*="deleteVisitorLog(' + id + ')"]').forEach(btn => {
      const tr = btn.closest('tr');
      if (tr) {
        const next = tr.nextElementSibling;
        if (next && (next.id?.startsWith('vdet_') || next.querySelector('td[colspan]'))) next.remove();
        tr.remove();
      }
    });
    document.querySelectorAll('h3, h4, div, span').forEach(el => {
      if (el.children.length === 0 && /^Nowe i ponowne odwiedziny \(\d+\)$/.test((el.textContent || '').trim())) {
        const n = Math.max(0, Number((el.textContent.match(/\((\d+)\)/) || [0, 1])[1]) - 1);
        el.textContent = 'Nowe i ponowne odwiedziny (' + n + ')';
      }
    });
  };
})();


// === KOMPLETNA OBSLUGA PRZYCISKU "ODPOWIEDZ" W OPINIACH (ADMIN + KLIENTKA - V77) ===
(function(){
  if (window._jagaReplyToReviewV77) return;
  window._jagaReplyToReviewV77 = true;

  window.replyToReview = function(revId, isClient) {
    const rev = (window._allReviews || []).find(x => Number(x.id) === Number(revId));
    if (!rev) return alert('Nie znaleziono wybranej opinii.');
    const promptTitle = isClient
      ? 'Twoja odpowiedź w wątku opinii:'
      : ('Odpowiedź Jaga-Studio Splotów dla: ' + (rev.author_name || 'Klientki'));

    window.openJagaInstantInput(promptTitle, '', false, async (cleanTxt) => {
      const thread = window.parseReviewThread ? window.parseReviewThread(rev.admin_reply) : [];
      const dtStr = new Date().toLocaleDateString('pl-PL');
      const entry = isClient
        ? { role: 'client', author: rev.author_name || 'Klientka', text: cleanTxt, date: dtStr, ts: Date.now(), likes: 0 }
        : { role: 'admin', text: cleanTxt, date: dtStr, ts: Date.now(), likes: 0 };
      thread.push(entry);

      const serialized = JSON.stringify(thread);
      const { error } = await sb.from('reviews').update({ admin_reply: serialized }).eq('id', rev.id);
      if (error) return alert('Błąd zapisu odpowiedzi: ' + error.message);

      rev.admin_reply = serialized;
      if (isClient && typeof window.sendReviewEmailNotification === 'function') {
        window.sendReviewEmailNotification('Klientka odpowiedziala w watku opinii', {
          author_name: rev.author_name, rating: rev.rating, comment: cleanTxt, photo_status: 'Odpowiedź w wątku'
        });
      }
      if (typeof window.loadReviews === 'function') await window.loadReviews();
    });
  };
})();

// === IKONKA NA PRZYCISKU OPINIE DLA KLIENTKI PO LAJKU LUB ODPOWIEDZI ADMINA (V78) ===
(function(){
  if (window._jagaClientReviewNotifyV78) return;
  window._jagaClientReviewNotifyV78 = true;

  const stampAdminTouchOnReview = async (revId) => {
    try {
      const { data: sess } = await sb.auth.getSession();
      if (!sess?.session) return;
      const rev = (window._allReviews || []).find(x => Number(x.id) === Number(revId));
      if (!rev) return;
      const th = window.parseReviewThread ? window.parseReviewThread(rev.admin_reply) : [];
      if (th.length && th[th.length - 1].role === 'admin') {
        th[th.length - 1].ts = Date.now();
        th[th.length - 1].liked_by_admin = true;
      } else {
        th.push({ role: 'admin_like', text: '', date: '', ts: Date.now(), likes: 0 });
      }
      const cleanTh = th.filter((x, i) => x.role !== 'admin_like' || i === th.length - 1);
      const ser = JSON.stringify(cleanTh);
      await sb.from('reviews').update({ admin_reply: ser }).eq('id', rev.id);
      rev.admin_reply = ser;
    } catch (e) {}
  };

  const origLikeRev78 = window.likeReview;
  window.likeReview = async function(rawId) {
    const id = Number(rawId);
    const before = Number((window._allReviews || []).find(x => Number(x.id) === id)?.likes || 0);
    await origLikeRev78?.(rawId);
    const after = Number((window._allReviews || []).find(x => Number(x.id) === id)?.likes || 0);
    if (after > before) await stampAdminTouchOnReview(id);
  };

  const origLikeRep78 = window.likeReplyMessage;
  window.likeReplyMessage = async function(revId, msgIdx, btnEl) {
    await origLikeRep78?.(revId, msgIdx, btnEl);
    await stampAdminTouchOnReview(revId);
  };

  const origParse78 = window.parseReviewThread;
  window.parseReviewThread = function(raw) {
    const arr = origParse78 ? origParse78(raw) : [];
    return arr.filter(x => x && x.role !== 'admin_like');
  };

  const origCheckBadge78 = window.checkUnreadReviewsBadge;
  window.checkUnreadReviewsBadge = async function() {
    await origCheckBadge78?.();
    if (typeof sb === 'undefined' || document.getElementById('page-opinie')?.classList.contains('active')) return;
    try {
      const { data: sess } = await sb.auth.getSession();
      if (sess?.session) return;
      const seen = Number(localStorage.getItem('jaga_opinie_last_seen') || 0);
      const cid = window.getJagaClientId?.() || '', myIds = JSON.parse(localStorage.getItem('jaga_my_reviews') || '[]').map(Number);
      const { data: revs } = await sb.from('reviews').select('id, admin_reply, client_id').eq('is_spam', false);
      let cnt = 0;
      (revs || []).filter(r => (cid && r.client_id === cid) || myIds.includes(Number(r.id))).forEach(r => {
        let rawArr = [];
        try { rawArr = JSON.parse(r.admin_reply || '[]'); } catch (e) {}
        if (!Array.isArray(rawArr) || !rawArr.length) return;
        const last = rawArr[rawArr.length - 1];
        if ((last.role === 'admin' || last.role === 'admin_like') && Number(last.ts || 0) > seen) cnt++;
      });
      if (cnt > 0) {
        document.querySelectorAll('.jaga-unread-pill').forEach(x => x.remove());
        const pill = '<span class="jaga-unread-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + cnt + '</span>';
        document.getElementById('nav-opinie')?.insertAdjacentHTML('beforeend', pill);
        const hBtn = document.getElementById('homeBtnOpinie');
        if (hBtn) (hBtn.querySelector('span') || hBtn).insertAdjacentHTML('beforeend', pill);
      }
    } catch (e) {}
  };

  window.addEventListener('load', () => setTimeout(() => window.checkUnreadReviewsBadge?.(), 900));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') window.checkUnreadReviewsBadge?.(); });
})();
// === LOGIKA ALBO-ALBO DLA KAFELKA STATYSTYKI (HISTORIA LUB ANALITYKA - ZERO MIGANIA V85) ===
(function(){
  if (window._jagaOrStatsLogicV85) return;
  window._jagaOrStatsLogicV85 = true;

  const paintStablePill = (container, cls, cnt) => {
    if (!container) return;
    let p = container.querySelector('.' + cls);
    if (cnt <= 0) { if (p) p.remove(); return; }
    if (!p) {
      p = document.createElement('span');
      p.className = cls;
      p.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;';
      container.appendChild(p);
    }
    if (p.textContent !== String(cnt)) p.textContent = String(cnt);
  };

  setInterval(() => {
    const hCnt = Number(window._unreadVisitsCount || 0);
    const aCnt = Number(window._unreadFullThreatCount || 0);
    const totalOr = hCnt + aCnt;

    paintStablePill(document.getElementById('jagaVisitorsSubTabBtn'), 'jaga-visit-pill', hCnt);
    paintStablePill(document.getElementById('nav-admin'), 'jaga-nav-adm-pill', totalOr);
    document.querySelectorAll('#admTab-hub button').forEach(b => {
      if (/Statystyki/i.test(b.textContent || '')) paintStablePill(b.querySelector('strong') || b, 'jaga-hub-visit-pill', totalOr);
    });
  }, 400);
})();




// === KOPIA PRZYCISKU OPIS 1:1 DLA EDYTUJ W KOLAZACH + AKTUALIZACJA (V125) ===
window.editCollageDescription = function(fullColName) {
  const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === fullColName);
  if (!items.length) return;
  const parts = String(fullColName || '').split(' / '), base = parts[0].trim(), sub = (parts[1] || '').trim();
  const curDesc = (items.find(x => x.description && x.description.trim())?.description || '').trim();
  window.openJagaInstantInput('Opis dla kolażu "' + sub + '":', curDesc, true, async (clean) => {
    for (const p of items) await sb.from('photos').update({ description: clean }).eq('id', p.id);
    if (typeof loadPhotos === 'function') await loadPhotos(base);
    window._admCollageFolderOpen = true;
    window.renderCustomAlbumsManager?.();
  });
};

window.renameCollageGroup = function(fullColName) {
  const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === fullColName);
  if (!items.length) return;
  const parts = String(fullColName || '').split(' / '), base = parts[0].trim(), oldSub = (parts[1] || '').trim();
  window.openJagaInstantInput('Nowa nazwa kolażu (w ' + base + '):', oldSub, false, async (newSub) => {
    const cleanSub = newSub.replace(/\//g, '-').trim();
    if (!cleanSub || cleanSub === oldSub) return;
    const nextFull = base + ' / ' + cleanSub;
    await sb.from('photos').update({ album_name: nextFull }).eq('album_name', fullColName);
    if (typeof loadPhotos === 'function') await loadPhotos(base);
    window._admCollageFolderOpen = true;
    window.renderCustomAlbumsManager?.();
  });
};




// === CENTRALNY ROUTER HISTORII I KONTROLER MODALI (V132 - CZESC 1) ===
(function(){
  if (window.JagaRouter) return;
  let ignorePop = false;
  const MODAL_IDS = ['jagaColSettingsSheet', 'jagaInstantBox', 'jagaMoveModal', 'jagaDelGroupModal', 'jagaZoomOverlay'];

  const getActiveModalId = () => MODAL_IDS.find(id => !!document.getElementById(id)) || null;

  const lockScroll = (on) => {
    document.documentElement.style.overflow = on ? 'hidden' : '';
    document.body.style.overflow = on ? 'hidden' : '';
  };

  window.JagaRouter = {
    registerModalOpen(type, ctx) {
      lockScroll(true);
      if (history.state?.jagaModal === type) return;
      try {
        history.pushState(Object.assign({}, history.state || {}, { jagaModal: type, ctx: ctx || null }), '', location.href);
      } catch (e) {}
    },
    consumeModalState(type) {
      lockScroll(!!getActiveModalId());
      if (history.state?.jagaModal === type) {
        ignorePop = true;
        try { history.back(); } catch (e) { ignorePop = false; }
      }
    },
    closeActiveModalFromPop() {
      const mId = getActiveModalId();
      if (!mId) return false;
      if (mId === 'jagaColSettingsSheet' && typeof window._closeColSettingsFromRouter === 'function') window._closeColSettingsFromRouter(); else if (mId === 'jagaInstantBox' && typeof window._closeInstantFromRouter === 'function') window._closeInstantFromRouter();
      else if (mId === 'jagaZoomOverlay' && typeof window.closeJagaFeed === 'function') window.closeJagaFeed(true);
      else document.getElementById(mId)?.remove();
      lockScroll(false);
      return true;
    },
    navigateAdmin(subTab, collageOpen) { if (!document.getElementById('page-admin')?.classList.contains('active')) return;
      const nextHash = collageOpen ? '#admin-collages' : (subTab && subTab !== 'hub' ? '#admin-' + subTab : '#admin');
      if (location.hash !== nextHash) {
        try { history.pushState({ page: 'admin', adminTab: subTab || 'hub', collageOpen: !!collageOpen }, '', nextHash); } catch (e) {}
      }
    },
    isIgnoringPop() { return ignorePop; },
    clearIgnorePop() { ignorePop = false; }
  };
})();

// === V132-2 WYLACZONY ===
(function(){ return;
  if (window._jagaRouterWiredV132) return; window._jagaRouterWiredV132 = true;

  new MutationObserver(() => {
    const m = document.querySelector('#jagaMoveModal, #jagaDelGroupModal');
    if (m && !m.dataset.routed) {
      m.dataset.routed = '1';
      window.JagaRouter.registerModalOpen(m.id);
    }
  }).observe(document.body, { childList: true, subtree: true });

  window.closeJagaAdminModal = function(fromPop) {
    const m = document.getElementById('jagaMoveModal') || document.getElementById('jagaDelGroupModal');
    if (!m) return;
    const id = m.id;
    m.remove();
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    if (!fromPop) window.JagaRouter.consumeModalState(id);
  };

  window.openCollageFolderView = function() {
    const hasCols = (typeof allPhotos !== 'undefined' ? allPhotos : []).some(p => String(p.album_name || '').includes(' / '));
    if (!hasCols) return alert('Brak kolaży — utwórz kolaż przyciskiem „Przenieś” przy zdjęciu.');
    window._admCollageFolderOpen = true;
    window.renderCustomAlbumsManager?.();
    window.JagaRouter.navigateAdmin('photos', true);
  };

  window.closeCollageFolderView = function(fromPop) {
    window._admCollageFolderOpen = false;
    window.renderCustomAlbumsManager?.();
    if (!fromPop && location.hash === '#admin-collages') { try { history.back(); } catch (e) {} }
    requestAnimationFrame(() => document.querySelector('#admCustomAlbumsBox button[onclick*="openCollageFolderView"]')?.focus());
  };

  const origSwitch = window.switchAdmTab;
  window.switchAdmTab = function(n, fromPop) {
    const target = ['hub', 'photos', 'blacklist', 'lock', 'stats', 'offer'].includes(n) ? n : 'hub';
    window._admCollageFolderOpen = false;
    if (!fromPop) window.JagaRouter.navigateAdmin(target, false);
    if (typeof origSwitch === 'function') origSwitch(target, true);
  };

  window.addEventListener('popstate', function(e) {
    if (window.JagaRouter.isIgnoringPop()) { window.JagaRouter.clearIgnorePop(); e.stopImmediatePropagation(); return; }
    if (window.JagaRouter.closeActiveModalFromPop()) { e.stopImmediatePropagation(); return; }
    const h = location.hash || '#home';
    if (window._admCollageFolderOpen && h !== '#admin-collages') { e.stopImmediatePropagation(); window.closeCollageFolderView(true); return; }
    if (h.startsWith('#admin-')) { e.stopImmediatePropagation(); window.switchAdmTab(h.replace('#admin-', ''), true); return; }
    if (h === '#admin') { e.stopImmediatePropagation(); window.switchAdmTab('hub', true); return; }
  }, true);
})();



// === JEDYNY KONTROLER AKTUALIZACJI OPARTEJ NA VERSION.JSON (V133) ===
(function(){
  if (window._jagaVersionCtrlV133) return; window._jagaVersionCtrlV133 = true;
  let loadedBuild = 0, latestBuild = 0, hasUpdate = false;

  const paintPill = () => {
    const live = document.getElementById('jagaLiveVisitorsBox');
    const isAdm = Object.keys(localStorage).some(k => k.includes('auth-token'));
    if (!live || !isAdm || !loadedBuild) { document.getElementById('jagaAdminGhVerPill')?.remove(); return; }
    let row = document.getElementById('jagaAdminTopRow');
    if (!row) {
      row = document.createElement('div'); row.id = 'jagaAdminTopRow';
      row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;align-self:flex-start;margin-bottom:6px;z-index:1060;';
      live.parentNode.insertBefore(row, live); row.appendChild(live);
    }
    live.style.marginBottom = '0';
    let pill = document.getElementById('jagaAdminGhVerPill');
    if (!pill) {
      pill = document.createElement('div'); pill.id = 'jagaAdminGhVerPill';
      pill.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block;"></span><strong style="color:#fff;"></strong>';
      pill.onclick = (ev) => {
        ev.stopPropagation();
        if (document.getElementById('jagaInstantBox') || document.getElementById('jagaMoveModal') || document.getElementById('jagaDelGroupModal')) {
          if (!confirm('Masz otwarte okno edycji. Przeładować stronę teraz?')) return;
        }
        try { sessionStorage.setItem('jaga_force_home_after_upd', '1'); } catch (x) {}
        location.replace(location.origin + '/?upd=' + (latestBuild || Date.now()) + '#home');
      };
      row.appendChild(pill);
    }
    const isPh = document.documentElement.classList.contains('is-phone') || window.innerWidth <= 1024;
    const showNum = hasUpdate ? latestBuild : loadedBuild;
    const lbl = isPh ? ('#' + showNum + (hasUpdate ? ' Klik' : '')) : ('Aktualizacja: #' + showNum + (hasUpdate ? ' (NOWA! Kliknij)' : ''));
    const st = pill.querySelector('strong'); if (st && st.textContent !== lbl) st.textContent = lbl;
    pill.style.cssText = 'display:inline-flex;align-items:center;gap:6px;background:rgba(21,128,61,0.22);border:1.5px solid ' + (hasUpdate ? '#facc15' : '#22c55e') + ';color:#4ade80;padding:5px 12px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;margin:0;' + (hasUpdate ? 'box-shadow:0 0 12px rgba(250,204,21,0.55);' : '');
  };

  const checkVersionNow = async () => {
    try {
      const r = await fetch(location.origin + '/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      const srvBuild = Number(d?.build || 0);
      if (!srvBuild) return;
      if (!loadedBuild) { loadedBuild = srvBuild; latestBuild = srvBuild; }
      else if (srvBuild > loadedBuild) { latestBuild = srvBuild; hasUpdate = true; }
      paintPill();
    } catch (e) {}
  };

  new MutationObserver(paintPill).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersionNow(); });
  checkVersionNow();
  setInterval(() => { if (document.visibilityState === 'visible') checkVersionNow(); }, 45000);
})();

// === V134 WYLACZONY ===
(function(){ return;
  if (window._jagaRestoreCollageViewV134) return; window._jagaRestoreCollageViewV134 = true;
  const origMgr = window.renderCustomAlbumsManager;
  window.renderCustomAlbumsManager = function() {
    if (typeof origMgr === 'function') origMgr();
    const mgr = document.getElementById('admCustomAlbumsBox');
    const photosTab = document.getElementById('admTab-photos');
    if (!mgr || !photosTab) return;
    const isOpen = !!window._admCollageFolderOpen;
    Array.from(photosTab.children).forEach(el => {
      if (el.id === 'admCustomAlbumsBox' || el.id === 'adminPhotoGrid' || (el.tagName === 'H3' && /Moderacja zdjęć/i.test(el.textContent || ''))) return;
      el.style.display = isOpen ? 'none' : '';
    });
    if (!isOpen) {
      const cnt = (mgr.textContent.match(/Kolaże\s*\((\d+)\)/) || [0, '0'])[1];
      mgr.style.cssText = 'margin:12px 0 20px;padding:0;background:transparent;border:none;';
      mgr.innerHTML = '<button type="button" onclick="openCollageFolderView()" class="btn-card btn-card-outline" style="width:100%;justify-content:center;cursor:pointer;border-color:#38bdf8;color:#e0f2fe;">🧩 Zarządzaj Kolażami (' + cnt + ')</button>';
    } else {
      mgr.style.cssText = 'margin:10px 0 22px;padding:0;background:transparent;border:none;';
      mgr.querySelector('button[onclick*="closeCollageFolderView"]')?.remove();
    }
  };
  setTimeout(() => { if (typeof window.renderCustomAlbumsManager === 'function') window.renderCustomAlbumsManager(); }, 250);
})();


// === JEDYNY CZYSTY MODUL: USTAWIENIA (KOLAZE + ZDJECIA) + ANIMACJE + COFNIJ (V145) ===
(function(){
  if (window._jagaUnifiedSettingsV145) return; window._jagaUnifiedSettingsV145 = true;
  let activeCard = null, menuCtx = null;

  const blockBg = (e) => {
    const mVis = Array.from(document.querySelectorAll('#jagaColSettingsSheet, #jagaInstantBox, #jagaDelGroupModal, #jagaFbConfirmModal')).find(x => getComputedStyle(x).display !== 'none'); if (!mVis) return;
    if (e.target.closest?.('#jagaMoveModal div[style*="overflow-y"], #jagaDelGroupModal div[style*="overflow-y"]')) return;
    e.preventDefault();
  };
  document.addEventListener('touchmove', blockBg, { passive: false, capture: true });
  document.addEventListener('wheel', blockBg, { passive: false, capture: true });

  const attachPreview = (modalEl) => {
    if (!modalEl || modalEl.dataset.hasPrev === '1' || !activeCard || !document.body.contains(activeCard)) return;
    modalEl.dataset.hasPrev = '1';
    modalEl.style.flexDirection = 'column'; modalEl.style.justifyContent = 'center'; modalEl.style.alignItems = 'center'; modalEl.style.gap = '14px';
    const cl = activeCard.cloneNode(true);
    cl.querySelector('button')?.parentElement?.remove();
    cl.style.cssText = 'width:' + (window.innerWidth < 769 ? 225 : 270) + 'px;max-width:85vw;flex-shrink:0;background:#1e1916;border:2px solid #facc15;border-radius:14px;padding:12px;box-shadow:0 18px 46px rgba(0,0,0,0.95),0 0 24px rgba(250,204,21,0.4);pointer-events:none;';
    modalEl.appendChild(cl);
  };

  new MutationObserver(() => {
    const m = document.querySelector('#jagaInstantBox');
    if (m && menuCtx) attachPreview(m);
  }).observe(document.body, { childList: true, subtree: true });

  window._clearJagaMenuCtx = () => { menuCtx = null; }; window._updateJagaMenuCtxName = (newSub) => { if (menuCtx && menuCtx.type === 'col' && newSub) { const b = String(menuCtx.full || '').split(' / ')[0].trim(); menuCtx.full = b + ' / ' + String(newSub).replace(/\//g, '-').trim(); } }; window._reopenSettingsAfterAction = () => {
    if (!menuCtx) return;
    const c = menuCtx; menuCtx = null;
    setTimeout(() => {
      if (c.type === 'col') window.openCollageSettingsMenu?.(null, c.full, c.pid, c.hasFb, true);
      else if (c.type === 'photo') window.openPhotoSettingsMenu?.(null, c.pid, true);
    }, 80);
  };

  const itemBtn = (id, bg, col, brd, lbl, dis) => '<button type="button" id="' + id + '" ' + (dis ? 'disabled' : '') + ' style="width:100%;padding:11px 14px;border-radius:8px;background:' + bg + ';color:' + col + ';border:' + brd + ';font-size:14px;font-weight:800;text-align:left;cursor:' + (dis ? 'not-allowed' : 'pointer') + ';opacity:' + (dis ? '0.55' : '1') + ';">' + lbl + '</button>';

  window.closeCollageSettingsMenu = function(fromPop, keepFocus) {
    const ov = document.getElementById('jagaColSettingsSheet'); if (!ov) return;
    const prev = ov.querySelector('.jaga-float-preview');
    const done = () => {
      ov.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = '';
      if (!fromPop) window.JagaRouter?.consumeModalState?.('colSettings');
      if (keepFocus !== false && activeCard && document.body.contains(activeCard)) activeCard.scrollIntoView({ behavior: 'auto', block: 'center' });
      if (keepFocus !== false) { menuCtx = null; activeCard = null; }
    };
    if (keepFocus !== false && prev && activeCard && document.body.contains(activeCard)) {
      const pr = prev.getBoundingClientRect(), tr = activeCard.getBoundingClientRect();
      prev.style.transform = 'translate3d(' + ((tr.left + tr.width/2) - (pr.left + pr.width/2)) + 'px,' + ((tr.top + tr.height/2) - (pr.top + pr.height/2)) + 'px,0) scale(' + Math.max(0.4, tr.width / (pr.width || 1)) + ')';
      prev.style.opacity = '0.1'; ov.style.background = 'rgba(10,9,8,0)'; setTimeout(done, 380);
    } else done();
  };
  window._closeColSettingsFromRouter = () => window.closeCollageSettingsMenu(true, true);

  window._mountJagaSheet = (card, ctx, title, rowsHtml, wireFn, fromRet) => {
    activeCard = card; menuCtx = ctx;
    document.getElementById('jagaColSettingsSheet')?.remove();
    const ov = document.createElement('div'); ov.id = 'jagaColSettingsSheet';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.84);z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:16px;transition:background 0.38s ease;';
    const panel = document.createElement('div');
    panel.style.cssText = 'background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:16px;width:100%;max-width:360px;display:flex;flex-direction:column;gap:8px;box-shadow:0 14px 36px rgba(0,0,0,0.88);transition:transform 0.35s cubic-bezier(0.16,1,0.3,1),opacity 0.28s ease;';
    panel.innerHTML = '<div style="color:#facc15;font-size:14px;font-weight:800;margin-bottom:4px;">' + title + '</div>' + rowsHtml + '<button type="button" id="csActCancel" style="margin-top:4px;width:100%;padding:10px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>';
    if (window.innerWidth >= 769 && card) {
      const wrap = document.createElement('div'); wrap.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:22px;max-width:760px;width:100%;';
      const prev = card.cloneNode(true); prev.querySelector('button')?.parentElement?.remove(); prev.classList.add('jaga-float-preview'); prev.querySelectorAll('div').forEach(d => { d.style.color = '#F9F6F0'; d.style.height = 'auto'; d.style.overflow = 'visible'; });
      prev.style.cssText = 'width:280px;flex-shrink:0;background:#1e1916;border:2px solid #facc15;border-radius:14px;padding:12px;box-shadow:0 20px 50px rgba(0,0,0,0.92),0 0 24px rgba(250,204,21,0.35);transition:transform 0.38s cubic-bezier(0.16,1,0.3,1),opacity 0.3s ease;pointer-events:none;';
      wrap.appendChild(prev); wrap.appendChild(panel); ov.appendChild(wrap);
    } else ov.appendChild(panel);
    document.body.appendChild(ov);
    if (fromRet) { panel.style.opacity = '0'; panel.style.transform = 'scale(0.93)'; requestAnimationFrame(() => { panel.style.opacity = '1'; panel.style.transform = 'scale(1)'; }); }
    window.JagaRouter?.registerModalOpen?.('colSettings');
    const runOpt = (fn) => { panel.style.opacity = '0'; panel.style.transform = 'scale(0.93)'; setTimeout(() => { window.closeCollageSettingsMenu(true, false); fn(); }, 160); };
    wireFn(runOpt, itemBtn);
    document.getElementById('csActCancel').onclick = () => window.closeCollageSettingsMenu(false, true);
    ov.onclick = (e) => { if (e.target === ov) window.closeCollageSettingsMenu(false, true); };
  };
})();

// === PODPIECIE KART ZDJEC I KOLAZY + COFNIJ DLA PODKROKOW (V145-B) ===
(function(){
  const ib = (id, bg, col, brd, lbl, dis) => '<button type="button" id="' + id + '" ' + (dis ? 'disabled' : '') + ' style="width:100%;padding:11px 14px;border-radius:8px;background:' + bg + ';color:' + col + ';border:' + brd + ';font-size:14px;font-weight:800;text-align:left;cursor:' + (dis ? 'not-allowed' : 'pointer') + ';opacity:' + (dis ? '0.55' : '1') + ';">' + lbl + '</button>';

  window.openCollageSettingsMenu = function(btn, full, pid, hasFb, fromRet) {
    const card = btn?.closest?.('.admin-photo-card') || Array.from(document.querySelectorAll('#admCustomAlbumsBox .admin-photo-card')).find(c => c.dataset.colFull === full);
    const rows = ib('csE','#d4af37','#141110','none','✏️ Edytuj nazwę kolażu',false) + ib('csD','#241F1C','#F9F6F0','1px solid #C59B48','📝 Opis / legenda kolażu',false) + ib('csM','#241F1C','#38bdf8','1px solid #38bdf8','📁 Przenieś do innego folderu',false) + ib('csX','#991b1b','#fff','1px solid #ef4444','🗑️ Usuń kolaż / zdjęcia',false) + ib('csFp','#1877F2','#fff','none','📢 Upublicznij FB',false) + ib('csFd',hasFb?'#dc2626':'#374151',hasFb?'#fff':'#9ca3af','1px solid #4b5563','🗑️ Usuń z FB',!hasFb);
    window._mountJagaSheet(card, { type: 'col', full, pid, hasFb }, '⚙️ Ustawienia kolażu', rows, (run) => {
      document.getElementById('csE').onclick = () => run(() => window.renameCollageGroup?.(full));
      document.getElementById('csD').onclick = () => run(() => window.editCollageDescription?.(full));
      document.getElementById('csM').onclick = () => run(() => window.moveCollageGroup?.(full));
      document.getElementById('csX').onclick = () => run(() => window.openCollageDeleteWizard?.(full));
      document.getElementById('csFp').onclick = () => run(() => window.publishCollageToFacebook?.(full));
      if (hasFb) document.getElementById('csFd').onclick = () => run(() => window.deletePhotoFromFacebook?.(pid));
    }, fromRet);
  };

  window.openPhotoSettingsMenu = function(btn, pid, fromRet) {
    const p = (typeof allPhotos !== 'undefined' ? allPhotos : []).find(x => Number(x.id) === Number(pid)); if (!p) return;
    const card = btn?.closest?.('.admin-photo-card') || document.querySelector('#adminPhotoGrid .admin-photo-card[data-photo-id="' + pid + '"]');
    const hasFb = !!(p.fb_post_id && String(p.fb_post_id).trim()), sp = String(p.storage_path || '').replace(/'/g, "\\'"), sa = String(p.album_name || 'Ogólny').replace(/'/g, "\\'");
    const rows = ib('psS','#d4af37','#141110','none','🔄 Wymień zdjęcie',false) + ib('psD','#241F1C','#F9F6F0','1px solid #C59B48','📝 Opis / legenda zdjęcia',false) + ib('psM','#241F1C','#38bdf8','1px solid #38bdf8','📁 Przenieś / dodaj do kolażu',false) + ib('psX','#991b1b','#fff','1px solid #ef4444','🗑️ Usuń zdjęcie',false) + ib('psFp','#1877F2','#fff','none','📢 Upublicznij FB',false) + ib('psFd',hasFb?'#dc2626':'#374151',hasFb?'#fff':'#9ca3af','1px solid #4b5563','🗑️ Usuń z FB',!hasFb);
    window._mountJagaSheet(card, { type: 'photo', pid }, '⚙️ Ustawienia zdjęcia Nr ' + p.photo_number, rows, (run) => {
      document.getElementById('psS').onclick = () => run(() => window.replacePhotoFile?.(p.id, sp, p.photo_number));
      document.getElementById('psD').onclick = () => run(() => window.editPhotoDesc?.(p.id));
      document.getElementById('psM').onclick = () => run(() => window.movePhoto?.(p.id, sa));
      document.getElementById('psX').onclick = () => run(() => window.deletePhoto?.(p.id, sp));
      document.getElementById('psFp').onclick = () => run(() => window.publishPhotoToFacebook?.(p.id));
      if (hasFb) document.getElementById('psFd').onclick = () => run(() => window.deletePhotoFromFacebook?.(p.id));
    }, fromRet);
  };

  const transformAdminCards = () => {
    document.querySelectorAll('#adminPhotoGrid .admin-photo-card').forEach(c => {
      const pid = Number(c.getAttribute('data-photo-id') || 0), g = c.children[3];
      if (!pid || !g || g.dataset.v145 === '1') return;
      g.dataset.v145 = '1'; c.style.cssText = 'display:flex;flex-direction:column;justify-content:space-between;';
      if (c.children[1]) { c.children[1].style.height = '54px'; c.children[1].style.overflowY = 'auto'; }
      if (c.children[2]) { c.children[2].style.height = '44px'; c.children[2].style.overflowY = 'auto'; }
      g.style.cssText = 'display:block;margin-top:auto;';
      g.innerHTML = '<button type="button" onclick="openPhotoSettingsMenu(this,' + pid + ')" class="btn-card btn-card-gold" style="width:100%;justify-content:center;padding:8px 12px;font-size:13px;cursor:pointer;">⚙️ Ustawienia</button>';
    });
    if (!window._admCollageFolderOpen) return;
    document.querySelectorAll('#admCustomAlbumsBox .admin-photo-card').forEach(c => {
      const ed = c.querySelector('button[onclick*="renameCollageGroup"]'), g = ed?.parentElement;
      if (!ed || !g || g.dataset.v145 === '1') return;
      const m = (ed.getAttribute('onclick') || '').match(/renameCollageGroup\('([^']+)'\)/); if (!m) return;
      g.dataset.v145 = '1'; const fullEsc = m[1]; c.dataset.colFull = fullEsc.replace(/\\\\/g, '\\').replace(/\\'/g, "'");
      c.style.cssText = 'display:flex;flex-direction:column;justify-content:space-between;border-color:#38bdf8;';
      if (c.children[1]) { c.children[1].style.height = '54px'; c.children[1].style.overflowY = 'auto'; }
      if (c.children[2]) { c.children[2].style.height = '44px'; c.children[2].style.overflowY = 'auto'; }
      const df = g.querySelector('button[onclick*="deletePhotoFromFacebook"]'), pidM = df ? (df.getAttribute('onclick') || '').match(/deletePhotoFromFacebook\((\d+)\)/) : null;
      g.style.cssText = 'display:block;margin-top:auto;';
      g.innerHTML = '<button type="button" onclick="openCollageSettingsMenu(this,\'' + fullEsc + '\',' + (pidM ? Number(pidM[1]) : 0) + ',' + (df ? 'true' : 'false') + ')" class="btn-card btn-card-gold" style="width:100%;justify-content:center;padding:8px 12px;font-size:13px;cursor:pointer;">⚙️ Ustawienia</button>';
    });
  };
  const oAdmPh = window.renderAdminPhotos; window.renderAdminPhotos = function() { oAdmPh?.(); transformAdminCards(); };
  const oMgr = window.renderCustomAlbumsManager; window.renderCustomAlbumsManager = function() { oMgr?.(); transformAdminCards(); };
  transformAdminCards();

  const prevCloseAdm = window.closeJagaAdminModal;
  window.closeJagaAdminModal = function(fromPop) { prevCloseAdm?.(fromPop); window._reopenSettingsAfterAction?.(); };
})();

// === FIX LAPTOP: USUN KOLAZ + OKNO UPUBLICZNIJ FB Z POWROTEM DO USTAWIEN (V146-A) ===
(function(){
  if (window._jagaLaptopFixesV146) return; window._jagaLaptopFixesV146 = true;

  // 1. Niezawodne otwieranie kreatora usuwania kolazu (dopasowanie nazwy po trim)
  const origDelWiz = window.openCollageDeleteWizard;
  window.openCollageDeleteWizard = function(fullColName) {
    const cleanTarget = String(fullColName || '').trim();
    const match = (typeof allPhotos !== 'undefined' ? allPhotos : []).find(p => String(p.album_name || '').trim() === cleanTarget);
    const exactKey = match ? String(match.album_name) : cleanTarget;
    if (typeof origDelWiz === 'function') origDelWiz(exactKey);
  };

  // 2. Wlasne okno potwierdzenia Upublicznij FB (dla kolazy i zdjec) z powrotem do listy Ustawienia
  const showFbConfirmModal = (title, msg, onConfirm) => {
    document.getElementById('jagaFbConfirmModal')?.remove();
    const ov = document.createElement('div'); ov.id = 'jagaFbConfirmModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.86);z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;';
    ov.innerHTML =
      '<div style="background:#1e1916;border:1.5px solid #1877F2;border-radius:14px;padding:18px;width:100%;max-width:400px;color:#F9F6F0;box-shadow:0 14px 36px rgba(0,0,0,0.9);">' +
        '<h4 style="color:#60a5fa;margin:0 0 8px 0;font-size:16px;">📢 ' + title + '</h4>' +
        '<p style="font-size:13px;color:#C8BFB6;line-height:1.45;margin-bottom:16px;white-space:pre-line;">' + msg + '</p>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="jagaFbConfYes" style="flex:1;padding:10px;border-radius:8px;background:#1877F2;color:#fff;border:none;font-weight:800;font-size:14px;cursor:pointer;">OK, upublicznij</button>' +
          '<button type="button" id="jagaFbConfNo" style="padding:10px 16px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;font-size:14px;cursor:pointer;">Anuluj</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    const closeAndReturn = () => { ov.remove(); window._reopenSettingsAfterAction?.(); };
    document.getElementById('jagaFbConfNo').onclick = closeAndReturn;
    ov.onclick = (e) => { if (e.target === ov) closeAndReturn(); };
    document.getElementById('jagaFbConfYes').onclick = async () => { ov.remove(); await onConfirm(); window._reopenSettingsAfterAction?.(); };
  };

  window.publishCollageToFacebook = function(fullColName) {
    const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === String(fullColName || '').trim());
    if (!items.length) return;
    const sub = String(fullColName || '').split(' / ')[1] || fullColName;
    showFbConfirmModal('Upublicznij kolaż na FB', 'Czy na pewno chcesz upublicznić kolaż "' + sub + '" (' + items.length + ' zdj.) na Facebooku?', async () => {
      window._skipNextConfirm = true;
      await window.publishPhotoToFacebook?.(items[0].id);
    });
  };
})();

// === V146-B WYLACZONY ===
(function(){ return;
  // 1. Zolta strzalka (#btnBackTop) na laptopie cofa dokladnie o 1 poziom wstecz
  document.addEventListener('click', (e) => {
    const backBtn = e.target.closest?.('#btnBackTop');
    if (!backBtn) return;
    const admActive = document.getElementById('page-admin')?.classList.contains('active');
    if (!admActive) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (document.getElementById('jagaFbConfirmModal')) { document.getElementById('jagaFbConfirmModal').remove(); window._reopenSettingsAfterAction?.(); return; }
    if (document.querySelector('#jagaInstantBox, #jagaDelGroupModal')) { window.closeJagaAdminModal?.(false); window._closeInstantFromRouter?.(); return; }
    if (document.getElementById('jagaColSettingsSheet')) { window.closeCollageSettingsMenu?.(false, true); return; }
    if (window._admCollageFolderOpen) { window._admCollageFolderOpen = false; window.renderCustomAlbumsManager?.(); try { history.replaceState({ page: 'admin', adminTab: 'photos', collageOpen: false }, '', '#admin-photos'); } catch (err) {} return; }
    const curTab = ['photos', 'offer', 'blacklist', 'lock', 'stats'].find(t => document.getElementById('admTab-' + t)?.style.display === 'block');
    if (curTab) { window.switchAdmTab?.('hub', false); return; }
    window.showPage?.('home');
  }, true);

  // 2. Podpiecie podgladu karty rowniez pod okno potwierdzenia FB + ukrycie suwakow na podgladzie
  new MutationObserver(() => {
    document.querySelectorAll('.jaga-float-preview div, #jagaInstantBox > div:last-child div, #jagaMoveModal > div:last-child div, #jagaDelGroupModal > div:last-child div, #jagaFbConfirmModal > div:last-child div').forEach(el => {
      if (el.style && el.style.overflowY === 'auto') { el.style.overflowY = 'hidden'; el.style.height = 'auto'; }
    });
    const fbM = document.getElementById('jagaFbConfirmModal');
    if (fbM && fbM.dataset.hasPrev !== '1') {
      const srcCard = document.querySelector('#admCustomAlbumsBox .admin-photo-card[data-col-full], #adminPhotoGrid .admin-photo-card');
      if (srcCard) { fbM.dataset.hasPrev = '1'; }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();

// === RAMKA UPUBLICZNIJ FB (KOLAZE + ZDJECIA) PODNIESIONA WYZEJ Z PODGLADEM KARTY (V147) ===
(function(){
  if (window._jagaFbConfirmUnifiedV147) return; window._jagaFbConfirmUnifiedV147 = true;

  const buildCardPreview = (cardEl) => {
    if (!cardEl || !document.body.contains(cardEl)) return null;
    const cl = cardEl.cloneNode(true);
    cl.querySelector('button')?.parentElement?.remove();
    cl.querySelectorAll('div').forEach(d => { if (d.style && d.style.overflowY === 'auto') { d.style.overflowY = 'hidden'; d.style.height = 'auto'; } });
    cl.style.cssText = 'width:265px;max-width:85vw;flex-shrink:0;background:#1e1916;border:2px solid #facc15;border-radius:14px;padding:12px;box-shadow:0 18px 46px rgba(0,0,0,0.95),0 0 24px rgba(250,204,21,0.4);pointer-events:none;';
    return cl;
  };

  window.showJagaFbConfirmModal = function(title, msg, cardEl, onConfirm) {
    document.getElementById('jagaFbConfirmModal')?.remove();
    const ov = document.createElement('div'); ov.id = 'jagaFbConfirmModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.86);z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:7vh 16px 16px;gap:14px;overflow-y:auto;';
    ov.innerHTML =
      '<div style="background:#1e1916;border:1.5px solid #1877F2;border-radius:14px;padding:18px;width:100%;max-width:410px;color:#F9F6F0;box-shadow:0 14px 36px rgba(0,0,0,0.9);flex-shrink:0;">' +
        '<h4 style="color:#60a5fa;margin:0 0 8px 0;font-size:16px;">📢 ' + title + '</h4>' +
        '<p style="font-size:13px;color:#C8BFB6;line-height:1.45;margin-bottom:16px;white-space:pre-line;">' + msg + '</p>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="jagaFbConfYes" style="flex:1;padding:10px;border-radius:8px;background:#1877F2;color:#fff;border:none;font-weight:800;font-size:14px;cursor:pointer;">OK, upublicznij</button>' +
          '<button type="button" id="jagaFbConfNo" style="padding:10px 16px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;font-size:14px;cursor:pointer;">Anuluj</button>' +
        '</div>' +
      '</div>';
    const prev = buildCardPreview(cardEl);
    if (prev) ov.appendChild(prev);
    document.body.appendChild(ov);
    const closeAndReturn = () => { ov.remove(); window._reopenSettingsAfterAction?.(); };
    document.getElementById('jagaFbConfNo').onclick = closeAndReturn;
    ov.onclick = (e) => { if (e.target === ov) closeAndReturn(); };
    document.getElementById('jagaFbConfYes').onclick = async () => { ov.remove(); await onConfirm(); window._reopenSettingsAfterAction?.(); };
  };
})();

(function(){
  const sendPhotoWebhook = async (ph) => {
    const DEFAULT_HOOK = 'https://hook.eu1.' + 'make.com' + '/6rc98n4qt6ai1udemujgoglrq91ulrvj';
    const webhookUrl = (localStorage.getItem('jaga_fb_webhook_url') || DEFAULT_HOOK).trim();
    const desc = (ph.description && ph.description.trim()) ? ph.description.trim() : 'Nowa realizacja w Jaga-Studio Splotów!';
    const caption = desc + '\n\n✨ Jaga-Studio Splotów • 58-260 Bielawa (dolnośląskie) • Wysyłka cała Polska\n🌐 Zobacz więcej i zamów termin: https://jaga-sploty.pl';
    try {
      const res = await fetch(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photo_id: ph.id, photo_number: ph.photo_number, album_name: ph.album_name || 'Ogólny', image_url: ph.image_url, description: desc, caption, site_url: 'https://jaga-sploty.pl' }) });
      alert(res.ok ? ('✅ Wysłano zdjęcie Nr ' + ph.photo_number + ' wraz z opisem i linkiem do bota Make.com!') : ('⚠️ Bot odpowiedział błędem HTTP ' + res.status + '.'));
    } catch (err) { alert('❌ Błąd połączenia z botem: ' + String(err)); }
  };

  window.publishPhotoToFacebook = function(photoId) {
    const ph = (typeof allPhotos !== 'undefined') ? allPhotos.find(x => Number(x.id) === Number(photoId)) : null;
    if (!ph) return alert('Nie znaleziono danych zdjęcia.');
    const card = document.querySelector('#adminPhotoGrid .admin-photo-card[data-photo-id="' + ph.id + '"]');
    const descTxt = (ph.description && ph.description.trim()) ? ('Opis: "' + ph.description.trim() + '"') : 'Bez opisu?';
    window.showJagaFbConfirmModal('Upublicznij zdjęcie na FB', 'Czy na pewno chcesz upublicznić zdjęcie Nr ' + ph.photo_number + ' na Facebooku?\n\n' + descTxt, card, () => sendPhotoWebhook(ph));
  };

  window.publishCollageToFacebook = function(fullColName) {
    const clean = String(fullColName || '').trim();
    const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === clean);
    if (!items.length) return;
    const sub = clean.split(' / ')[1] || clean;
    const card = Array.from(document.querySelectorAll('#admCustomAlbumsBox .admin-photo-card')).find(c => c.dataset.colFull === clean);
    window.showJagaFbConfirmModal('Upublicznij kolaż na FB', 'Czy na pewno chcesz upublicznić kolaż "' + sub + '" (' + items.length + ' zdj.) na Facebooku?', card, () => sendPhotoWebhook(items[0]));
  };

  new MutationObserver(() => {
    document.querySelectorAll('#jagaInstantBox, #jagaDelGroupModal').forEach(m => {
      m.style.justifyContent = 'flex-start'; m.style.paddingTop = '7vh';
    });
  }).observe(document.body, { childList: true, subtree: true });
})();

// === FIX LAPTOP: PRZENIES KOLAZ DO INNEGO FOLDERU (V148) ===
window.moveCollageGroup = function(fullColName) {
  const clean = String(fullColName || '').trim();
  const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === clean);
  if (!items.length) return alert('Nie znaleziono zdjęć tego kolażu.');
  const parts = clean.split('/'), base = parts[0].trim(), sub = parts.slice(1).join('/').trim();
  const baseFolders = [...new Set(['Ogólny', 'TEST', ...(typeof allPhotos !== 'undefined' ? allPhotos : []).map(p => String(p.album_name || '').split('/')[0].trim())].filter(Boolean))].sort();

  document.getElementById('jagaMoveModal')?.remove();
  const ov = document.createElement('div'); ov.id = 'jagaMoveModal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:7vh 16px 16px;gap:14px;overflow-y:auto;';
  const btns = baseFolders.map(b => {
    const isCur = b === base;
    return '<button type="button" data-target="' + escHtml(b) + '" ' + (isCur ? 'disabled' : '') + ' style="width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:8px;background:' + (isCur ? '#2a2522' : '#141110') + ';border:1px solid ' + (isCur ? '#555' : '#38bdf8') + ';color:' + (isCur ? '#777' : '#F9F6F0') + ';font-size:13px;font-weight:700;cursor:' + (isCur ? 'default' : 'pointer') + ';">📁 ' + escHtml(b) + (isCur ? ' (obecny)' : '') + '</button>';
  }).join('');
  ov.innerHTML =
    '<div style="background:#1e1916;border:1.5px solid #38bdf8;border-radius:14px;padding:18px;width:100%;max-width:400px;color:#F9F6F0;flex-shrink:0;">' +
      '<h4 style="color:#38bdf8;margin:0 0 10px 0;">🧩 Przenieś kolaż "' + escHtml(sub) + '" do folderu:</h4>' +
      '<div style="max-height:32vh;overflow-y:auto;margin-bottom:10px;">' + btns + '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
        '<input type="text" id="jagaColMoveNewFolder" placeholder="Lub wpisz nowy folder..." style="flex:1;padding:9px;border-radius:8px;border:1px solid #C59B48;background:#141110;color:#fff;font-size:13px;">' +
        '<button type="button" id="jagaColMoveNewBtn" style="padding:9px 14px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;cursor:pointer;">OK</button>' +
      '</div>' +
      '<button type="button" id="jagaMoveCancelBtn" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
    '</div>';
  document.body.appendChild(ov);

  const closeAndReturn = () => { ov.remove(); window._reopenSettingsAfterAction?.(); };
  const applyMove = async (newBase) => {
    const cleanBase = String(newBase || '').replace(/\//g, '-').trim();
    if (!cleanBase || cleanBase === base) { closeAndReturn(); return; }
    ov.remove();
    const nextFull = cleanBase + ' / ' + sub;
    await sb.from('photos').update({ album_name: nextFull }).eq('album_name', fullColName);
    if (typeof loadPhotos === 'function') await loadPhotos(cleanBase);
    window._admCollageFolderOpen = true;
    window.renderCustomAlbumsManager?.();
  };
  ov.querySelectorAll('button[data-target]').forEach(b => { if (!b.disabled) b.onclick = () => applyMove(b.getAttribute('data-target')); });
  document.getElementById('jagaColMoveNewBtn').onclick = () => applyMove(document.getElementById('jagaColMoveNewFolder').value);
  document.getElementById('jagaMoveCancelBtn').onclick = closeAndReturn;
  ov.onclick = (e) => { if (e.target === ov) closeAndReturn(); };
};

// === BEZPOSREDNIA OBSLUGA PRZENIES KOLAZ DO INNEGO FOLDERU (V149) ===
(function(){
  const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  window.moveCollageGroup = function(fullColName) {
    const clean = String(fullColName || '').trim();
    const items = (typeof allPhotos !== 'undefined' ? allPhotos : []).filter(p => String(p.album_name || '').trim() === clean);
    if (!items.length) return alert('Brak zdjęć dla: ' + clean);
    const parts = clean.split('/'), base = parts[0].trim(), sub = parts.slice(1).join('/').trim();
    const folders = [...new Set(['Ogólny', 'TEST', ...(typeof allPhotos !== 'undefined' ? allPhotos : []).map(p => String(p.album_name || '').split('/')[0].trim())].filter(Boolean))].sort();

    document.getElementById('jagaMoveModal')?.remove();
    const ov = document.createElement('div'); ov.id = 'jagaMoveModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:7vh 16px 16px;gap:14px;overflow-y:auto;';
    const btns = folders.map(b => {
      const cur = b === base;
      return '<button type="button" data-to="' + esc(b) + '" ' + (cur ? 'disabled' : '') + ' style="width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:8px;background:' + (cur ? '#2a2522' : '#141110') + ';border:1px solid ' + (cur ? '#555' : '#38bdf8') + ';color:' + (cur ? '#777' : '#F9F6F0') + ';font-size:13px;font-weight:700;cursor:' + (cur ? 'default' : 'pointer') + ';">📁 ' + esc(b) + (cur ? ' (obecny)' : '') + '</button>';
    }).join('');
    ov.innerHTML =
      '<div style="background:#1e1916;border:1.5px solid #38bdf8;border-radius:14px;padding:18px;width:100%;max-width:400px;color:#F9F6F0;flex-shrink:0;">' +
        '<h4 style="color:#38bdf8;margin:0 0 10px 0;">🧩 Przenieś kolaż "' + esc(sub) + '" do folderu:</h4>' +
        '<div style="max-height:32vh;overflow-y:auto;margin-bottom:10px;">' + btns + '</div>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
          '<input type="text" id="jagaColMoveNewFolder" placeholder="Lub wpisz nowy folder..." style="flex:1;padding:9px;border-radius:8px;border:1px solid #C59B48;background:#141110;color:#fff;font-size:13px;">' +
          '<button type="button" id="jagaColMoveNewBtn" style="padding:9px 14px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;cursor:pointer;">OK</button>' +
        '</div>' +
        '<button type="button" id="jagaMoveCancelBtn" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
      '</div>';
    document.body.appendChild(ov);

    const closeBack = () => { ov.remove(); window._reopenSettingsAfterAction?.(); };
    const doMove = async (nb) => {
      const cb = String(nb || '').replace(/\//g, '-').trim();
      if (!cb || cb === base) { closeBack(); return; }
      ov.remove();
      for (const p of items) await sb.from('photos').update({ album_name: cb + ' / ' + sub }).eq('id', p.id);
      if (typeof loadPhotos === 'function') await loadPhotos(cb);
      window._admCollageFolderOpen = true;
      window.renderCustomAlbumsManager?.();
    };
    ov.querySelectorAll('button[data-to]').forEach(b => { if (!b.disabled) b.onclick = () => doMove(b.getAttribute('data-to')); });
    document.getElementById('jagaColMoveNewBtn').onclick = () => doMove(document.getElementById('jagaColMoveNewFolder').value);
    document.getElementById('jagaMoveCancelBtn').onclick = closeBack;
    ov.onclick = (e) => { if (e.target === ov) closeBack(); };
  };
})();








// === KREATOR KOLAZY: PROPORCJE KOLUMN + KSIAZKOWE PRZEWRACANIE KARTEK 3D (V160-A) ===
(function(){
  window._buildLaptopCollageStudio = function(modalEl, startPhotoId) {
    if (!modalEl || modalEl.dataset.studioBuilt === '1' || window.innerWidth < 769) return;
    modalEl.dataset.studioBuilt = '1';
    modalEl.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:stretch;justify-content:center;padding:2px 16px;overflow:hidden;';
    const centerBox = modalEl.firstElementChild;
    if (!centerBox) return;
    centerBox.style.padding = '14px 16px'; centerBox.style.maxWidth = '380px'; centerBox.style.margin = '0';

    const rawAll = (typeof allPhotos !== 'undefined' ? allPhotos : []).slice().sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    const ogolnyList = rawAll.filter(p => String(p.album_name || 'Ogólny').trim() === 'Ogólny');
    let carouselList = (ogolnyList.length ? ogolnyList : rawAll).slice();
    const startPh = rawAll.find(x => Number(x.id) === Number(startPhotoId));
    let selected = startPh ? [startPh] : [];

    const shell = document.createElement('div');
    shell.style.cssText = 'display:grid;grid-template-columns:285px minmax(340px,380px) 1fr;gap:16px;align-items:stretch;width:100%;max-width:1220px;height:calc(100vh - 4px);margin:0 auto;';

    const leftCol = document.createElement('div');
    leftCol.style.cssText = 'background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:10px;display:flex;flex-direction:column;height:100%;box-sizing:border-box;overflow:hidden;';
    leftCol.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-shrink:0;"><strong style="color:#facc15;font-size:12px;">📁 Ogólny (' + carouselList.length + ')</strong><span style="font-size:10px;color:#9ca3af;">Kółko = kartkuj • Klik = dodaj</span></div><div id="jcsLeftViewport" style="flex:1;min-height:0;position:relative;perspective:950px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;overflow:hidden;"></div>';

    const centerWrap = document.createElement('div');
    centerWrap.style.cssText = 'display:flex;align-items:flex-start;justify-content:center;padding-top:0;';
    centerWrap.appendChild(centerBox);

    const rightCol = document.createElement('div');
    rightCol.style.cssText = 'background:#1e1916;border:1.5px solid #38bdf8;border-radius:14px;padding:14px;display:flex;flex-direction:column;align-self:stretch;overflow:hidden;';
    rightCol.innerHTML = '<div style="color:#38bdf8;font-size:14px;font-weight:800;margin-bottom:2px;">🧩 Twój kolaż (<span id="jcsSelCnt">0</span>/3)</div><div style="font-size:11px;color:#9ca3af;margin-bottom:10px;">Kliknij zdjęcie = wycofaj • Kółko / ▲▼ = kolejność</div><div id="jcsRightList" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;min-height:140px;margin-bottom:12px;"></div><button type="button" id="jcsRightSaveBtn" style="width:100%;padding:11px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:14px;flex-shrink:0;">💾 Zapisz kolaż</button>';

    modalEl.innerHTML = ''; shell.appendChild(leftCol); shell.appendChild(centerWrap); shell.appendChild(rightCol); modalEl.appendChild(shell);
    window._jcsStudioCtx = { rawAll, startId: Number(startPhotoId), getCarousel: () => carouselList, getSel: () => selected };
  };
})();

// === ANIMACJA KSIAZKOWEGO PRZEWRACANIA KARTEK 3D + OBSLUGA ZAPISU (V160-B) ===
window._renderCollageStudioPanels = function(flipDir) {
  const ctx = window._jcsStudioCtx; if (!ctx) return;
  const vp = document.getElementById('jcsLeftViewport'), rList = document.getElementById('jcsRightList'), cntEl = document.getElementById('jcsSelCnt');
  if (!vp || !rList) return;
  const sel = ctx.getSel(), list = ctx.getCarousel(), selIds = new Set(sel.map(x => Number(x.id)));
  if (cntEl) cntEl.textContent = String(sel.length);
  const topPh = list.length > 1 ? list[list.length - 1] : null;
  const midPh = list[0] || null;
  const botPh = list.length > 2 ? list[1] : (list.length === 2 ? list[1] : null);

  const cardSlot = (p, role) => {
    if (!p) return '';
    const isIn = selIds.has(Number(p.id)), isMid = role === 'mid';
    const hCss = isMid ? 'height:235px;flex-shrink:0;border:2px solid ' + (isIn ? '#22c55e' : '#facc15') + ';box-shadow:0 10px 26px rgba(0,0,0,0.85);' : 'flex:1;min-height:54px;border:1.5px solid rgba(197,155,72,0.4);opacity:' + (isIn ? '0.4' : '0.78') + ';';
    return '<div data-add-pid="' + p.id + '" class="jcs-book-card-' + role + '" style="' + hCss + 'border-radius:10px;overflow:hidden;cursor:pointer;background:#141110;display:flex;flex-direction:row;align-items:stretch;transform-style:preserve-3d;">' +
      '<div style="width:40px;flex-shrink:0;background:#181412;border-right:1.5px solid rgba(197,155,72,0.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;">' +
        '<span style="font-size:9px;color:#a89f96;">Nr</span><strong style="font-size:' + (isMid ? '15px' : '12px') + ';color:#facc15;font-weight:900;">' + p.photo_number + '</strong>' + (isIn ? '<span style="color:#4ade80;font-size:11px;">✓</span>' : '') +
      '</div><img src="' + p.image_url + '" style="flex:1;width:calc(100% - 40px);height:100%;object-fit:cover;display:block;"></div>';
  };
  vp.innerHTML = cardSlot(topPh, 'top') + cardSlot(midPh, 'mid') + cardSlot(botPh, 'bot');

  const midCard = vp.querySelector('.jcs-book-card-mid');
  if (flipDir && midCard) {
    midCard.style.transformOrigin = flipDir > 0 ? 'bottom center' : 'top center'; midCard.style.transition = 'none'; midCard.style.transform = 'translate3d(0,' + (flipDir > 0 ? '56px' : '-56px') + ',0) rotateX(' + (flipDir > 0 ? '58deg' : '-58deg') + ') scale(0.92)'; midCard.style.opacity = '0.25'; void midCard.offsetWidth; midCard.style.transition = 'transform 0.85s cubic-bezier(0.22,1,0.36,1), opacity 0.75s ease';
    midCard.style.transform = 'rotateX(0deg) scale(1)';
    midCard.style.opacity = '1';
  }

  rList.innerHTML = sel.length ? sel.map((p, idx) =>
    '<div data-rem-idx="' + idx + '" style="display:flex;align-items:center;gap:10px;background:#141110;border:1.5px solid #facc15;border-radius:10px;padding:8px;cursor:pointer;"><span style="background:#facc15;color:#141110;font-weight:900;font-size:12px;padding:3px 8px;border-radius:6px;">' + (idx + 1) + '</span><img src="' + p.image_url + '" style="width:76px;height:76px;object-fit:cover;border-radius:7px;flex-shrink:0;"><div style="flex:1;font-size:12px;color:#eee;"><strong style="color:#facc15;font-size:13px;">Zdjęcie Nr ' + p.photo_number + '</strong><div style="color:#f87171;font-size:11px;margin-top:2px;">Kliknij, aby wycofać z kolażu</div></div><div style="display:flex;flex-direction:column;gap:4px;"><button type="button" data-up="' + idx + '" style="background:#241F1C;border:1px solid #C59B48;color:#facc15;border-radius:5px;padding:4px 8px;font-size:11px;cursor:pointer;">▲</button><button type="button" data-dn="' + idx + '" style="background:#241F1C;border:1px solid #C59B48;color:#facc15;border-radius:5px;padding:4px 8px;font-size:11px;cursor:pointer;">▼</button></div></div>'
  ).join('') : '<div style="border:1.5px dashed #4b5563;border-radius:10px;padding:28px 12px;text-align:center;color:#8a827a;font-size:12px;">Kolaż jest pusty (0/3). Kliknij zdjęcie po lewej, aby dodać.</div>';

  vp.querySelectorAll('[data-add-pid]').forEach(el => el.onclick = () => { const pid = Number(el.getAttribute('data-add-pid')); if (selIds.has(pid)) return; if (sel.length >= 3) return alert('Kolaż może zawierać maksymalnie 3 zdjęcia.'); const f = ctx.rawAll.find(x => Number(x.id) === pid); if (f) { sel.push(f); window._renderCollageStudioPanels(0); } });
  rList.querySelectorAll('[data-up]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const i = Number(b.getAttribute('data-up')); if (i > 0) { [sel[i-1], sel[i]] = [sel[i], sel[i-1]]; window._renderCollageStudioPanels(0); } });
  rList.querySelectorAll('[data-dn]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const i = Number(b.getAttribute('data-dn')); if (i < sel.length - 1) { [sel[i+1], sel[i]] = [sel[i], sel[i+1]]; window._renderCollageStudioPanels(0); } });
  rList.querySelectorAll('[data-rem-idx]').forEach(el => el.onclick = () => { sel.splice(Number(el.getAttribute('data-rem-idx')), 1); window._renderCollageStudioPanels(0); });
  window._syncCollageSaveBtn?.();
};

(function(){
  const origMovePhoto = window.movePhoto;
  window.movePhoto = function(id, oldA) {
    origMovePhoto?.(id, oldA);
    const m = document.getElementById('jagaMoveModal');
    if (!m || window.innerWidth < 769) return;
    window._buildLaptopCollageStudio(m, id);
    const ctx = window._jcsStudioCtx, nameInp = m.querySelector('input[placeholder*="Nazwa kolażu"]'), baseSel = m.querySelector('select'), saveBtn = document.getElementById('jcsRightSaveBtn');
    window._syncCollageSaveBtn = () => { const ok = !!(nameInp && nameInp.value.trim()) && ctx.getSel().length > 0; if (saveBtn) { saveBtn.style.opacity = ok ? '1' : '0.45'; saveBtn.style.cursor = ok ? 'pointer' : 'not-allowed'; } };
    nameInp?.addEventListener('input', window._syncCollageSaveBtn);
    document.getElementById('jcsLeftViewport')?.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); const l = ctx.getCarousel(); if (l.length < 2) return; const d = e.deltaY > 0; if (d) l.push(l.shift()); else l.unshift(l.pop()); window._renderCollageStudioPanels(d ? 1 : -1); }, { passive: false });
    document.getElementById('jcsRightList')?.parentElement?.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); const s = ctx.getSel(); if (s.length > 1) { if (e.deltaY < 0) s.push(s.shift()); else s.unshift(s.pop()); window._renderCollageStudioPanels(0); } }, { passive: false });
    window._renderCollageStudioPanels(0);
    const closeStudio = () => { m.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = ''; document.documentElement.style.overscrollBehavior = ''; document.body.style.overscrollBehavior = ''; if (typeof window._reopenSettingsAfterAction === 'function') window._reopenSettingsAfterAction(); else if (ctx.startId) window.openPhotoSettingsMenu?.(null, ctx.startId, true); };
    saveBtn?.addEventListener('click', async () => {
      const sel = ctx.getSel().slice(), sub = (nameInp?.value || '').replace(/\//g, '-').trim(), b = (baseSel?.value || '').trim() || String(oldA || 'Ogólny').split('/')[0].trim();
      if (!sub) { alert('⚠️ Najpierw wpisz nazwę kolażu / folderu w środkowym oknie!'); nameInp?.focus(); return; }
      if (!sel.length) { alert('⚠️ Wybierz przynajmniej 1 zdjęcie do kolażu!'); return; }
      const fullTarget = b + ' / ' + sub, selIds = new Set(sel.map(x => Number(x.id)));
      if (ctx.rawAll.some(p => String(p.album_name || '').trim().toLowerCase() === fullTarget.toLowerCase() && !selIds.has(Number(p.id)))) { alert('🚫 Kolaż o nazwie "' + sub + '" już istnieje w folderze "' + b + '"! Zmień nazwę.'); nameInp?.focus(); nameInp?.select(); return; }
      saveBtn.disabled = true; saveBtn.textContent = '⏳ Zapisywanie...';
      for (let i = 0; i < sel.length; i++) await sb.from('photos').update({ album_name: fullTarget, photo_number: i + 1 }).eq('id', sel[i].id);
      if (typeof loadPhotos === 'function') await loadPhotos(b);
      closeStudio();
    });
    const cBtn = document.getElementById('jagaMoveCancelBtn'); if (cBtn) { cBtn.textContent = 'Zakończ / Zamknij'; cBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); closeStudio(); }; }
    m.onclick = (e) => { if (e.target === m) closeStudio(); };
  };
})();



// === PRZEBUDOWA ZAKLADKI ZDJECIA I ALBUMY (KWADRATOWE ZAKLADKI + OGOLNY + ZWIJANE FOLDERY - V162-A) ===
(function(){
  if (window._jagaPhotosFullRebuildV162) return; window._jagaPhotosFullRebuildV162 = true;
  window._admPhotosMainMode = 'closed';
  window._admExpandedFolders = new Set();
  window._admSingleUploadOpen = false;

  // Ostrzezenie przy usuwaniu zdjecia w folderze OGOLNY
  const origDelPhoto = window.deletePhoto;
  window.deletePhoto = async function(id, path) {
    const ph = (typeof allPhotos !== 'undefined' ? allPhotos : []).find(x => Number(x.id) === Number(id));
    const alb = String(ph?.album_name || 'Ogólny').trim();
    const isInSub = alb !== 'Ogólny';
    const extraWarn = isInSub
      ? ('\n\n⚠️ UWAGA: To zdjęcie należy również do: "' + alb + '"!\nUsunięcie go w folderze OGÓLNY spowoduje TRWAŁE usunięcie go także z kolażu oraz z folderu osobistego!')
      : '\n\n⚠️ UWAGA: Zdjęcie zostanie trwale usunięte z bazy oraz z każdego miejsca na stronie!';
    if (!(await window.jagaDialog('Czy na pewno usunąć zdjęcie Nr ' + (ph?.photo_number || id) + '?' + extraWarn, true))) return;
    window._skipNextConfirm = true;
    const origConf = window.confirm;
    window.confirm = () => true;
    try { if (typeof origDelPhoto === 'function') await origDelPhoto(id, path); }
    finally { window.confirm = origConf; window._skipNextConfirm = false; }
  };

  window.uploadDirectToFolder = function(folderName, isDirectory) {
    const target = folderName || 'Ogólny';
    window._jagaActiveUploadTargetFolder = target;
    const sel = document.getElementById('albumSelect') || document.getElementById('admAlbumSelect');
    const inp = document.getElementById('newAlbumName') || document.getElementById('admNewAlbumInput');
    if (sel) {
      if (!Array.from(sel.options).some(o => o.value === target)) sel.add(new Option(target, target));
      sel.value = target;
    }
    if (inp) { inp.value = target; inp.style.display = 'none'; }
    if (isDirectory) { window.triggerDirectPhotosFromDir?.(target); return; }
    const fInp = document.getElementById('newPhotoFiles') || document.getElementById('admPhotoFile');
    if (fInp) {
      fInp.onchange = async () => {
        if (fInp.files && fInp.files.length && typeof window.uploadAdminPhotos === 'function') {
          await window.uploadAdminPhotos();
          window._admExpandedFolders?.add?.(target);
          window.renderPhotosAndCollagesHub?.();
        }
      };
      fInp.click();
    }
  };
})();

// === WGRYWANIE ZDJEC Z KATALOGU BEZPOSREDNIO DO BIEZACEGO FOLDERU + UKLAD ZEWNETRZNY (V164-A) ===
window._jagaActiveUploadTargetFolder = 'Ogólny';

window.triggerDirectPhotosFromDir = function(targetFolder) {
  window._jagaActiveUploadTargetFolder = targetFolder || 'Ogólny';
  let inp = document.getElementById('jagaDirectDirFilesInp');
  if (!inp) {
    inp = document.createElement('input');
    inp.id = 'jagaDirectDirFilesInp';
    inp.type = 'file';
    inp.setAttribute('webkitdirectory', '');
    inp.setAttribute('directory', '');
    inp.multiple = true;
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = async () => {
      const files = Array.from(inp.files || []).filter(f => f.type && f.type.startsWith('image/'));
      inp.value = '';
      if (!files.length) return;
      const dest = window._jagaActiveUploadTargetFolder || 'Ogólny';
      const maxNum = (typeof allPhotos !== 'undefined' ? allPhotos : []).reduce((m, p) => Math.max(m, Number(p.photo_number || 0)), 0);
      let nextNum = maxNum + 1;
      for (const file of files) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const path = 'photos/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
        const { error: upErr } = await sb.storage.from('album-photos').upload(path, file);
        if (!upErr) {
          const pubUrl = sb.storage.from('album-photos').getPublicUrl(path).data?.publicUrl || '';
          await sb.from('photos').insert({ photo_number: nextNum++, album_name: dest, image_url: pubUrl, storage_path: path, description: '', likes: 0 });
        }
      }
      if (typeof loadPhotos === 'function') await loadPhotos(dest);
      window.renderPhotosAndCollagesHub?.();
      alert('✅ Dodano ' + files.length + ' zdjęć bezpośrednio do folderu "' + dest + '".');
    };
  }
  inp.click();
};

// === RENDERER: OGOLNY NA ZEWNETRZNEJ LISCIE NAD FOLDERAMI + PRZYCISKI WEWNATRZ (V164-B) ===
window.renderPhotosAndCollagesHub = function() {
  const photosTab = document.getElementById('admTab-photos');
  if (!photosTab) return;
  const list = (typeof allPhotos !== 'undefined' ? allPhotos : []).slice().sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
  const mode = window._admPhotosMainMode || 'closed';
  const isCol = (mode === 'collages'), isPhotosOpen = (mode === 'photos');

  const uploadBox = Array.from(photosTab.children).find(el => el.querySelector?.('#admPhotoFile'));
  Array.from(photosTab.children).forEach(el => {
    if (el.id === 'jagaTwoFoldersShell' || el.id === 'admCustomAlbumsBox' || el.id === 'adminPhotoGrid' || el.id === 'jagaCustomFoldersMount') return;
    if (uploadBox && el === uploadBox) { el.style.display = (isPhotosOpen && window._admSingleUploadOpen) ? 'block' : 'none'; return; }
    el.style.display = 'none';
  });

  let shell = document.getElementById('jagaTwoFoldersShell');
  if (!shell) { shell = document.createElement('div'); shell.id = 'jagaTwoFoldersShell'; photosTab.insertBefore(shell, photosTab.firstChild); }

  const colCount = new Set(list.map(p => String(p.album_name || '').trim()).filter(a => a.includes(' / '))).size;
  const sqTab = (act, id, lbl) => '<button type="button" id="' + id + '" style="flex:1;padding:12px 14px;border-radius:0px;border:1.5px solid #C59B48;background:' + (act ? '#C59B48' : '#1e1916') + ';color:' + (act ? '#141110' : '#F9F6F0') + ';font-size:14px;font-weight:800;cursor:pointer;">' + lbl + '</button>';

  shell.innerHTML =
    '<div style="display:flex;gap:10px;margin-bottom:14px;">' +
      sqTab(isPhotosOpen, 'btnTabAdmPhotos', '🖼️ Ustawienia Zdjęcia (' + list.length + ')') +
      sqTab(isCol, 'btnTabAdmCollages', '🧩 Ustawienia Kolaże (' + colCount + ')') +
    '</div>' +
    ((isPhotosOpen && (!window._admExpandedFolders || window._admExpandedFolders.size === 0)) ? '<button type="button" id="btnActAddFolder" style="width:100%;padding:11px 14px;margin-bottom:14px;border-radius:0px;border:1.5px solid #C59B48;background:#C59B48;color:#141110;font-size:14px;font-weight:800;cursor:pointer;">➕ Dodaj folder</button>' : '');

  document.getElementById('btnTabAdmPhotos').onclick = () => { window._admPhotosMainMode = isPhotosOpen ? 'closed' : 'photos'; window._admCollageFolderOpen = false; window.renderPhotosAndCollagesHub(); };
  document.getElementById('btnTabAdmCollages').onclick = () => { window._admPhotosMainMode = isCol ? 'closed' : 'collages'; window._admCollageFolderOpen = !isCol; window.renderPhotosAndCollagesHub(); };
  document.getElementById('btnActAddFolder')?.addEventListener('click', () => window.openJagaInstantInput('Nazwa nowego folderu:', '', false, (n) => {
    const c = String(n || '').replace(/\//g, '-').trim(); if (!c || c === 'Ogólny') return;
    window._admExpandedFolders.add(c); window._extraManualFolders = [...new Set([...(window._extraManualFolders || []), c])];
    window.renderPhotosAndCollagesHub();
  }));

  const mgr = document.getElementById('admCustomAlbumsBox'), grid = document.getElementById('adminPhotoGrid');
  let fMount = document.getElementById('jagaCustomFoldersMount');
  if (!fMount) { fMount = document.createElement('div'); fMount.id = 'jagaCustomFoldersMount'; photosTab.appendChild(fMount); }
  if (grid) grid.style.display = 'none';

  if (isCol) { fMount.style.display = 'none'; if (mgr) { mgr.style.display = 'block'; window.renderCustomAlbumsManager?.(); } return; }
  if (mgr) mgr.style.display = 'none';
  if (!isPhotosOpen) { fMount.style.display = 'none'; return; }

  fMount.style.display = 'block';
  const customFolders = [...new Set([...(window._extraManualFolders || []), ...list.map(p => String(p.album_name || '').split(' / ')[0].trim())].filter(a => a && a !== 'Ogólny'))].sort((a, b) => a.localeCompare(b, 'pl'));
  const expandedOne = (window._admExpandedFolders && window._admExpandedFolders.size > 0) ? Array.from(window._admExpandedFolders)[0] : '';
  const allFolders = expandedOne ? [expandedOne] : ['Ogólny', ...customFolders];
  const fBtn = (oc, bg, col, brd, lbl) => '<button type="button" onclick="' + oc + '" style="padding:9px 10px;border-radius:0px;background:' + bg + ';color:' + col + ';border:' + brd + ';font-size:12px;font-weight:800;cursor:pointer;">' + lbl + '</button>';

  fMount.innerHTML = allFolders.map(f => {
    const isSys = f === 'Ogólny', open = window._admExpandedFolders.has(f);
    const fPhotos = isSys ? list : list.filter(p => String(p.album_name || '').split(' / ')[0].trim() === f);
    const safe = f.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const twoBtns = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;">' +
      fBtn('uploadDirectToFolder(\'' + safe + '\',false)', '#C59B48', '#141110', 'none', '📷 Dodaj zdjęcie') +
      fBtn('triggerDirectPhotosFromDir(\'' + safe + '\')', '#241F1C', '#F9F6F0', '1px solid #C59B48', '📁 Dodaj zdjęcia') +
    '</div>';
    const extraFolderBtns = isSys ? '' : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">' +
      fBtn('renameCustomAlbum(\'' + safe + '\')', '#241F1C', '#facc15', '1px solid #C59B48', '✏️ Zmień nazwę folderu') +
      fBtn('openDeleteGroupDialog(\'' + safe + '\',false)', '#991b1b', '#fff', '1px solid #ef4444', '🗑️ Usuń folder') +
    '</div>';
    const cards = open ? (fPhotos.length ? '<div class="admin-photo-grid" style="margin-top:12px;">' + fPhotos.map(p => {
      const sub = String(p.album_name || '').includes(' / ') ? (' • 🧩 ' + escHtml(String(p.album_name).split(' / ')[1])) : '';
      return '<div class="admin-photo-card" data-photo-id="' + p.id + '" style="display:flex;flex-direction:column;justify-content:space-between;"><img src="' + p.image_url + '" style="width:100%;height:160px;object-fit:cover;border-radius:6px;margin-bottom:6px;"><div style="height:54px;overflow-y:auto;font-size:0.83rem;"><strong>Nr ' + p.photo_number + '</strong> (' + escHtml(String(p.album_name || 'Ogólny').split(' / ')[0]) + sub + ') • ♥ ' + (p.likes || 0) + '</div><div style="height:44px;overflow-y:auto;font-size:0.78rem;color:#ccc;">' + (p.description ? escHtml(p.description) : '<em>Brak opisu</em>') + '</div><div style="display:block;margin-top:auto;"><button type="button" onclick="openPhotoSettingsMenu(this,' + p.id + ')" class="btn-card btn-card-gold" style="width:100%;justify-content:center;padding:8px 12px;font-size:13px;cursor:pointer;">⚙️ Ustawienia</button></div></div>';
    }).join('') + '</div>' : '<p style="color:#8a827a;font-size:13px;margin:10px 0 0;">Folder jest pusty.</p>') : '';

    return '<div style="background:#141110;border:1.5px solid ' + (isSys ? '#C59B48' : (open ? '#facc15' : 'rgba(197,155,72,0.4)')) + ';margin-bottom:10px;padding:12px;">' +
      '<div onclick="window._toggleAdmFolder(\'' + safe + '\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;">' +
        '<strong style="color:' + (isSys ? '#facc15' : (open ? '#facc15' : '#F9F6F0')) + ';font-size:14px;">' + (isSys ? '🏠' : (open ? '📂' : '📁')) + ' ' + escHtml(f) + ' (' + fPhotos.length + ')' + (isSys ? ' — systemowy' : '') + '</strong>' +
        '<span style="color:#C59B48;font-size:12px;font-weight:800;">' + (open ? '▲ Zwiń' : '▼ Rozwiń') + '</span>' +
      '</div>' + (open ? (twoBtns + extraFolderBtns + cards) : '') +
    '</div>';
  }).join('');
};

window._toggleAdmFolder = function(f) { if (window._admExpandedFolders.has(f)) window._admExpandedFolders.delete(f); else window._admExpandedFolders.add(f); window.renderPhotosAndCollagesHub(); };
const _prevSw164 = window.switchAdmTab; window.switchAdmTab = function(n, fp) { _prevSw164?.(n, fp); if (n === 'photos') { window._admPhotosMainMode = 'closed'; window._admCollageFolderOpen = false; setTimeout(() => window.renderPhotosAndCollagesHub?.(), 60); } };
const _prevLd164 = window.loadPhotos; if (typeof _prevLd164 === 'function') window.loadPhotos = async function(k) { await _prevLd164(k); if (document.getElementById('admTab-photos')?.style.display !== 'none') window.renderPhotosAndCollagesHub?.(); };

// === V165 WYLACZONY ===
(function(){ return;
  if (window._jagaCleanAdminEntryV165) return; window._jagaCleanAdminEntryV165 = true;

  const hideSubBackHubBtns = () => {
    document.querySelectorAll('#admBackHubBtn, button[onclick*="switchAdmTab(\'hub\')"]').forEach(b => { b.style.display = 'none'; });
  };
  new MutationObserver(hideSubBackHubBtns).observe(document.body, { childList: true, subtree: true });
  hideSubBackHubBtns();

  document.addEventListener('click', (e) => {
    const navAdm = e.target.closest?.('#nav-admin');
    if (!navAdm) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    // 1. Zamkniecie wszystkich otwartych okien i wyczyszczenie stanow zakladek
    document.querySelectorAll('#jagaColSettingsSheet, #jagaInstantBox, #jagaMoveModal, #jagaDelGroupModal, #jagaFbConfirmModal').forEach(el => el.remove());
    document.documentElement.style.overflow = ''; document.body.style.overflow = '';
    document.documentElement.style.overscrollBehavior = ''; document.body.style.overscrollBehavior = '';

    window._admPhotosMainMode = 'closed';
    window._admCollageFolderOpen = false;
    window._admSingleUploadOpen = false;
    window._admExpandedFolders?.clear?.();
    window._currentAdmSubTab = 'hub';

    // 2. Wyczyszczenie stosu historii wstecz do czystego stanu: #home -> #admin
    try {
      history.replaceState({ page: 'home' }, '', '#home');
      history.pushState({ page: 'admin', adminTab: 'hub', collageOpen: false }, '', '#admin');
    } catch (err) {}

    // 3. Przejscie na glowny ekran Panelu Admina
    document.querySelectorAll('.page-view').forEach(s => s.classList.toggle('active', s.id === 'page-admin'));
    window.syncActiveNavLink?.('admin');
    window.syncTopBackButton?.('admin');
    window.switchAdmTab?.('hub', true);
    hideSubBackHubBtns();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, true);
})();









// === MODUL V172: CZYSTY STOS LIFO ZOLTEJ STRZALKI W ADMINIE ===
(function(){
  if (window._jagaNavV172) return; window._jagaNavV172 = true;
  const st = { stack: [{ tab: 'hub', sub: '', folder: '' }], busy: false };
  const isAdm = () => !!document.getElementById('page-admin')?.classList.contains('active');
  const hideOld = () => { const pt = document.getElementById('admTab-photos'); if (!pt) return; Array.from(pt.children).forEach(el => { if (el.id !== 'jagaTwoFoldersShell' && el.id !== 'admCustomAlbumsBox' && el.id !== 'jagaCustomFoldersMount') el.style.setProperty('display', 'none', 'important'); }); };
  const paint = () => {
    let b = document.getElementById('btnBackTop'); if (!b) { b = document.createElement('button'); b.id = 'btnBackTop'; b.type = 'button'; document.body.appendChild(b); }
    const hasM = !!document.querySelector('#jagaFbConfirmModal, #jagaInstantBox, #jagaMoveModal, #jagaDelGroupModal, #jagaColSettingsSheet');
    const show = isAdm() && (st.stack.length > 1 || hasM);
    const hb = document.querySelector('header')?.getBoundingClientRect().bottom || 0;
    if (b.parentElement !== document.body) document.body.appendChild(b);
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); window.JagaNav.BACK(); };
    b.style.cssText = 'display:' + (show ? 'inline-flex' : 'none') + '!important;align-items:center!important;justify-content:center!important;position:fixed!important;top:' + (hb > 10 ? Math.round(hb) + 8 : 14) + 'px!important;left:12px!important;padding:7px 11px!important;background:#141110!important;border:2px solid #facc15!important;border-radius:8px!important;z-index:2147483645!important;cursor:pointer!important;';
    b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="display:block;pointer-events:none;"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>';
  };
  window.syncTopBackButton = paint; window.addEventListener('scroll', paint, { passive: true });
  const oSw = window.switchAdmTab;
  const apply = v => {
    st.busy = true;
    try {
      const t = v.tab || 'hub';
      ['hub','photos','blacklist','lock','stats','offer'].forEach(k => { const el = document.getElementById('admTab-' + k); if (el) el.style.display = (k === t ? 'block' : 'none'); });
      window.renderDynamicAdminNav?.(t);
      window._admPhotosMainMode = (t === 'photos' && v.sub) ? v.sub : 'closed';
      window._admCollageFolderOpen = (t === 'photos' && v.sub === 'collages');
      window._admExpandedFolders?.clear?.(); if (v.folder) window._admExpandedFolders?.add?.(v.folder);
      if (t === 'photos') { window.renderPhotosAndCollagesHub?.(); hideOld(); }
      if (t === 'blacklist') window.loadBlacklist?.();
      if (t === 'lock') window.buildFullSettingsTab?.();
      if (t === 'offer') window.renderAdminOfferManager?.();
      if (t === 'stats') { window.loadAdminStats?.(); const s = document.getElementById('admStatsBox'), vm = document.getElementById('admVisitorsMount'), dm = document.getElementById('admDesktopAnalyticsMount'); if (s) s.style.display = (!v.sub || v.sub === 'summary') ? 'block' : 'none'; if (vm) { vm.style.display = v.sub === 'history' ? 'block' : 'none'; if (v.sub === 'history') window.renderVisitorsHistoryTab?.(); } if (dm) { dm.style.display = v.sub === 'full' ? 'block' : 'none'; if (v.sub === 'full') window.renderDesktopFullAnalytics?.(); } }
    } finally { st.busy = false; paint(); }
  };
  window.JagaNav = {
    get state() { return st; },
    RESET_ADMIN() { document.querySelectorAll('#jagaColSettingsSheet,#jagaInstantBox,#jagaMoveModal,#jagaDelGroupModal,#jagaFbConfirmModal').forEach(e => e.remove()); st.stack = [{ tab: 'hub', sub: '', folder: '' }]; apply(st.stack[0]); },
    PUSH(v) { if (st.busy || !isAdm()) return; const top = st.stack[st.stack.length - 1], nx = Object.assign({ tab: top.tab, sub: '', folder: '' }, v); if (top.tab !== nx.tab || top.sub !== nx.sub || top.folder !== nx.folder) st.stack.push(nx); paint(); },
    BACK() { if (!isAdm()) return; if (document.getElementById('jagaFbConfirmModal')) { document.getElementById('jagaFbConfirmModal').remove(); window._reopenSettingsAfterAction?.(); paint(); return; } if (document.querySelector('#jagaInstantBox,#jagaMoveModal,#jagaDelGroupModal')) { window.closeJagaAdminModal?.(false); window._closeInstantFromRouter?.(); paint(); return; } if (document.getElementById('jagaColSettingsSheet')) { window.closeCollageSettingsMenu?.(false, true); paint(); return; } if (st.stack.length <= 1) { paint(); return; } st.stack.pop(); apply(st.stack[st.stack.length - 1]); }
  };
  window.switchAdmTab = function(n, fp) { const t = ['hub','photos','blacklist','lock','stats','offer'].includes(n) ? n : 'hub'; oSw?.(t, true); if (!st.busy) { if (t === 'hub') st.stack = [{ tab: 'hub', sub: '', folder: '' }]; else window.JagaNav.PUSH({ tab: t, sub: t === 'photos' ? 'closed' : '' }); } hideOld(); paint(); };
  const oHub = window.renderPhotosAndCollagesHub;
  window.renderPhotosAndCollagesHub = function() {
    oHub?.(); hideOld();
    const m = window._admPhotosMainMode || 'closed', r = document.getElementById('btnTabAdmPhotos')?.parentElement;
    if (r) r.style.display = (m === 'closed') ? 'flex' : 'none';
    const bP = document.getElementById('btnTabAdmPhotos'), bC = document.getElementById('btnTabAdmCollages');
    if (bP) bP.onclick = () => { window._admPhotosMainMode = 'photos'; window._admCollageFolderOpen = false; window.JagaNav.PUSH({ tab: 'photos', sub: 'photos' }); window.renderPhotosAndCollagesHub(); };
    if (bC) bC.onclick = () => { window._admPhotosMainMode = 'collages'; window._admCollageFolderOpen = true; window.JagaNav.PUSH({ tab: 'photos', sub: 'collages' }); window.renderPhotosAndCollagesHub(); };
    paint();
  };
  window._toggleAdmFolder = function(f) { const op = !window._admExpandedFolders?.has(f); if (op) window._admExpandedFolders.add(f); else window._admExpandedFolders.delete(f); window.JagaNav.PUSH({ tab: 'photos', sub: 'photos', folder: op ? f : '' }); window.renderPhotosAndCollagesHub(); };
  document.addEventListener('click', e => { const tl = e.target.closest?.('header a, .nav-links a'); if (tl) { const raw = (tl.id || '').replace('nav-', '') || 'home'; window.JagaNav.RESET_ADMIN(); setTimeout(paint, 40); } if (!st.busy && isAdm()) { if (e.target.closest?.('#jagaVisitorsSubTabBtn')) window.JagaNav.PUSH({ tab: 'stats', sub: 'history' }); if (e.target.closest?.('#jagaDesktopAnalyticsBtn')) window.JagaNav.PUSH({ tab: 'stats', sub: 'full' }); if (e.target.closest?.('#jagaSummarySubTabBtn')) window.JagaNav.PUSH({ tab: 'stats', sub: 'summary' }); } }, true);
  setTimeout(() => { hideOld(); paint(); }, 120);
})();
// === MODUL V173: WLASNE RAMKI INFORMACYJNE I POTWIERDZENIA W STYLU JAGA-STUDIO ===
(function(){
  if (window._jagaStyledDialogsV173) return; window._jagaStyledDialogsV173 = true;

  window.jagaDialog = function(message, isConfirm, titleText) {
    return new Promise((resolve) => {
      document.getElementById('jagaStyledAlertOverlay')?.remove();
      const ov = document.createElement('div');
      ov.id = 'jagaStyledAlertOverlay';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';

      const box = document.createElement('div');
      box.style.cssText = 'background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:20px 18px;width:100%;max-width:410px;color:#F9F6F0;box-shadow:0 18px 46px rgba(0,0,0,0.95),0 0 20px rgba(197,155,72,0.25);margin:auto;text-align:center;';

      const title = titleText || (isConfirm ? '⚠️ Potwierdzenie' : '✨ Jaga-Studio Splotów');
      const btnsHtml = isConfirm
        ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;">' +
            '<button type="button" id="jagaDlgYes" style="padding:11px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:14px;cursor:pointer;">OK</button>' +
            '<button type="button" id="jagaDlgNo" style="padding:11px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;font-size:14px;cursor:pointer;">Anuluj</button>' +
          '</div>'
        : '<div style="margin-top:16px;">' +
            '<button type="button" id="jagaDlgYes" style="width:100%;padding:11px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:14px;cursor:pointer;">OK</button>' +
          '</div>';

      box.innerHTML =
        '<div style="color:#facc15;font-size:16px;font-weight:800;margin-bottom:10px;">' + String(title) + '</div>' +
        '<div style="font-size:14px;color:#F9F6F0;line-height:1.5;white-space:pre-line;word-break:break-word;">' + String(message ?? '').replace(/</g, '&lt;') + '</div>' +
        btnsHtml;

      ov.appendChild(box);
      document.body.appendChild(ov);

      const finish = (val) => {
        document.removeEventListener('keydown', onKey, true);
        ov.remove();
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(false); }
      };
      document.addEventListener('keydown', onKey, true);
      document.getElementById('jagaDlgYes').onclick = () => finish(true);
      const noBtn = document.getElementById('jagaDlgNo');
      if (noBtn) noBtn.onclick = () => finish(false);
      ov.onclick = (e) => { if (e.target === ov) finish(false); };
      document.getElementById('jagaDlgYes').focus();
    });
  };

  window.alert = function(msg) { window.jagaDialog(msg, false); };
})();
// === MODUL V174: WIDOK FOLDEROW + STRZALKA #btnBackTop TYLKO DO STRON I PODSTRON ===
(function(){
  if (window._jagaFixFoldersReturnV174) return; window._jagaFixFoldersReturnV174 = true;

  const hasAnyModal = () => !!document.querySelector('#jagaStyledAlertOverlay, #jagaFbConfirmModal, #jagaInstantBox, #jagaMoveModal, #jagaDelGroupModal, #jagaColSettingsSheet');

  const restorePhotosModeView = () => {
    if (window._admPhotosMainMode === 'photos') {
      const mgr = document.getElementById('admCustomAlbumsBox');
      if (mgr) mgr.style.display = 'none';
      window.renderPhotosAndCollagesHub?.();
    }
  };

  const origMgr174 = window.renderCustomAlbumsManager;
  window.renderCustomAlbumsManager = function() {
    if (window._admPhotosMainMode === 'photos') {
      restorePhotosModeView();
      return;
    }
    if (typeof origMgr174 === 'function') origMgr174();
  };

  const origCloseAdm174 = window.closeJagaAdminModal;
  window.closeJagaAdminModal = function(fromPop) {
    if (typeof origCloseAdm174 === 'function') origCloseAdm174(fromPop);
    setTimeout(restorePhotosModeView, 20);
  };

  const origSyncBtn = window.syncTopBackButton;
  window.syncTopBackButton = function() {
    if (typeof origSyncBtn === 'function') origSyncBtn();
    const b = document.getElementById('btnBackTop');
    if (b && hasAnyModal()) b.style.setProperty('display', 'none', 'important');
  };

  if (window.JagaNav && typeof window.JagaNav.BACK === 'function') {
    const origBack174 = window.JagaNav.BACK.bind(window.JagaNav);
    window.JagaNav.BACK = function() {
      if (hasAnyModal()) return;
      origBack174();
      setTimeout(restorePhotosModeView, 30);
    };
  }
})();
// === MODUL V175: CZYSTE OKNO USUWANIA FOLDERU BEZ POZOSTALOSCI PODGLADU ZDJECIA ===
(function(){
  if (window._jagaCleanPreviewV175) return; window._jagaCleanPreviewV175 = true;
  new MutationObserver(() => {
    const delM = document.getElementById('jagaDelGroupModal');
    if (delM) {
      delM.querySelectorAll('.admin-photo-card').forEach(el => el.remove());
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
// === MODUL V176: CZYSTY NAGLOWEK OTWARTEGO FOLDERU (BEZ PRZYCISKU ZWIN I BEZ KLIKALNOSCI) ===
(function(){
  if (window._jagaStaticOpenHeaderV176) return; window._jagaStaticOpenHeaderV176 = true;
  const cleanOpenHeader = () => {
    const mount = document.getElementById('jagaCustomFoldersMount');
    if (!mount) return;
    mount.querySelectorAll('div').forEach(el => {
      if (el.textContent && el.textContent.includes('▲ Zwiń') && el.children.length <= 3 && el.offsetHeight > 0 && el.offsetHeight < 80) {
        el.removeAttribute('onclick');
        el.onclick = (e) => { e.preventDefault(); e.stopPropagation(); };
        el.style.cursor = 'default';
        el.style.userSelect = 'none';
        el.querySelectorAll('span, div, button').forEach(ch => {
          if (ch.textContent && ch.textContent.trim() === '▲ Zwiń') {
            ch.style.display = 'none';
            ch.textContent = '';
          }
        });
      }
    });
  };
  new MutationObserver(cleanOpenHeader).observe(document.body, { childList: true, subtree: true });
})();
// === MODUL V178: PEWNY ZAPIS ZMIANY NAZWY FOLDERU (ZAPISZ + ENTER) W SUPABASE ===
(function(){
  if (window._jagaRenameFolderFixV178) return; window._jagaRenameFolderFixV178 = true;

  window.renameFolderOrGroup = async function(oldName, newNameRaw) {
    const oldClean = String(oldName || '').trim();
    const newClean = String(newNameRaw || '').trim().replace(/\s+/g, ' ');
    if (!oldClean || oldClean === 'Ogólny' || !newClean || newClean === 'Ogólny' || oldClean === newClean) return false;

    try {
      const custom = JSON.parse(localStorage.getItem('jaga_custom_albums_v1') || '[]');
      const updated = Array.from(new Set(custom.map(x => (x === oldClean ? newClean : x)).concat(newClean)));
      localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(updated));
    } catch (e) {}

    if (window.supabaseClient) {
      const photos = Array.isArray(window.allPhotos) ? window.allPhotos : [];
      const toUpdate = photos.filter(ph => {
        const a = String(ph.album_name || 'Ogólny').trim();
        return a === oldClean || a.startsWith(oldClean + ' / ');
      });
      for (const ph of toUpdate) {
        const curA = String(ph.album_name || '').trim();
        const nextA = curA === oldClean ? newClean : (newClean + curA.slice(oldClean.length));
        const { error } = await window.supabaseClient.from('photos').update({ album_name: nextA }).eq('id', ph.id);
        if (!error) ph.album_name = nextA;
      }
    }

    if (window._admExpandedFolders) {
      window._admExpandedFolders.delete(oldClean);
      window._admExpandedFolders.add(newClean);
    }
    if (typeof window.fetchPhotos === 'function') await window.fetchPhotos();
    if (typeof window.renderPhotosAndCollagesHub === 'function') window.renderPhotosAndCollagesHub();
    return true;
  };
})();
// === MODUL V179: PEWNE NADPISANIE ZMIANY NAZWY FOLDERU W SUPABASE ===
(function(){
  if (window._jagaRenameAlbumFinalV179) return; window._jagaRenameAlbumFinalV179 = true;

  window.renameCustomAlbum = function(oldName) {
    const oldClean = String(oldName || '').trim();
    if (!oldClean || oldClean === 'Ogólny') return alert('Album systemowy "Ogólny" nie może być edytowany.');

    window.openJagaInstantInput('Nowa nazwa dla albumu "' + oldClean + '":', oldClean, false, async (newNameRaw) => {
      const newName = String(newNameRaw || '').trim().replace(/\s+/g, ' ');
      if (!newName || newName === oldClean) return;
      if (newName === 'Ogólny') return alert('Nazwa "Ogólny" jest zarezerwowana dla albumu systemowego.');

      const client = (typeof sb !== 'undefined' ? sb : null) || window.sb || window.supabaseClient;
      if (!client) return alert('Brak połączenia z bazą Supabase.');

      const { error } = await client.from('photos').update({ album_name: newName }).eq('album_name', oldClean);
      if (error) return alert('Błąd zmiany nazwy albumu: ' + error.message);

      if (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) {
        allPhotos.forEach(ph => { if (String(ph.album_name || '').trim() === oldClean) ph.album_name = newName; });
      }
      try {
        const custom = JSON.parse(localStorage.getItem('jaga_custom_albums_v1') || '[]');
        const updated = Array.from(new Set(custom.map(x => (x === oldClean ? newName : x)).concat(newName)));
        localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(updated));
      } catch (e) {}

      if (typeof currentAlbum !== 'undefined' && currentAlbum === oldClean) currentAlbum = newName;
      if (window._admExpandedFolders) {
        window._admExpandedFolders.delete(oldClean);
        window._admExpandedFolders.add(newName);
      }
      if (typeof loadPhotos === 'function') await loadPhotos();
      if (typeof window.renderPhotosAndCollagesHub === 'function') window.renderPhotosAndCollagesHub();
    });
  };
})();
// === MODUL V181: PELNA OBSLUGA ZMIANY NAZWY, USUWANIA FOLDERU I STOSU STRZALKI ===
(function(){
  if (window._jagaFolderLifecycleV181) return; window._jagaFolderLifecycleV181 = true;

  const syncLocalFolderList = (removeName, addName) => {
    try {
      const raw = JSON.parse(localStorage.getItem('jaga_custom_albums_v1') || '[]');
      let list = Array.isArray(raw) ? raw.map(x => String(x || '').trim()).filter(Boolean) : [];
      if (removeName) list = list.filter(x => x !== removeName && !x.startsWith(removeName + ' / '));
      if (addName && addName !== 'Ogólny' && !list.includes(addName)) list.push(addName);
      localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(list)); window._extraManualFolders = list;
    } catch (e) {}
  };

  window.renameCustomAlbum = function(oldName) {
    const oldClean = String(oldName || '').trim();
    if (!oldClean || oldClean === 'Ogólny') return alert('Album systemowy "Ogólny" nie może być edytowany.');
    window.openJagaInstantInput('Nowa nazwa dla folderu "' + oldClean + '":', oldClean, false, async (newNameRaw) => {
      const newName = String(newNameRaw || '').trim().replace(/\s+/g, ' ');
      if (!newName || newName === oldClean) return;
      if (newName === 'Ogólny') return alert('Nazwa "Ogólny" jest zarezerwowana dla folderu systemowego.');

      const client = (typeof sb !== 'undefined' ? sb : null) || window.sb || window.supabaseClient;
      if (!client) return alert('Brak połączenia z bazą Supabase.');

      const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
      const matching = list.filter(ph => {
        const a = String(ph.album_name || '').trim();
        return a === oldClean || a.startsWith(oldClean + ' / ');
      });

      for (const ph of matching) {
        const curA = String(ph.album_name || '').trim();
        const nextA = curA === oldClean ? newName : (newName + curA.slice(oldClean.length));
        const { data, error } = await client.from('photos').update({ album_name: nextA }).eq('id', ph.id).select('id');
        if (error) return alert('Błąd Supabase: ' + error.message);
        if (!data || !data.length) return alert('Baza Supabase zablokowała zmianę nazwy (brak uprawnień UPDATE dla photos).');
        ph.album_name = nextA;
      }

      syncLocalFolderList(oldClean, newName);
      if (typeof currentAlbum !== 'undefined' && currentAlbum === oldClean) currentAlbum = newName;
      if (window._admExpandedFolders) {
        window._admExpandedFolders.delete(oldClean);
        window._admExpandedFolders.add(newName);
      }
      if (window.JagaNav && Array.isArray(window.JagaNav.stack)) {
        window.JagaNav.stack.forEach(item => {
          if (item && item.folder === oldClean) item.folder = newName;
        });
      }
      if (typeof loadPhotos === 'function') await loadPhotos();
      window.renderPhotosAndCollagesHub?.();
    });
  };
  window.jagaDeleteFolderClean = async function(folderName, deletePhotosToo) {
    const clean = String(folderName || '').trim();
    if (!clean || clean === 'Ogólny') return;
    const client = (typeof sb !== 'undefined' ? sb : null) || window.sb || window.supabaseClient;
    if (!client) return alert('Brak połączenia z bazą Supabase.');

    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
    const matching = list.filter(ph => {
      const a = String(ph.album_name || '').trim();
      return a === clean || a.startsWith(clean + ' / ');
    });

    if (deletePhotosToo) {
      if (!(await window.jagaDialog('Czy na pewno TRWALE usunąć folder "' + clean + '" wraz ze wszystkimi zdjęciami (' + matching.length + ')?', true))) return;
      for (const ph of matching) {
        if (ph.storage_path) { try { await client.storage.from('photos').remove([ph.storage_path]); } catch (e) {} }
        const { error } = await client.from('photos').delete().eq('id', ph.id);
        if (error) return alert('Błąd usuwania zdjęcia: ' + error.message);
      }
    } else {
      for (const ph of matching) {
        const { error } = await client.from('photos').update({ album_name: 'Ogólny' }).eq('id', ph.id);
        if (error) return alert('Błąd przenoszenia zdjęcia do Ogólny: ' + error.message);
        ph.album_name = 'Ogólny';
      }
    }

    syncLocalFolderList(clean, null);
    if (window._admExpandedFolders) window._admExpandedFolders.delete(clean);
    if (window.JagaNav && Array.isArray(window.JagaNav.stack)) {
      while (window.JagaNav.stack.length && window.JagaNav.stack[window.JagaNav.stack.length - 1]?.folder === clean) {
        window.JagaNav.stack.pop();
      }
    }
    document.getElementById('jagaDelGroupModal')?.remove();
    if (typeof loadPhotos === 'function') await loadPhotos();
    window.renderPhotosAndCollagesHub?.();
    window.syncTopBackButton?.();
  };

  window.deleteCustomAlbum = function(folderName) { window.jagaDeleteFolderClean(folderName, false); };
  window.deleteGroupAndPhotos = function(folderName) { window.jagaDeleteFolderClean(folderName, true); };
})();
// === MODUL V182: OCHRONA FOLDEROW ADMINA (SLOWA KLUCZOWE: ADMIN / ADMINISTRATOR) ===
(function(){
  return; if (window._jagaAdminOnlyFolderGuardV182) return; window._jagaAdminOnlyFolderGuardV182 = true;

  window.isAdminProtectedFolder = function(albumName) {
    return /\badmin(istrator[a-z]*)?\b|admina/i.test(String(albumName || ''));
  };

  const hideProtectedInClientGallery = () => {
    const gal = document.getElementById('gallery') || document.getElementById('galleryGrid') || document.querySelector('.gallery-grid');
    if (!gal) return;
    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
    const protectedIds = new Set(list.filter(ph => window.isAdminProtectedFolder(ph.album_name)).map(ph => String(ph.id)));
    if (!protectedIds.size) return;
    gal.querySelectorAll('[data-id], [data-photo-id]').forEach(card => {
      const pid = card.getAttribute('data-id') || card.getAttribute('data-photo-id');
      if (pid && protectedIds.has(String(pid))) card.remove();
    });
    document.querySelectorAll('#albumFilter option, .album-pill, .album-tab, [data-album]').forEach(el => {
      const val = el.value || el.getAttribute('data-album') || el.textContent || '';
      if (window.isAdminProtectedFolder(val)) el.remove();
    });
  };

  new MutationObserver(hideProtectedInClientGallery).observe(document.body, { childList: true, subtree: true });

  const autoRenameTestOnce = async () => {
    const client = (typeof sb !== 'undefined' ? sb : null) || window.sb || window.supabaseClient;
    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
    if (!client || !list.length) return;
    const targetName = 'TEST (do wglądu admina)';
    const toFix = list.filter(ph => {
      const root = String(ph.album_name || '').split(' / ')[0].trim();
      return root === 'TEST' || root === 'TESTu';
    });
    if (!toFix.length) return;
    for (const ph of toFix) {
      const curA = String(ph.album_name || '').trim();
      const root = curA.split(' / ')[0].trim();
      const nextA = curA === root ? targetName : (targetName + curA.slice(root.length));
      const { error } = await client.from('photos').update({ album_name: nextA }).eq('id', ph.id);
      if (!error) ph.album_name = nextA;
    }
    try {
      const raw = JSON.parse(localStorage.getItem('jaga_custom_albums_v1') || '[]');
      const nextList = Array.from(new Set(raw.filter(x => x !== 'TEST' && x !== 'TESTu').concat(targetName)));
      localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(nextList));
      window._extraManualFolders = nextList;
    } catch (e) {}
    window.renderPhotosAndCollagesHub?.();
  };

  setInterval(() => {
    hideProtectedInClientGallery();
    if (document.body.classList.contains('admin-mode') || localStorage.getItem('admin_session') === '1') autoRenameTestOnce();
  }, 1500);
})();
// === MODUL V183: SCISLA BLOKADA FOLDEROW ADMIN / ADMINISTRATOR W GALERII KLIENTA ===
(function(){
  return; if (window._jagaStrictAdminAlbumLockV183) return; window._jagaStrictAdminAlbumLockV183 = true;

  const isProtected = (txt) => /admin/i.test(String(txt || ''));
  window.isAdminProtectedFolder = isProtected;

  const origRenderGal183 = window.renderGallery;
  if (typeof origRenderGal183 === 'function') {
    window.renderGallery = function(...args) {
      if (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) {
        const real = allPhotos;
        try {
          allPhotos = real.filter(ph => !isProtected(ph.album_name));
          return origRenderGal183.apply(this, args);
        } finally {
          allPhotos = real;
        }
      }
      return origRenderGal183.apply(this, args);
    };
  }

  const purgeProtectedDom = () => {
    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
    const blockedUrls = new Set();
    const blockedNums = new Set();
    list.forEach(ph => {
      if (isProtected(ph.album_name)) {
        if (ph.image_url) blockedUrls.add(String(ph.image_url).split('?')[0]);
        if (ph.url) blockedUrls.add(String(ph.url).split('?')[0]);
        if (ph.photo_number) blockedNums.add('Nr ' + ph.photo_number);
      }
    });

    const pubRoot = document.getElementById('gallerySection') || document.getElementById('publicGallery') || document.querySelector('main') || document.body;
    pubRoot.querySelectorAll('#albumSelectPublic option, #albumFilter option, .album-pill, .album-btn, [data-album]').forEach(el => {
      if (el.id === 'nav-admin' || el.closest('#adminPanelBox, header, nav, footer, .footer, #adminLoginModal, #secretAdminTrigger')) return;
      const v = el.value || el.getAttribute('data-album') || el.textContent || '';
      if (isProtected(v)) el.remove();
    });

    if (!blockedUrls.size && !blockedNums.size) return;
    pubRoot.querySelectorAll('.gallery-card, .photo-card, .collage-slide, [data-photo-id]').forEach(card => {
      if (card.closest('#adminPanelBox')) return;
      const img = card.querySelector('img');
      const src = img ? String(img.getAttribute('src') || img.src || '').split('?')[0] : '';
      const txt = card.textContent || '';
      const hitUrl = src && Array.from(blockedUrls).some(u => u && src.includes(u.slice(-36)));
      const hitNum = Array.from(blockedNums).some(n => txt.includes(n));
      if (hitUrl || hitNum) card.remove();
    });
  };

  new MutationObserver(purgeProtectedDom).observe(document.body, { childList: true, subtree: true });
  setInterval(purgeProtectedDom, 800);
})();
// === MODUL V184: UKRYCIE PRZYCISKOW I ZDJEC ADMIN W PUBLICZNYM ALBUMIE KLIENTA ===
(function(){
  return; if (window._jagaHideAdminAlbumBtnsV184) return; window._jagaHideAdminAlbumBtnsV184 = true;
  const hasAdminWord = (s) => /\badmin(istrator[a-z]*)?\b|admina/i.test(String(s || ''));

  const cleanClientAlbumUI = () => {
    document.querySelectorAll('button, a, option, [data-album]').forEach(el => {
      if (el.id === 'nav-admin' || el.closest('#adminPanelBox, header, nav, footer, .footer, #adminLoginModal, #secretAdminTrigger')) return;
      const txt = (el.textContent || el.value || el.getAttribute('data-album') || '').trim();
      if (txt && txt.length < 80 && hasAdminWord(txt)) el.remove();
    });

    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos : [];
    const hiddenPhotos = list.filter(ph => hasAdminWord(ph.album_name));
    if (!hiddenPhotos.length) return;
    const blockedParts = hiddenPhotos.map(ph => String(ph.image_url || ph.url || '').split('?')[0].slice(-36)).filter(Boolean);
    const blockedNums = hiddenPhotos.map(ph => ph.photo_number).filter(Boolean);

    document.querySelectorAll('.gallery-card, .photo-card, .album-card, .collage-slide, [data-photo-id]').forEach(card => {
      if (card.closest('#adminPanelBox')) return;
      const img = card.querySelector('img');
      const src = img ? String(img.getAttribute('src') || img.src || '').split('?')[0] : '';
      const txt = card.textContent || '';
      const bySrc = src && blockedParts.some(part => src.includes(part));
      const byNum = blockedNums.some(n => new RegExp('(^|\\D)' + n + '(\\D|$)').test(txt));
      if (bySrc || byNum) card.remove();
    });
  };

  new MutationObserver(cleanClientAlbumUI).observe(document.body, { childList: true, subtree: true });
  setInterval(cleanClientAlbumUI, 500);
})();
// === MODUL V185: TRWALY ZAPIS PUSTYCH FOLDEROW W LOCALSTORAGE ===
(function(){
  if (window._jagaPersistEmptyFoldersV185) return; window._jagaPersistEmptyFoldersV185 = true;
  const KEY = 'jaga_custom_albums_v1';

  const loadStoredFolders = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      const list = Array.isArray(raw) ? raw.map(x => String(x || '').trim()).filter(x => x && x !== 'Ogólny') : [];
      window._extraManualFolders = Array.from(new Set([...(window._extraManualFolders || []), ...list]));
    } catch (e) {}
  };

  loadStoredFolders();

  const origHub185 = window.renderPhotosAndCollagesHub;
  window.renderPhotosAndCollagesHub = function() {
    loadStoredFolders();
    if (typeof origHub185 === 'function') origHub185();
    try {
      const cur = Array.isArray(window._extraManualFolders) ? window._extraManualFolders.filter(x => x && x !== 'Ogólny') : [];
      localStorage.setItem(KEY, JSON.stringify(Array.from(new Set(cur))));
    } catch (e) {}
  };
})();
// === MODUL V186: ZATRZYMANIE LISTY FOLDEROW W MIEJSCU PO COFNIECIU / USUNIECIU ===
(function(){
  if (window._jagaRestoreFolderFocusV186) return; window._jagaRestoreFolderFocusV186 = true;

  const focusFolderOnList = (folderName, fallbackPrevName) => {
    const mount = document.getElementById('jagaCustomFoldersMount');
    if (!mount) return;
    const rows = Array.from(mount.querySelectorAll('div[onclick*="_toggleAdmFolder"]'));
    if (!rows.length) return;
    const findRow = (name) => name ? rows.find(r => (r.getAttribute('onclick') || '').includes("'" + name.replace(/'/g, "\\'") + "'")) : null;
    const target = findRow(folderName) || findRow(fallbackPrevName) || rows[0];
    if (!target) return;
    const box = target.parentElement || target;
    box.scrollIntoView({ behavior: 'auto', block: 'center' });
    box.style.outline = '2px solid #facc15';
    setTimeout(() => { if (box) box.style.outline = ''; }, 1400);
  };

  const origTog186 = window._toggleAdmFolder;
  window._toggleAdmFolder = function(f) {
    window._lastOpenedAdmFolder = f;
    if (typeof origTog186 === 'function') origTog186(f);
  };

  if (window.JagaNav && typeof window.JagaNav.BACK === 'function') {
    const origBack186 = window.JagaNav.BACK.bind(window.JagaNav);
    window.JagaNav.BACK = function() {
      const prevFolder = window._admExpandedFolders && window._admExpandedFolders.size > 0
        ? Array.from(window._admExpandedFolders)[0]
        : (window._lastOpenedAdmFolder || '');
      origBack186();
      if (prevFolder && (!window._admExpandedFolders || window._admExpandedFolders.size === 0)) {
        setTimeout(() => focusFolderOnList(prevFolder, null), 40);
      }
    };
  }

  const origDel186 = window.jagaDeleteFolderClean;
  if (typeof origDel186 === 'function') {
    window.jagaDeleteFolderClean = async function(folderName, deletePhotosToo) {
      const clean = String(folderName || '').trim();
      const custom = Array.isArray(window._extraManualFolders) ? window._extraManualFolders.slice().sort((a, b) => a.localeCompare(b, 'pl')) : [];
      const all = ['Ogólny', ...custom.filter(x => x && x !== 'Ogólny')];
      const idx = all.indexOf(clean);
      const prevNeighbor = idx > 0 ? all[idx - 1] : 'Ogólny';
      await origDel186(folderName, deletePhotosToo);
      setTimeout(() => focusFolderOnList(prevNeighbor, 'Ogólny'), 60);
    };
  }
})();
// === MODUL V187: PELNE USUWANIE FOLDEROW (PUSTYCH I ZE ZDJECIAMI) + STOS STRZALKI ===
(function(){
  if (window._jagaDelModalUnifiedV187) return; window._jagaDelModalUnifiedV187 = true;

  const origOpenDel187 = window.openDeleteGroupDialog;
  window.openDeleteGroupDialog = function(groupName, isCollage) {
    if (isCollage) {
      if (typeof origOpenDel187 === 'function') origOpenDel187(groupName, true);
      return;
    }
    const clean = String(groupName || '').trim();
    if (!clean || clean === 'Ogólny') return alert('Album systemowy "Ogólny" nie może zostać usunięty.');

    document.getElementById('jagaDelGroupModal')?.remove();
    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos) ? allPhotos : []).filter(p => {
      const a = String(p.album_name || '').trim();
      return a === clean || a.startsWith(clean + ' / ');
    });

    const ov = document.createElement('div');
    ov.id = 'jagaDelGroupModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,9,8,0.88);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';

    const btnsHtml = list.length === 0
      ? '<button type="button" id="btnDelEmptyFolder" style="width:100%;padding:12px;margin-bottom:10px;border-radius:8px;background:#991b1b;color:#fff;border:1px solid #ef4444;font-weight:800;font-size:14px;cursor:pointer;">🗑️ Usuń pusty folder</button>'
      : '<button type="button" id="btnDelFolderOnly" style="width:100%;padding:11px;margin-bottom:8px;border-radius:8px;background:#C59B48;color:#141110;border:none;font-weight:800;font-size:13px;cursor:pointer;">📁 Usuń tylko folder (zdjęcia pozostają w Ogólny)</button>' +
        '<button type="button" id="btnDelFolderAndPhotos" style="width:100%;padding:11px;margin-bottom:10px;border-radius:8px;background:#991b1b;color:#fff;border:1px solid #ef4444;font-weight:800;font-size:13px;cursor:pointer;">🔥 Usuń folder WRAZ ZE ZDJĘCIAMI (' + list.length + ')</button>';

    ov.innerHTML =
      '<div style="background:#1e1916;border:1.5px solid #C59B48;border-radius:14px;padding:18px;width:100%;max-width:390px;color:#F9F6F0;box-shadow:0 12px 35px rgba(0,0,0,0.85);margin:auto;">' +
        '<h4 style="color:#facc15;margin:0 0 8px 0;font-size:16px;">🗑️ Usuń folder: ' + String(clean).replace(/</g, '&lt;') + '</h4>' +
        '<p style="font-size:13px;color:#C8BFB6;margin-bottom:14px;">Liczba zdjęć w folderze: <strong>' + list.length + '</strong>.</p>' +
        btnsHtml +
        '<button type="button" id="btnDelGroupCancel" style="width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid #666;color:#ccc;font-weight:700;cursor:pointer;">Anuluj</button>' +
      '</div>';

    document.body.appendChild(ov);
    const closeM = () => ov.remove();
    document.getElementById('btnDelGroupCancel').onclick = closeM;
    ov.onclick = (e) => { if (e.target === ov) closeM(); };

    const emptyBtn = document.getElementById('btnDelEmptyFolder');
    if (emptyBtn) emptyBtn.onclick = async () => { closeM(); await window.jagaDeleteFolderClean?.(clean, false); };

    const onlyBtn = document.getElementById('btnDelFolderOnly');
    if (onlyBtn) onlyBtn.onclick = async () => { closeM(); await window.jagaDeleteFolderClean?.(clean, false); };

    const allBtn = document.getElementById('btnDelFolderAndPhotos');
    if (allBtn) allBtn.onclick = async () => { closeM(); await window.jagaDeleteFolderClean?.(clean, true); };
  };
})();
// === MODUL V188: CZYSZCZENIE USUNIETEGO FOLDERU ZE STOSU JAGANAV I PAMIECI ===
(function(){
  if (window._jagaPurgeDeletedFromStackV188) return; window._jagaPurgeDeletedFromStackV188 = true;

  const purgeFolderFromNav = (folderName) => {
    const clean = String(folderName || '').trim();
    if (!clean) return;
    if (window._lastOpenedAdmFolder === clean) window._lastOpenedAdmFolder = '';
    if (window._admExpandedFolders) window._admExpandedFolders.delete(clean);
    const navState = window.JagaNav && window.JagaNav.state;
    if (navState && Array.isArray(navState.stack)) {
      navState.stack = navState.stack.filter(item => !item || item.folder !== clean);
      if (!navState.stack.length) navState.stack.push({ tab: 'hub', sub: '', folder: '' });
    }
    window.syncTopBackButton?.();
  };

  const origDel188 = window.jagaDeleteFolderClean;
  if (typeof origDel188 === 'function') {
    window.jagaDeleteFolderClean = async function(folderName, deletePhotosToo) {
      await origDel188(folderName, deletePhotosToo);
      purgeFolderFromNav(folderName);
    };
  }

  const origRename188 = window.renameCustomAlbum;
  if (typeof origRename188 === 'function') {
    window.renameCustomAlbum = function(oldName) {
      if (typeof origRename188 === 'function') origRename188(oldName);
    };
  }
})();
// === MODUL V189: DOPISANIE NOWO UTWORZONEGO FOLDERU DO STOSU NAWIGACJI JAGANAV ===
(function(){
  if (window._jagaPushNewFolderV189) return; window._jagaPushNewFolderV189 = true;

  const origHub189 = window.renderPhotosAndCollagesHub;
  window.renderPhotosAndCollagesHub = function() {
    if (typeof origHub189 === 'function') origHub189();
    const addBtn = document.getElementById('btnActAddFolder');
    if (addBtn && addBtn.dataset.v189 !== '1') {
      addBtn.dataset.v189 = '1';
      addBtn.onclick = () => {
        window.openJagaInstantInput('Nazwa nowego folderu:', '', false, (n) => {
          const clean = String(n || '').replace(/\//g, '-').trim();
          if (!clean || clean === 'Ogólny') return;
          window._admExpandedFolders.clear();
          window._admExpandedFolders.add(clean);
          window._lastOpenedAdmFolder = clean;
          window._extraManualFolders = [...new Set([...(window._extraManualFolders || []), clean])];
          try { localStorage.setItem('jaga_custom_albums_v1', JSON.stringify(window._extraManualFolders)); } catch (e) {}
          window.JagaNav?.PUSH?.({ tab: 'photos', sub: 'photos', folder: clean });
          window.renderPhotosAndCollagesHub();
        });
      };
    }
  };
})();

// === MODUL V190: PRZYWROCENIE KARTY Z FOLDEROW DO PODGLADU I ANIMACJI (V145/V147) ===
(function(){
  if (window._jagaRestoreCardFlyV190) return; window._jagaRestoreCardFlyV190 = true;
  const origQuery = document.querySelector.bind(document);
  document.querySelector = function(sel) {
    if (typeof sel === 'string' && sel.startsWith('#adminPhotoGrid .admin-photo-card[data-photo-id=')) {
      const idPart = sel.slice('#adminPhotoGrid '.length);
      return origQuery('#jagaCustomFoldersMount ' + idPart) || origQuery(sel);
    }
    return origQuery(sel);
  };
})();

// === MODUL V197: PRZYWROCENIE CZYSTEJ STRUKTURY FOLDEROW I KOLAZY ===
(function(){
  if (window._jagaCleanRestoreV197) return; window._jagaCleanRestoreV197 = true;
  const toCleanAlbum = (raw) => {
    const s = String(raw || '').trim();
    if (!s.includes('FOLDER:') && !s.includes('KOLAZ:')) return s || 'Ogólny';
    let folder = 'Ogólny', col = '';
    s.split('|').map(x => x.trim()).forEach(t => {
      if (t.startsWith('FOLDER:')) folder = t.slice(7).trim() || 'Ogólny';
      else if (t.startsWith('KOLAZ:')) col = t.slice(6).trim();
    });
    return col ? (folder + ' / ' + col) : folder;
  };
  const restoreDbOnce = async () => {
    if (typeof sb === 'undefined' || !Array.isArray(allPhotos) || !allPhotos.length) return;
    const { data: sess } = await sb.auth.getSession(); if (!sess?.session) return;
    let changed = 0;
    for (const p of allPhotos) {
      const next = toCleanAlbum(p.album_name);
      if (next !== String(p.album_name || '').trim()) {
        await sb.from('photos').update({ album_name: next }).eq('id', p.id);
        p.album_name = next; changed++;
      }
    }
    if (changed > 0 && typeof loadPhotos === 'function') await loadPhotos();
  };
  setTimeout(restoreDbOnce, 1200);
})();


// === MODUL V198: STABILNY WIDOK USTAWIENIA KOLAZE (BRAK ZNIKANIA KART) ===
(function(){
  if (window._jagaStableCollagesViewV198) return; window._jagaStableCollagesViewV198 = true;
  const origMgr = window.renderCustomAlbumsManager;
  window.renderCustomAlbumsManager = function() {
    if (window._admPhotosMainMode === 'collages') window._admCollageFolderOpen = true;
    if (typeof origMgr === 'function') origMgr();
    const mgr = document.getElementById('admCustomAlbumsBox');
    if (mgr && window._admPhotosMainMode === 'collages') {
      mgr.style.display = 'block';
      const mount = document.getElementById('jagaCustomFoldersMount');
      if (mount) mount.style.display = 'none';
    }
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('#btnTabAdmCollages')) {
      window._admPhotosMainMode = 'collages';
      window._admCollageFolderOpen = true;
      setTimeout(() => window.renderCustomAlbumsManager?.(), 20);
    }
  }, true);
})();


// === MODUL V199: BLOKADA ZAKLADEK TEST / ADMIN / ADMINISTRATOR DLA KLIENTA ===
(function(){
  if (window._jagaBlockAdminTestTabsV199) return; window._jagaBlockAdminTestTabsV199 = true;
  const isSecretName = (s) => /\b(test|admin(istrator[a-z]*)?|admina)\b/i.test(String(s || ''));
  const isAdmNow = () => document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));

  const origBuild = window._jagaBuildAlbumData;
  window._jagaBuildAlbumData = function() {
    const res = origBuild ? origBuild.apply(this, arguments) : null;
    if (!res || isAdmNow()) return res;
    res.albums = (res.albums || []).filter(a => a === 'Ogólny' || !isSecretName(a));
    if (isSecretName(currentAlbum)) {
      currentAlbum = 'Ogólny';
      return origBuild ? origBuild.apply(this, arguments) : res;
    }
    res.cards = (res.cards || []).filter(c => !c.isCollage || !isSecretName(c.items?.[0]?.album_name));
    return res;
  };

  const cleanSecretDom = () => {
    if (isAdmNow()) return;
    document.querySelectorAll('#albumTabs .album-tab, #albumFilter option').forEach(el => {
      if (isSecretName(el.textContent || el.value || '')) el.remove();
    });
  };
  new MutationObserver(cleanSecretDom).observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { cleanSecretDom(); if (typeof window.renderAlbum === 'function') window.renderAlbum(); }, 250);
})();


// === MODUL V200: PELNE OSTRZEZENIE O MIEJSCACH ZDJEC PRZY USUWANIU FOLDERU ===
(function(){
  if (window._jagaFullFolderDelWarnV200) return; window._jagaFullFolderDelWarnV200 = true;
  const origDel = window.jagaDeleteFolderClean;
  if (typeof origDel !== 'function') return;
  window.jagaDeleteFolderClean = async function(folderName, deletePhotosToo) {
    if (!deletePhotosToo) return origDel.apply(this, arguments);
    const clean = String(folderName || '').trim();
    const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos) ? allPhotos : []).filter(ph => {
      const a = String(ph.album_name || '').trim();
      return a === clean || a.startsWith(clean + ' / ');
    });
    const details = list.map(ph => {
      const a = String(ph.album_name || '').trim();
      const places = ['Ogólny', 'Folder: ' + clean];
      if (a.includes(' / ')) places.push('Kolaż: ' + a.split(' / ').slice(1).join(' / ').trim());
      return '• Zdjęcie ID ' + (ph.photo_number || ph.id) + ' (' + places.join(', ') + ')';
    }).join('\n');
    const msg = 'Czy na pewno TRWALE usunąć folder "' + clean + '" wraz ze wszystkimi zdjęciami (' + list.length + ')?\n\n' +
      (details ? (details + '\n\n') : '') +
      '⚠️ UWAGA: Wszystkie powyższe zdjęcia zostaną usunięte WSZĘDZIE (z folderu Ogólny, z folderu "' + clean + '" oraz z powiązanych kolaży)!';
    if (!(await window.jagaDialog(msg, true, '⚠️ Trwałe usunięcie ze wszystkich miejsc'))) return;
    const origDlg = window.jagaDialog;
    window.jagaDialog = async () => true;
    try { return await origDel.apply(this, arguments); } finally { window.jagaDialog = origDlg; }
  };
})();

// === MODUL V201: PULA FOLDERU + WYBRANE NA SRODKU + ANIMACJA OPADANIA KART ===
(function(){
  if (window._jagaCollageBookAnimV201) return; window._jagaCollageBookAnimV201 = true;
  const origBuild = window._buildLaptopCollageStudio;
  window._buildLaptopCollageStudio = function(modalEl, startPhotoId) {
    if (typeof origBuild === 'function') origBuild(modalEl, startPhotoId);
    const ctx = window._jcsStudioCtx;
    if (!ctx || !Array.isArray(ctx.rawAll) || !ctx.rawAll.length) return;
    const activeF = (window._admExpandedFolders && window._admExpandedFolders.size > 0) ? Array.from(window._admExpandedFolders)[0] : '';
    const startPh = ctx.rawAll.find(x => Number(x.id) === Number(startPhotoId));
    const folderRoot = (activeF && activeF !== 'Ogólny') ? activeF : (startPh ? String(startPh.album_name || 'Ogólny').split('/')[0].trim() : 'Ogólny');
    let pool = folderRoot === 'Ogólny'
      ? ctx.rawAll.slice()
      : ctx.rawAll.filter(p => String(p.album_name || '').split('/')[0].trim().toLowerCase() === folderRoot.toLowerCase());
    pool.sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    if (startPh && !pool.some(x => Number(x.id) === Number(startPhotoId))) pool = [startPh, ...pool];
    const idx = pool.findIndex(x => Number(x.id) === Number(startPhotoId));
    const rotated = idx > 0 ? [...pool.slice(idx), ...pool.slice(0, idx)] : pool;
    ctx.getCarousel = () => rotated;
    const hdr = modalEl?.querySelector('strong');
    if (hdr) hdr.textContent = '📁 ' + folderRoot + ' (' + rotated.length + ')';
    window._renderCollageStudioPanels?.(0);
  };
  const origRenderPanels = window._renderCollageStudioPanels;
  window._renderCollageStudioPanels = function(flipDir) {
    const vp = document.getElementById('jcsLeftViewport');
    const oldMid = vp?.querySelector('.jcs-book-card-mid');
    const ghostHtml = (flipDir && oldMid) ? oldMid.outerHTML : '';
    if (typeof origRenderPanels === 'function') origRenderPanels(0);
    if (!flipDir || !vp || !ghostHtml) return;
    const incoming = vp.querySelector(flipDir > 0 ? '.jcs-book-card-bot' : '.jcs-book-card-top');
    const newMid = vp.querySelector('.jcs-book-card-mid');
    vp.insertAdjacentHTML('beforeend', ghostHtml);
    const ghost = vp.lastElementChild;
    if (ghost) {
      ghost.style.cssText += ';position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);z-index:20;pointer-events:none;transition:transform 0.42s ease,opacity 0.38s ease;';
      requestAnimationFrame(() => { ghost.style.transform = 'translateY(' + (flipDir > 0 ? '-135%' : '35%') + ') scale(0.9)'; ghost.style.opacity = '0'; });
      setTimeout(() => ghost.remove(), 430);
    }
    if (newMid) {
      newMid.style.transition = 'none';
      newMid.style.transform = 'translateY(' + (flipDir > 0 ? '85px' : '-85px') + ') rotateX(' + (flipDir > 0 ? '35deg' : '-35deg') + ') scale(0.94)';
      newMid.style.opacity = '0.45';
      void newMid.offsetWidth;
      newMid.style.transition = 'transform 0.45s cubic-bezier(0.22,1,0.36,1),opacity 0.38s ease';
      newMid.style.transform = 'translateY(0) rotateX(0deg) scale(1)';
      newMid.style.opacity = '1';
    }
  };
})();


// === MODUL V202: PELNE OSTRZEZENIE PRZY USUWANIU KOLAZU WRAZ ZE ZDJECIAMI ===
(function(){
  if (window._jagaFullCollageDelWarnV202) return; window._jagaFullCollageDelWarnV202 = true;
  new MutationObserver(() => {
    const btnAll = document.getElementById('btnColDelAll');
    if (!btnAll || btnAll.dataset.v202 === '1') return;
    btnAll.dataset.v202 = '1';
    const box = document.getElementById('jagaColDelBox');
    const fullName = box?.querySelector('p strong')?.textContent?.trim() || '';
    const origClick = btnAll.onclick;
    btnAll.onclick = async function(e) {
      const list = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos) ? allPhotos : []).filter(p => String(p.album_name || '').trim() === fullName);
      if (!list.length && typeof origClick === 'function') return origClick.call(this, e);
      const parts = fullName.split(' / '), base = parts[0].trim(), sub = parts.slice(1).join(' / ').trim() || fullName;
      const details = list.map(ph => '• Zdjęcie ID ' + (ph.photo_number || ph.id) + ' (Ogólny, Folder: ' + base + ', Kolaż: ' + sub + ')').join('\n');
      const msg = 'Czy na pewno TRWALE usunąć kolaż "' + sub + '" wraz ze wszystkimi zdjęciami (' + list.length + ')?\n\n' + details + '\n\n⚠️ UWAGA: Wszystkie powyższe zdjęcia zostaną usunięte WSZĘDZIE (z folderu Ogólny, z folderu "' + base + '" oraz z tego kolażu)!';
      if (!(await window.jagaDialog(msg, true, '⚠️ Trwałe usunięcie ze wszystkich miejsc'))) return;
      const origDlg = window.jagaDialog;
      window.jagaDialog = async () => true;
      try { if (typeof origClick === 'function') await origClick.call(this, e); } finally { window.jagaDialog = origDlg; }
    };
  }).observe(document.body, { childList: true, subtree: true });
})();


// === MODUL V203: BLOKADA PRZEWIJANIA POD DIALOGIEM + CZYSTY OPIS POD ZDJECIAMI ===
(function(){
  if (window._jagaCleanCardCaptionV203) return; window._jagaCleanCardCaptionV203 = true;
  const lockAlertScroll = (e) => {
    if (document.getElementById('jagaStyledAlertOverlay')) e.preventDefault();
  };
  document.addEventListener('wheel', lockAlertScroll, { passive: false, capture: true });
  document.addEventListener('touchmove', lockAlertScroll, { passive: false, capture: true });
  new MutationObserver(() => {
    const hasDlg = !!document.getElementById('jagaStyledAlertOverlay');
    if (hasDlg) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    }
  }).observe(document.body, { childList: true });

  const cleanFolderCardCaptions = () => {
    const mount = document.getElementById('jagaCustomFoldersMount');
    if (!mount || !Array.isArray(allPhotos)) return;
    const totalAll = allPhotos.length;
    mount.querySelectorAll('div[style*="border:1.5px solid"]').forEach(box => {
      const hdr = box.querySelector('div strong')?.textContent || '';
      const fName = hdr.replace(/^[^\w\p{L}]+/u, '').replace(/\s*\(\d+\).*$/, '').trim() || 'Ogólny';
      const cards = box.querySelectorAll('.admin-photo-card');
      const totalInView = fName === 'Ogólny' ? totalAll : cards.length;
      cards.forEach(c => {
        const pid = Number(c.getAttribute('data-photo-id') || 0);
        const ph = allPhotos.find(x => Number(x.id) === pid);
        const meta = c.children[1];
        if (!ph || !meta) return;
        meta.innerHTML = '<strong>ID ' + ph.photo_number + '</strong> z ' + totalInView + ' • ' + escHtml(fName) + ' • ♥ ' + (ph.likes || 0);
      });
    });
  };
  const origHub203 = window.renderPhotosAndCollagesHub;
  window.renderPhotosAndCollagesHub = function() {
    if (typeof origHub203 === 'function') origHub203();
    cleanFolderCardCaptions();
  };
  setTimeout(cleanFolderCardCaptions, 200);
})();


// === MODUL V204: POZOSTAWIENIE RAMKI USTAWIENIA PRZY WYMIANIE ZDJECIA ===
(function(){
  if (window._jagaKeepSettingsOnReplaceV204) return; window._jagaKeepSettingsOnReplaceV204 = true;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('#psS');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const hdr = document.querySelector('#jagaColSettingsSheet div')?.textContent || '';
    const numMatch = hdr.match(/Nr\s*(\d+)/i);
    const ph = (typeof allPhotos !== 'undefined' ? allPhotos : []).find(x => Number(x.photo_number) === Number(numMatch?.[1] || 0));
    if (!ph) return;
    if (typeof window.replacePhotoFile === 'function') {
      window.replacePhotoFile(ph.id, ph.storage_path || '', ph.photo_number);
    }
  }, true);

  const origLoad204 = window.loadPhotos;
  if (typeof origLoad204 === 'function') {
    window.loadPhotos = async function() {
      const res = await origLoad204.apply(this, arguments);
      const ov = document.getElementById('jagaColSettingsSheet');
      const prevImg = ov?.querySelector('.jaga-float-preview img');
      const hdr = ov?.querySelector('div')?.textContent || '';
      const mNum = hdr.match(/Nr\s*(\d+)/i);
      if (prevImg && mNum) {
        const ph = (typeof allPhotos !== 'undefined' ? allPhotos : []).find(x => Number(x.photo_number) === Number(mNum[1]));
        if (ph && ph.image_url) prevImg.src = ph.image_url + '?t=' + Date.now();
      }
      return res;
    };
  }
})();


// === MODUL V205: TWARDA BLOKADA 1 POLUBIENIA STRONY NA KLIENTA (IP + URZADZENIE + BAZA) ===
(function(){
  if (window._jagaStrictSingleSiteLikeV205) return; window._jagaStrictSingleSiteLikeV205 = true;
  let busyLike = false;
  const getDeviceFp = () => {
    try {
      const raw = [navigator.userAgent, navigator.language, screen.width + 'x' + screen.height, screen.colorDepth, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.hardwareConcurrency || 0, navigator.deviceMemory || 0].join('|');
      let h = 2166136261;
      for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
      return 'fp_' + (h >>> 0).toString(16);
    } catch (e) { return ''; }
  };
  const readDeepFlag = async () => {
    try { if (localStorage.getItem('jaga_site_liked') === '1') return true; } catch (e) {}
    try { if (document.cookie.split(';').some(c => c.trim().startsWith('jaga_site_liked=1'))) return true; } catch (e) {}
    try { if ('caches' in window) { const c = await caches.open('jaga-like-guard-v1'); if (await c.match('/__jaga_liked__')) return true; } } catch (e) {}
    return false;
  };
  const markLikedLocally = async () => {
    try { localStorage.setItem('jaga_site_liked', '1'); } catch (e) {}
    try { document.cookie = 'jaga_site_liked=1; max-age=315360000; path=/; SameSite=Lax'; } catch (e) {}
    try { if ('caches' in window) { const c = await caches.open('jaga-like-guard-v1'); await c.put('/__jaga_liked__', new Response('1')); } } catch (e) {}
    window._syncSiteLikeVisual?.();
  };
  window.toggleWholeSiteLike = async function() {
    if (busyLike || typeof sb === 'undefined') return;
    if (await readDeepFlag()) { await markLikedLocally(); return alert('Dziękujemy! Już polubiłeś(aś) naszą aplikację (1 polubienie na osobę).'); }
    busyLike = true;
    try {
      const geo = await (window.getVisitorGeoInfo?.() || Promise.resolve({ ip: '' }));
      const ip = String(geo?.ip || '').trim(), cid = String(window.getJagaClientId?.() || '').trim(), fp = getDeviceFp();
      const cntEl = document.getElementById('siteLikeCount');
      const { data, error } = await sb.rpc('jaga_like_site_once', { p_ip: ip, p_cid: cid, p_fp: fp });
      if (!error && data && typeof data === 'object') {
        await markLikedLocally();
        if (cntEl && typeof data.likes === 'number') cntEl.textContent = String(Math.max(1, data.likes));
        if (data.already) return alert('Dziękujemy! Twoje polubienie z tego urządzenia/sieci jest już zapisane.');
        await window.recordVisitorActivity?.('❤️ Polubił(a) aplikację');
        return;
      }
      await markLikedLocally();
      const { data: d2, error: e2 } = await sb.rpc('jaga_toggle_site_like', { p_delta: 1 });
      if (!e2 && cntEl && typeof d2 === 'number') cntEl.textContent = String(Math.max(1, d2));
      await window.recordVisitorActivity?.('❤️ Polubił(a) aplikację');
    } finally { setTimeout(() => { busyLike = false; }, 500); }
  };
  window.addEventListener('load', () => setTimeout(async () => {
    if (await readDeepFlag()) { window._syncSiteLikeVisual?.(); return; }
    if (typeof sb === 'undefined') return;
    try {
      const geo = await (window.getVisitorGeoInfo?.() || Promise.resolve({ ip: '' }));
      const { data } = await sb.rpc('jaga_check_site_liked', { p_ip: String(geo?.ip || '').trim(), p_cid: String(window.getJagaClientId?.() || '').trim(), p_fp: getDeviceFp() });
      if (data === true) await markLikedLocally();
    } catch (e) {}
  }, 800));
})();


// === MODUL V207: NATYCHMIASTOWE ZIELONE PIGULKI PO ZALOGOWANIU ADMINA ===
(function(){
  if (window._jagaInstantGreenPillsV207) return; window._jagaInstantGreenPillsV207 = true;
  let liveStarted = false;

  const ensureAdminTopPills = async () => {
    if (typeof sb === 'undefined') return;
    const isAdm = document.documentElement.classList.contains('jaga-adm-ok') && Object.keys(localStorage).some(k => k.includes('auth-token'));
    if (!isAdm) return;
    const card = document.querySelector('#page-home .business-card');
    if (card && !document.getElementById('jagaLiveVisitorsBox')) {
      card.insertAdjacentHTML('afterbegin',
        '<div id="jagaLiveVisitorsBox" style="align-self:flex-start;display:inline-flex;align-items:center;gap:8px;background:rgba(21,128,61,0.22);border:1px solid #22c55e;color:#4ade80;padding:6px 14px;border-radius:8px;font-size:13px;font-weight:700;margin-bottom:4px;">' +
          '<span style="width:9px;height:9px;border-radius:50%;background:#22c55e;display:inline-block;box-shadow:0 0 8px #22c55e;"></span>' +
          '<span>Klienci aktywni teraz: <strong id="jagaLiveVisitorsCount" style="color:#fff;font-size:14px;">0</strong></span>' +
        '</div>'
      );
    }
    if (!liveStarted) {
      liveStarted = true;
      const cid = window.getJagaClientId?.() || ('adm-' + Date.now());
      const ch = sb.channel('jaga-studio-live-users-v207', { config: { presence: { key: cid } } });
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState() || {};
        const cnt = Object.values(st).flat().filter(u => !u.is_owner).length;
        const n = document.getElementById('jagaLiveVisitorsCount');
        if (n) n.textContent = String(cnt);
      });
      ch.subscribe(async (s) => { if (s === 'SUBSCRIBED') await ch.track({ is_owner: true, online_at: Date.now() }); });
    }
  };

  window.addEventListener('hashchange', ensureAdminTopPills);
  setInterval(ensureAdminTopPills, 700);
  setTimeout(ensureAdminTopPills, 200);
})();
// === MODUL V208: TELEFON BEZ PRZYCISKU ZAMKNIJ + STALA RAMKA + BRAK SAMOZAMYKANIA ZOOMU ===
(function(){
  if (window._jagaMobileLightboxFixV208) return; window._jagaMobileLightboxFixV208 = true;
  const st = document.createElement('style');
  st.textContent = 'html.is-phone #jagaCloseZoomBtn, html.is-phone #jagaCloseSingleZoom { display: none !important; }';
  document.head.appendChild(st);
  const fixOverlayLayout = () => {
    const ov = document.getElementById('jagaZoomOverlay');
    if (!ov) return;
    ov.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;max-height:100dvh;background:rgba(10,9,8,0.98);z-index:2147483647;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;box-sizing:border-box;';
    const vp = document.getElementById('jagaZoomViewport');
    if (vp) vp.style.cssText = 'flex:1 1 auto;min-height:0;width:100%;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;touch-action:none;';
    const ft = document.getElementById('jagaZoomFooter') || ov.lastElementChild;
    if (ft && ft !== vp) {
      ft.id = 'jagaZoomFooter';
      ft.style.cssText = 'flex:0 0 auto;width:100%;background:#1e1916;border-top:2px solid #d4af37;padding:10px 14px calc(10px + env(safe-area-inset-bottom, 0px));color:#eee;z-index:30;touch-action:auto;box-sizing:border-box;opacity:1!important;visibility:visible!important;display:block!important;';
    }
    if (vp && !vp.dataset.zoomGuard) {
      vp.dataset.zoomGuard = '1';
      vp.addEventListener('touchend', function(e) {
        const img = document.getElementById('jagaZoomTarget');
        const tr = img?.style?.transform || '';
        const m = tr.match(/scale\(([\d.]+)/);
        const sc = m ? parseFloat(m[1]) : 1;
        if (sc > 1.03 || document.documentElement.classList.contains('is-phone')) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      }, true);
    }
  };
  const oOpen = window.openLightbox;
  window.openLightbox = function(i) { oOpen?.(i); fixOverlayLayout(); setTimeout(fixOverlayLayout, 50); };
  const oCol = window.openCollageLightbox;
  window.openCollageLightbox = function(items, idx, title) { oCol?.(items, idx, title); fixOverlayLayout(); setTimeout(fixOverlayLayout, 50); };
  window.addEventListener('resize', fixOverlayLayout);
  window.addEventListener('popstate', function(e) {
    const ov = document.getElementById('jagaZoomOverlay');
    if (ov) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (typeof window.closeJagaFeed === 'function') window.closeJagaFeed(true);
      else { ov.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = ''; }
      if (location.hash !== '#album') {
        try { history.replaceState({ page: 'album' }, '', '#album'); } catch (err) {}
      }
    }
  }, true);
})();

// === MODUL V209: DOMYSLNE WYKLUCZENIE ADMINA ZE STATYSTYK + PUKNIECIE COFA POWIEKSZONE ZDJECIE ===
(function(){
  if (window._jagaAdminStatsAndTapZoomV209) return; window._jagaAdminStatsAndTapZoomV209 = true;
  if (Object.keys(localStorage).some(k => k.includes('auth-token') || k.startsWith('sb-')) && localStorage.getItem('jaga_owner_device') !== '0') {
    localStorage.setItem('jaga_owner_device', '1');
  }
  window.isOwnerDeviceExcluded = function() {
    if (localStorage.getItem('jaga_owner_device') === '0') return false;
    if (localStorage.getItem('jaga_owner_device') === '1') return true;
    if (document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab) return true;
    if (Object.keys(localStorage).some(k => k.includes('auth-token') || k.startsWith('sb-'))) return true;
    return false;
  };
  const oAdminLogin = window.adminLogin;
  if (typeof oAdminLogin === 'function') {
    window.adminLogin = async function() {
      const res = await oAdminLogin.apply(this, arguments);
      if (localStorage.getItem('jaga_owner_device') !== '0') localStorage.setItem('jaga_owner_device', '1');
      return res;
    };
  }
  window.adminLogout = async function() {
    try { if (typeof sb !== 'undefined' && sb.auth) await sb.auth.signOut(); } catch (e) {}
    window._jagaAdminUnlockedInTab = false;
    window._currentAdmSubTab = 'hub';
    localStorage.removeItem('jaga_adm_dev');
    if (localStorage.getItem('jaga_owner_device') !== '0') localStorage.setItem('jaga_owner_device', '1');
    document.documentElement.classList.remove('jaga-adm-ok');
    document.getElementById('jagaLiveVisitorsBox')?.remove();
    if (typeof window.updateAdminUI === 'function') window.updateAdminUI(false);
    if (typeof window.syncAdminNavVisibility === 'function') await window.syncAdminNavVisibility();
    if (typeof window.cleanHeaderAndLayout === 'function') window.cleanHeaderAndLayout();
    if (typeof window.showPage === 'function') window.showPage('home');
  };
  const syncStatsToggleInSettings = () => {
    const lockTab = document.getElementById('admTab-lock');
    if (!lockTab) return;
    let box = document.getElementById('admSettingsStatsExcludeBox');
    if (!box) {
      lockTab.insertAdjacentHTML('afterbegin',
        '<div id="admSettingsStatsExcludeBox" style="margin-bottom:18px;padding:14px;background:#141110;border:1px solid rgba(212,175,55,0.4);border-radius:10px;">' +
          '<h3 style="color:#d4af37;margin:0 0 8px 0;font-size:15px;">📊 Udział tego urządzenia w statystykach</h3>' +
          '<p id="admSettingsStatsDesc" style="font-size:12px;color:#C8BFB6;margin:0 0 10px 0;"></p>' +
          '<button type="button" id="btnSettingsToggleStats" onclick="toggleOwnerDeviceExclude()" style="width:100%;padding:11px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;"></button>' +
        '</div>'
      );
      box = document.getElementById('admSettingsStatsExcludeBox');
    }
    const isExcl = window.isOwnerDeviceExcluded();
    const desc = document.getElementById('admSettingsStatsDesc');
    const btn = document.getElementById('btnSettingsToggleStats');
    if (desc) desc.textContent = isExcl
      ? 'Domyślnie Twoje wejścia, kliknięcia i kontakt jako Admina NIE są zliczane do statystyk.'
      : 'To urządzenie jest obecnie AKTYWNE w statystykach (Twoje ruchy są zliczane jak ruch klienta).';
    if (btn) {
      btn.style.background = isExcl ? 'rgba(21,128,61,0.22)' : 'rgba(197,155,72,0.2)';
      btn.style.border = '1px solid ' + (isExcl ? '#22c55e' : '#C59B48');
      btn.style.color = isExcl ? '#4ade80' : '#facc15';
      btn.textContent = isExcl ? '📱 Wykluczony ze statystyk (Kliknij, aby aktywować udział)' : '📱 Aktywny w statystykach (Kliknij, aby wykluczyć)';
    }
  };
  const oBuildSet = window.buildFullSettingsTab;
  window.buildFullSettingsTab = async function() {
    if (typeof oBuildSet === 'function') await oBuildSet();
    syncStatsToggleInSettings();
  };
  const oToggleExcl = window.toggleOwnerDeviceExclude;
  window.toggleOwnerDeviceExclude = function() {
    if (typeof oToggleExcl === 'function') oToggleExcl();
    syncStatsToggleInSettings();
  };
  const enableTapCloseOnZoomed = () => {
    const vp = document.getElementById('jagaZoomViewport');
    if (!vp || vp.dataset.tapCloseReady === '1') return;
    vp.dataset.tapCloseReady = '1';
    let sx = 0, sy = 0, st = 0, moved = false;
    vp.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); moved = false; }
      else moved = true;
    }, { passive: true, capture: true });
    vp.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1 || Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) moved = true;
    }, { passive: true, capture: true });
    vp.addEventListener('touchend', (e) => {
      if (e.target.closest('button')) return;
      if (!moved && e.touches.length === 0 && (Date.now() - st) < 320) {
        e.stopImmediatePropagation();
        e.preventDefault();
        window.closeJagaFeed?.(false);
      }
    }, { passive: false, capture: true });
  };
  new MutationObserver(enableTapCloseOnZoomed).observe(document.body, { childList: true, subtree: true });
})();

// === MODUL V210: BLOKADA ZOOMU CALYCH STRON + PEWNE PUKNIECIE W ZDJECIE COFA DO LISTY ===
(function(){
  if (window._jagaNoPageZoomAndTapBackV210) return; window._jagaNoPageZoomAndTapZoomV210 = true;
  let vpMeta = document.querySelector('meta[name="viewport"]');
  if (!vpMeta) { vpMeta = document.createElement('meta'); vpMeta.name = 'viewport'; document.head.appendChild(vpMeta); }
  vpMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
  const st = document.createElement('style');
  st.textContent = 'html, body { touch-action: pan-x pan-y !important; -ms-touch-action: pan-x pan-y !important; } #page-album, #albumGrid { touch-action: pan-y !important; } #jagaZoomOverlay, #jagaZoomViewport { touch-action: none !important; }';
  document.head.appendChild(st);
  document.addEventListener('gesturestart', (e) => { if (!e.target.closest('#jagaZoomOverlay')) e.preventDefault(); }, { passive: false, capture: true });
  document.addEventListener('gesturechange', (e) => { if (!e.target.closest('#jagaZoomOverlay')) e.preventDefault(); }, { passive: false, capture: true });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && !e.target.closest('#jagaZoomOverlay')) e.preventDefault(); }, { passive: false, capture: true });
  let tapX = 0, tapY = 0, tapTime = 0, tapMoved = false, multiTouch = false;
  document.addEventListener('touchstart', (e) => {
    const ov = document.getElementById('jagaZoomOverlay');
    if (!ov || !e.target.closest('#jagaZoomOverlay')) return;
    if (e.touches.length > 1) { multiTouch = true; tapMoved = true; return; }
    multiTouch = false; tapMoved = false;
    tapX = e.touches[0].clientX; tapY = e.touches[0].clientY; tapTime = Date.now();
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', (e) => {
    const ov = document.getElementById('jagaZoomOverlay');
    if (!ov || !e.target.closest('#jagaZoomOverlay')) return;
    if (e.touches.length > 1 || multiTouch) { tapMoved = true; return; }
    if (Math.hypot(e.touches[0].clientX - tapX, e.touches[0].clientY - tapY) > 12) tapMoved = true;
  }, { passive: true, capture: true });
  document.addEventListener('touchend', (e) => {
    const ov = document.getElementById('jagaZoomOverlay');
    if (!ov || !e.target.closest('#jagaZoomOverlay')) return;
    if (e.touches.length > 0) return;
    if (e.target.closest('button, #jagaZoomFooter')) return;
    if (!tapMoved && !multiTouch && (Date.now() - tapTime) < 350) {
      e.stopImmediatePropagation();
      e.preventDefault();
      window.closeJagaFeed?.(false);
    }
  }, { passive: false, capture: true });
})();


// === MODUL V225: JEDEN UJEDNOLICONY SILNIK ALBUMU I WYSZUKIWARKI (KLIENT/ADMIN, TELEFON/LAPTOP) ===
(function(){
  if (window._jagaUnifiedAlbumEngineV225) return; window._jagaUnifiedAlbumEngineV225 = true;
  const isSecretFolder = (s) => /\b(test|admin(istrator[a-z]*)?|admina)\b/i.test(String(s || ''));
  const isAdmNow = () => document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));
  const getSearchInp = () => {
    const page = document.getElementById('page-album');
    if (!page) return null;
    const list = Array.from(page.querySelectorAll('input')).filter(i => !['hidden','file','checkbox','radio','submit','button'].includes((i.type || '').toLowerCase()));
    return list.find(i => i.offsetParent !== null && i.getBoundingClientRect().width > 0) || document.getElementById('photoSearchInput') || list[0] || null;
  };
  const syncLabel = () => {
    const inp = getSearchInp(); if (!inp) return;
    const cur = String(typeof currentAlbum !== 'undefined' ? currentAlbum : 'Ogólny').trim() || 'Ogólny';
    inp.placeholder = ((cur === 'Ogólny' || cur.includes('Ulubione')) ? 'wpisz nr. zdjęcia (' : 'wpisz nr. pozycji (') + cur + ')';
  };
  window._jagaBuildAlbumData = function() {
    const all = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos.slice() : [];
    const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]'), favTab = '\uD83D\uDC4D Ulubione';
    const baseSet = [...new Set(all.map(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim()).filter(a => a && a !== 'Ogólny' && (isAdmNow() || !isSecretFolder(a))))];
    const albums = ['Ogólny', favTab, ...baseSet];
    if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) currentAlbum = 'Ogólny';
    const q = String(window.activeSearchQuery || (typeof activeSearchQuery !== 'undefined' ? activeSearchQuery : '') || '').replace(/\D/g, '');
    let flt = [];
    if (currentAlbum === favTab) flt = all.filter(p => liked.includes(p.id)).sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
    else if (currentAlbum === 'Ogólny') flt = all.sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    else flt = all.filter(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim() === currentAlbum).sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    const cards = [], colMap = new Map();
    flt.forEach(p => {
      const raw = String(p.album_name || 'Ogólny').trim();
      if (raw.includes(' / ') && currentAlbum !== favTab && currentAlbum !== 'Ogólny') {
        if (!colMap.has(raw)) { const e = { isCollage: true, items: [], colRaw: raw }; colMap.set(raw, e); cards.push(e); }
        colMap.get(raw).items.push(p);
      } else cards.push({ isCollage: false, items: [p], colRaw: raw });
    });
    cards.forEach((c, idx) => { c.posNum = idx + 1; c.totalInView = cards.length; });
    if (q.length > 0) {
      const targetNum = Number(q), isGlobalTab = (currentAlbum === 'Ogólny' || currentAlbum === favTab);
      const matched = isGlobalTab ? cards.filter(c => Number(c.items[0]?.photo_number) === targetNum) : cards.filter(c => c.posNum === targetNum);
      return { albums, flt: matched.flatMap(c => c.items), cards: matched, liked, favTab, q, isSearchResult: true };
    }
    return { albums, flt, cards, liked, favTab, q: '', isSearchResult: false };
  };  window.renderAlbum = function() {
    const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
    if (!tabs || !grid || typeof allPhotos === 'undefined') return;
    const { albums, flt, cards, liked, favTab, q, isSearchResult } = window._jagaBuildAlbumData();
    tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="window.activeSearchQuery=\'\';if(typeof activeSearchQuery!==\'undefined\')activeSearchQuery=\'\';currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
    syncLabel(); window.lbList = flt.map(p => p.image_url);
    const isGlobalTab = (currentAlbum === 'Ogólny' || currentAlbum === favTab), flatBtn = 'background:transparent!important;border:none!important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
    grid.innerHTML = cards.length ? cards.map(card => {
      const list = card.items, p = list[0], baseName = String(p.album_name || 'Ogólny').split(' / ')[0].trim();
      const isL = liked.includes(p.id), tc = isL ? '#facc15' : '#8a827a', nc = isL ? '#facc15' : '#C8BFB6';
      const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
      if (card.isCollage && list.length >= 2) {
        const itemsJson = escHtml(JSON.stringify(list.map(x => ({ id: x.id, url: x.image_url, num: x.photo_number, likes: x.likes || 0, desc: x.description || '' }))));
        const sub = String(p.album_name || '').split(' / ')[1] || 'Kolaż', idsStr = list.map(x => x.photo_number).join(', '), lbl = 'Nr ' + card.posNum + ' z ' + card.totalInView + ' • ' + sub + ' (ID: ' + idsStr + ')';
        const allDescs = list.map(x => (x.description && x.description.trim()) ? ('[ID ' + x.photo_number + ']: ' + escHtml(x.description.trim())) : '').filter(Boolean).join('<br>');
        const med = list.length === 2 ? '<div style="display:grid;grid-template-columns:50% 50%;width:100%;height:220px;overflow:hidden;background:#141110;cursor:zoom-in;">' + list.map(x => '<img src="' + x.image_url + '" style="width:100%!important;height:220px!important;object-fit:cover!important;display:block!important;">').join('') + '</div>' : '<div style="display:grid;grid-template-columns:50% 50%;grid-template-rows:110px 110px;width:100%;height:220px;overflow:hidden;background:#141110;cursor:zoom-in;"><img src="' + list[0].image_url + '" style="grid-row:1/3;width:100%!important;height:220px!important;object-fit:cover!important;display:block!important;"><img src="' + list[1].image_url + '" style="width:100%!important;height:110px!important;object-fit:cover!important;display:block!important;"><img src="' + list[2].image_url + '" style="width:100%!important;height:110px!important;object-fit:cover!important;display:block!important;"></div>';
        return '<div class="album-item" style="display:flex;flex-direction:column;position:relative;"><div class="photo-badge-corner">🧩 Kolaż (' + list.length + ')</div><div onclick="openCollageLightbox(' + itemsJson + ',0,\'' + lbl.replace(/'/g, "\\'") + '\')">' + med + '</div><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.82rem;line-height:1.25;">' + lbl + '</span><span style="color:#8a827a;font-size:0.74rem;white-space:nowrap;">Powiększ</span></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.82rem;line-height:1.45;color:#ddd;">' + allDescs + '</div></div>';
      }
      const sIdx = window.lbList.indexOf(p.image_url), dHtml = (p.description && p.description.trim()) ? escHtml(p.description.trim()) : '', lbl = isGlobalTab ? ('ID ' + p.photo_number + ' • ' + baseName) : ('Nr ' + card.posNum + ' z ' + card.totalInView + ' (ID ' + p.photo_number + ') • ' + baseName);
      return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + sIdx + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.83rem;line-height:1.25;">' + lbl + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.45;color:#ddd;">' + dHtml + '</div></div>';
    }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (isSearchResult ? 'Brak takiego zdjęcia' : 'Brak zdjęć w wybranym albumie.') + '</p>';
    const domCards = grid.querySelectorAll('.album-item');
    if (q.length > 0 && domCards.length > 0) {
      grid.style.setProperty('display', 'flex', 'important'); grid.style.setProperty('flex-wrap', 'wrap', 'important'); grid.style.setProperty('justify-content', 'center', 'important');
      domCards.forEach(c => { c.style.setProperty('width', '100%', 'important'); c.style.setProperty('max-width', '430px', 'important'); c.style.setProperty('margin', '8px auto', 'important'); const d = c.lastElementChild; if (d && d !== c.firstElementChild) { d.style.setProperty('height', 'auto', 'important'); d.style.setProperty('min-height', '80px', 'important'); d.style.setProperty('max-height', '230px', 'important'); d.style.setProperty('white-space', 'pre-line', 'important'); } });
    } else { grid.style.removeProperty('display'); grid.style.removeProperty('flex-wrap'); grid.style.removeProperty('justify-content'); grid.style.setProperty('align-items', 'stretch', 'important'); }
  };
  window.executePhotoSearch = async function() {
    const inp = getSearchInp(), digits = String(inp?.value || '').replace(/\D/g, '').replace(/^0+/, '');
    try { inp?.blur(); } catch (e) {}
    if ((!allPhotos || !allPhotos.length) && typeof sb !== 'undefined') { try { const { data } = await sb.from('photos').select('*').order('photo_number', { ascending: true }); if (Array.isArray(data)) allPhotos = data; } catch (e) {} }
    window.activeSearchQuery = digits; if (typeof activeSearchQuery !== 'undefined') activeSearchQuery = digits;
    window.updateSearchClearBtn?.();
    const res = window._jagaBuildAlbumData();
    if (digits && (!res || !res.cards || !res.cards.length)) { if (inp) inp.value = ''; window.activeSearchQuery = ''; if (typeof activeSearchQuery !== 'undefined') activeSearchQuery = ''; window.updateSearchClearBtn?.(); window.renderAlbum(); return alert('Brak takiego zdjęcia'); }
    window.renderAlbum();
    if (digits) setTimeout(() => document.querySelector('#albumGrid .album-item')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  };
  setTimeout(() => { syncLabel(); if (typeof allPhotos !== 'undefined' && allPhotos.length) window.renderAlbum(); }, 180);
})();
// === MODUL V225: JEDEN UJEDNOLICONY SILNIK ALBUMU I WYSZUKIWARKI (KLIENT/ADMIN, TELEFON/LAPTOP) ===
(function(){
  if (window._jagaUnifiedAlbumEngineV225) return; window._jagaUnifiedAlbumEngineV225 = true;
  const isSecretFolder = (s) => /\b(test|admin(istrator[a-z]*)?|admina)\b/i.test(String(s || ''));
  const isAdmNow = () => document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab || Object.keys(localStorage).some(k => k.includes('auth-token'));
  const getSearchInp = () => {
    const page = document.getElementById('page-album'); if (!page) return null;
    const list = Array.from(page.querySelectorAll('input')).filter(i => !['hidden','file','checkbox','radio','submit','button'].includes((i.type || '').toLowerCase()));
    return list.find(i => i.offsetParent !== null && i.getBoundingClientRect().width > 0) || document.getElementById('photoSearchInput') || list[0] || null;
  };
  const syncLabel = () => {
    const inp = getSearchInp(); if (!inp) return;
    const cur = String(typeof currentAlbum !== 'undefined' ? currentAlbum : 'Ogólny').trim() || 'Ogólny';
    inp.placeholder = ((cur === 'Ogólny' || cur.includes('Ulubione')) ? 'wpisz nr. zdjęcia (' : 'wpisz nr. pozycji (') + cur + ')';
  };
  window._jagaBuildAlbumData = function() {
    const all = (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos)) ? allPhotos.slice() : [];
    const liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]'), favTab = '\uD83D\uDC4D Ulubione';
    const baseSet = [...new Set(all.map(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim()).filter(a => a && a !== 'Ogólny' && (isAdmNow() || !isSecretFolder(a))))];
    const albums = ['Ogólny', favTab, ...baseSet];
    if (!currentAlbum || currentAlbum === 'Wszystkie' || !albums.includes(currentAlbum)) currentAlbum = 'Ogólny';
    const q = String(window.activeSearchQuery || (typeof activeSearchQuery !== 'undefined' ? activeSearchQuery : '') || '').replace(/\D/g, '');
    let flt = [];
    if (currentAlbum === favTab) flt = all.filter(p => liked.includes(p.id)).sort((a, b) => (Number(b.likes || 0) - Number(a.likes || 0)) || (Number(a.photo_number || 0) - Number(b.photo_number || 0)));
    else if (currentAlbum === 'Ogólny') flt = all.sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    else flt = all.filter(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim() === currentAlbum).sort((a, b) => Number(a.photo_number || 0) - Number(b.photo_number || 0));
    const cards = [], colMap = new Map();
    flt.forEach(p => {
      const raw = String(p.album_name || 'Ogólny').trim();
      if (raw.includes(' / ') && currentAlbum !== favTab && currentAlbum !== 'Ogólny') {
        if (!colMap.has(raw)) { const e = { isCollage: true, items: [], colRaw: raw }; colMap.set(raw, e); cards.push(e); }
        colMap.get(raw).items.push(p);
      } else cards.push({ isCollage: false, items: [p], colRaw: raw });
    });
    cards.forEach((c, idx) => { c.posNum = idx + 1; c.totalInView = cards.length; });
    if (q.length > 0) {
      const targetNum = Number(q), isGlobalTab = (currentAlbum === 'Ogólny' || currentAlbum === favTab);
      const matched = isGlobalTab ? cards.filter(c => Number(c.items[0]?.photo_number) === targetNum) : cards.filter(c => c.posNum === targetNum);
      return { albums, flt: matched.flatMap(c => c.items), cards: matched, liked, favTab, q, isSearchResult: true };
    }
    return { albums, flt, cards, liked, favTab, q: '', isSearchResult: false };
  };  window.renderAlbum = function() {
    const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
    if (!tabs || !grid || typeof allPhotos === 'undefined') return;
    const { albums, flt, cards, liked, favTab, q, isSearchResult } = window._jagaBuildAlbumData();
    tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a === currentAlbum ? 'active' : '') + '" onclick="window.activeSearchQuery=\'\';if(typeof activeSearchQuery!==\'undefined\')activeSearchQuery=\'\';currentAlbum=\'' + a.replace(/'/g, "\\'") + '\';renderAlbum()">' + a + '</button>').join('');
    syncLabel(); window.lbList = flt.map(p => p.image_url);
    const isGlobalTab = (currentAlbum === 'Ogólny' || currentAlbum === favTab), flatBtn = 'background:transparent!important;border:none!important;padding:4px 6px;cursor:pointer;font-weight:700;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;';
    grid.innerHTML = cards.length ? cards.map(card => {
      const list = card.items, p = list[0], baseName = String(p.album_name || 'Ogólny').split(' / ')[0].trim();
      const isL = liked.includes(p.id), tc = isL ? '#facc15' : '#8a827a', nc = isL ? '#facc15' : '#C8BFB6';
      const svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + tc + '" style="display:block;"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
      if (card.isCollage && list.length >= 2) {
        const itemsJson = escHtml(JSON.stringify(list.map(x => ({ id: x.id, url: x.image_url, num: x.photo_number, likes: x.likes || 0, desc: x.description || '' }))));
        const sub = String(p.album_name || '').split(' / ')[1] || 'Kolaż', idsStr = list.map(x => x.photo_number).join(', '), lbl = 'Nr ' + card.posNum + ' z ' + card.totalInView + ' • ' + sub + ' (ID: ' + idsStr + ')';
        const allDescs = list.map(x => (x.description && x.description.trim()) ? ('[ID ' + x.photo_number + ']: ' + escHtml(x.description.trim())) : '').filter(Boolean).join('<br>');
        const med = list.length === 2 ? '<div style="display:grid;grid-template-columns:50% 50%;width:100%;height:220px;overflow:hidden;background:#141110;cursor:zoom-in;">' + list.map(x => '<img src="' + x.image_url + '" style="width:100%!important;height:220px!important;object-fit:cover!important;display:block!important;">').join('') + '</div>' : '<div style="display:grid;grid-template-columns:50% 50%;grid-template-rows:110px 110px;width:100%;height:220px;overflow:hidden;background:#141110;cursor:zoom-in;"><img src="' + list[0].image_url + '" style="grid-row:1/3;width:100%!important;height:220px!important;object-fit:cover!important;display:block!important;"><img src="' + list[1].image_url + '" style="width:100%!important;height:110px!important;object-fit:cover!important;display:block!important;"><img src="' + list[2].image_url + '" style="width:100%!important;height:110px!important;object-fit:cover!important;display:block!important;"></div>';
        return '<div class="album-item" style="display:flex;flex-direction:column;position:relative;"><div class="photo-badge-corner">🧩 Kolaż (' + list.length + ')</div><div onclick="openCollageLightbox(' + itemsJson + ',0,\'' + lbl.replace(/'/g, "\\'") + '\')">' + med + '</div><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.82rem;line-height:1.25;">' + lbl + '</span><span style="color:#8a827a;font-size:0.74rem;white-space:nowrap;">Powiększ</span></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.82rem;line-height:1.45;color:#ddd;">' + allDescs + '</div></div>';
      }
      const sIdx = window.lbList.indexOf(p.image_url), dHtml = (p.description && p.description.trim()) ? escHtml(p.description.trim()) : '', lbl = isGlobalTab ? ('ID ' + p.photo_number + ' • ' + baseName) : ('Nr ' + card.posNum + ' z ' + card.totalInView + ' (ID ' + p.photo_number + ') • ' + baseName);
      return '<div class="album-item" style="display:flex;flex-direction:column;"><img src="' + p.image_url + '" onclick="openLightbox(' + sIdx + ')"><div class="album-meta" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="color:#d4af37;font-weight:700;font-size:0.83rem;line-height:1.25;">' + lbl + '</span><button type="button" onfocus="this.blur()" style="' + flatBtn + 'color:' + nc + ';" onclick="likePhoto(' + p.id + ')">' + svg + '<span>' + p.likes + '</span></button></div><div style="height:46px;overflow-y:auto;padding:0 12px 8px;font-size:0.83rem;line-height:1.45;color:#ddd;">' + dHtml + '</div></div>';
    }).join('') : '<p style="text-align:center;padding:30px;grid-column:1/-1;font-size:1.1rem;color:#d4af37;">' + (isSearchResult ? 'Brak takiego zdjęcia' : 'Brak zdjęć w wybranym albumie.') + '</p>';
    const domCards = grid.querySelectorAll('.album-item');
    if (q.length > 0 && domCards.length > 0) {
      grid.style.setProperty('display', 'flex', 'important'); grid.style.setProperty('flex-wrap', 'wrap', 'important'); grid.style.setProperty('justify-content', 'center', 'important');
      domCards.forEach(c => { c.style.setProperty('width', '100%', 'important'); c.style.setProperty('max-width', '430px', 'important'); c.style.setProperty('margin', '8px auto', 'important'); const d = c.lastElementChild; if (d && d !== c.firstElementChild) { d.style.setProperty('height', 'auto', 'important'); d.style.setProperty('min-height', '80px', 'important'); d.style.setProperty('max-height', '230px', 'important'); d.style.setProperty('white-space', 'pre-line', 'important'); } });
    } else { grid.style.removeProperty('display'); grid.style.removeProperty('flex-wrap'); grid.style.removeProperty('justify-content'); grid.style.setProperty('align-items', 'stretch', 'important'); }
  };
  window.executePhotoSearch = async function() {
    const inp = getSearchInp(), digits = String(inp?.value || '').replace(/\D/g, '').replace(/^0+/, '');
    try { inp?.blur(); } catch (e) {}
    if ((!allPhotos || !allPhotos.length) && typeof sb !== 'undefined') { try { const { data } = await sb.from('photos').select('*').order('photo_number', { ascending: true }); if (Array.isArray(data)) allPhotos = data; } catch (e) {} }
    window.activeSearchQuery = digits; if (typeof activeSearchQuery !== 'undefined') activeSearchQuery = digits;
    window.updateSearchClearBtn?.();
    const res = window._jagaBuildAlbumData();
    if (digits && (!res || !res.cards || !res.cards.length)) { if (inp) inp.value = ''; window.activeSearchQuery = ''; if (typeof activeSearchQuery !== 'undefined') activeSearchQuery = ''; window.updateSearchClearBtn?.(); window.renderAlbum(); return alert('Brak takiego zdjęcia'); }
    window.renderAlbum();
    if (digits) setTimeout(() => document.querySelector('#albumGrid .album-item')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  };
  setTimeout(() => { syncLabel(); if (typeof allPhotos !== 'undefined' && allPhotos.length) window.renderAlbum(); }, 180);
})();





// === MODUL V232: TELEFON - CZYSTY UKLAD WYSZUKIWARKI I SZUFLADKI FOLDEROW ===
(function(){
  if (!document.documentElement.classList.contains('is-phone')) return;
  if (window._jagaPhoneAlbumLayoutV232) return; window._jagaPhoneAlbumLayoutV232 = true;
  let dragOffset = 0, edgePull = 0, touchY = null, touchMoved = false;
  const STEP = 46, EDGE_THRESHOLD = 68;
  const getFolderCount = (name) => {
    const raw = Array.isArray(window.allPhotos) ? window.allPhotos : (typeof allPhotos !== 'undefined' && Array.isArray(allPhotos) ? allPhotos : []);
    const isAdm = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab;
    const photos = raw.filter(p => isAdm || String(p.album_name || 'Ogólny').split(' / ')[0].trim().toUpperCase() !== 'TEST');
    const n = String(name || '').trim();
    if (n === 'Ogólny') return photos.length;
    if (n.includes('Ulubione')) {
      let liked = [];
      try { liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]').map(String); } catch (e) {}
      return photos.filter(p => liked.includes(String(p.id))).length;
    }
    return photos.filter(p => String(p.album_name || 'Ogólny').split(' / ')[0].trim() === n).length;
  };
  const decorateTabs = () => {
    const tabs = document.getElementById('albumTabs'); if (!tabs) return;
    tabs.querySelectorAll('.album-tab').forEach((btn, idx) => {
      if (!btn.dataset.origIdx) btn.dataset.origIdx = String(idx);
      const lblEl = btn.querySelector('.jaga-tab-lbl');
      const rawName = lblEl ? lblEl.textContent.trim() : btn.textContent.trim();
      const cnt = getFolderCount(rawName);
      if (!lblEl) {
        btn.innerHTML = '<span class="jaga-tab-lbl"></span><span class="jaga-tab-cnt">' + cnt + '</span>';
        btn.querySelector('.jaga-tab-lbl').textContent = rawName;
      } else {
        const cntEl = btn.querySelector('.jaga-tab-cnt');
        if (cntEl) cntEl.textContent = String(cnt);
      }
    });
  };
  const updateScrollbar = () => {
    const tabs = document.getElementById('albumTabs'), track = document.getElementById('jagaPhoneFoldersTrack'), thumb = document.getElementById('jagaPhoneFoldersThumb');
    if (!tabs || !track || !thumb) return;
    const items = Array.from(tabs.querySelectorAll('.album-tab'));
    if (items.length <= 5) { track.style.display = 'none'; return; }
    track.style.display = 'block';
    const topIdx = Number(items[0].dataset.origIdx || 0), trackH = track.clientHeight || 219;
    const thumbH = 15;
    const progress = items.length > 1 ? (topIdx / (items.length - 1)) : 0;
    thumb.style.height = thumbH + 'px';
    thumb.style.top = Math.round(Math.max(0, trackH - thumbH) * progress) + 'px';
  };
  const applyVisualOffset = (px, smooth) => {
    const tabs = document.getElementById('albumTabs'); if (!tabs) return;
    tabs.querySelectorAll('.album-tab').forEach(b => {
      b.style.transition = smooth ? 'transform 0.34s cubic-bezier(0.22,1,0.36,1)' : 'none';
      b.style.transform = px ? ('translate3d(0,' + px.toFixed(1) + 'px,0)') : 'translate3d(0,0,0)';
    });
    updateScrollbar();
  };
  const stepLoop = (dir) => {
    const tabs = document.getElementById('albumTabs'); if (!tabs) return;
    const items = Array.from(tabs.querySelectorAll('.album-tab')); if (items.length <= 5) return;
    if (dir > 0) tabs.appendChild(items[0]); else tabs.insertBefore(items[items.length - 1], items[0]);
    updateScrollbar();
  };
    const focusActiveTab = () => {
    const tabs = document.getElementById('albumTabs'); if (!tabs) return;
    const items = Array.from(tabs.querySelectorAll('.album-tab')); dragOffset = 0; edgePull = 0;
    if (items.length <= 5) { applyVisualOffset(0, false); return; }
    let guard = items.length + 2;
    while (guard-- > 0) {
      const cur = Array.from(tabs.querySelectorAll('.album-tab')), idx = cur.findIndex(b => b.classList.contains('active'));
      if (idx <= 0 || idx === 2) break;
      if (idx > 2) tabs.appendChild(cur[0]); else tabs.insertBefore(cur[cur.length - 1], cur[0]);
    }
    applyVisualOffset(0, false);
  };
  const syncDockEdge = () => {
    const wrap = document.getElementById('jagaPhoneStickySearchWrap'), dock = document.getElementById('jagaPhoneFoldersDock');
    if (wrap && dock) { dock.style.setProperty('left', (-Math.round(wrap.getBoundingClientRect().left)) + 'px', 'important'); updateScrollbar(); }
  };
  const updatePinnedBar = () => {
    const page = document.getElementById('page-album'), wrap = document.getElementById('jagaPhoneStickySearchWrap'), ph = document.getElementById('jagaPhoneSearchSpacer');
    if (!page || !wrap || !ph) return;
    if (!page.classList.contains('active')) { wrap.classList.remove('is-pinned'); ph.style.height = '0px'; return; }
    if (ph.getBoundingClientRect().top <= 5) { if (!wrap.classList.contains('is-pinned')) { ph.style.height = wrap.offsetHeight + 'px'; wrap.classList.add('is-pinned'); } }
    else if (wrap.classList.contains('is-pinned')) { wrap.classList.remove('is-pinned'); ph.style.height = '0px'; }
    syncDockEdge();
  };
  const syncSearchRow = () => {
    const inp = document.getElementById('photoSearchInput'), btnRow = document.querySelector('#jagaPhoneStickySearchWrap .jaga-search-btn-row');
    if (!inp || !btnRow) return;
    btnRow.classList.toggle('is-open', String(inp.value || '').trim().length > 0);
    const wrap = document.getElementById('jagaPhoneStickySearchWrap'), ph = document.getElementById('jagaPhoneSearchSpacer');
    setTimeout(() => { if (wrap && wrap.classList.contains('is-pinned') && ph) ph.style.height = wrap.offsetHeight + 'px'; syncDockEdge(); }, 560);
  };
  const setupPhoneAlbumUI = () => {
    const page = document.getElementById('page-album'), inp = document.getElementById('photoSearchInput'), tabs = document.getElementById('albumTabs');
    if (!page || !inp || !tabs) return;
    decorateTabs();
    const oldTr = document.getElementById('jagaPhoneFoldersTrack'); if (oldTr && oldTr.parentElement === tabs) oldTr.remove();
    const bar = inp.closest('.album-search-bar') || inp.parentElement; if (!bar) return;
    bar.classList.add('album-search-bar');
    let wrap = document.getElementById('jagaPhoneStickySearchWrap'), ph = document.getElementById('jagaPhoneSearchSpacer');
    if (!wrap) { ph = document.createElement('div'); ph.id = 'jagaPhoneSearchSpacer'; ph.style.height = '0px'; wrap = document.createElement('div'); wrap.id = 'jagaPhoneStickySearchWrap'; const tEl = page.querySelector('h1, h2, .section-title'); if (tEl?.parentNode) { tEl.parentNode.insertBefore(ph, tEl.nextSibling); tEl.parentNode.insertBefore(wrap, ph.nextSibling); } else { bar.parentNode.insertBefore(ph, bar); bar.parentNode.insertBefore(wrap, bar); } wrap.appendChild(bar); }
    let btnRow = bar.querySelector('.jaga-search-btn-row');
    if (!btnRow) { const orig = Array.from(bar.querySelectorAll('button')); if (orig.length >= 2) { btnRow = document.createElement('div'); btnRow.className = 'jaga-search-btn-row'; orig.forEach(b => { b.disabled = false; btnRow.appendChild(b); }); bar.appendChild(btnRow); } }
    const clrBtn = document.getElementById('clearSearchBtn');
    if (clrBtn) { clrBtn.disabled = false; if (!clrBtn.dataset.v232Hide) { clrBtn.dataset.v232Hide = '1'; clrBtn.addEventListener('click', () => setTimeout(syncSearchRow, 10)); } }
    if (!inp.dataset.v232Input) { inp.dataset.v232Input = '1'; inp.addEventListener('input', syncSearchRow); inp.addEventListener('change', syncSearchRow); }
    syncSearchRow();
    let dock = document.getElementById('jagaPhoneFoldersDock');
    if (!dock) {
      dock = document.createElement('div'); dock.id = 'jagaPhoneFoldersDock'; const handle = document.createElement('button'); handle.type = 'button'; handle.id = 'jagaPhoneFoldersHandle'; handle.textContent = 'FOLDERY'; wrap.appendChild(dock); dock.appendChild(tabs); dock.appendChild(handle); const tr = document.createElement('div'); tr.id = 'jagaPhoneFoldersTrack'; const th = document.createElement('div'); th.id = 'jagaPhoneFoldersThumb'; tr.appendChild(th); dock.appendChild(tr); const scrubTo = (cy) => { const it = Array.from(tabs.querySelectorAll('.album-tab')); if (it.length <= 5) return; const r = tr.getBoundingClientRect(); const pct = Math.max(0, Math.min(1, (cy - r.top - 7) / Math.max(1, r.height - 15))); const wantIdx = Math.round(pct * (it.length - 1)); let g = it.length + 2; while (g-- > 0) { const c = Array.from(tabs.querySelectorAll('.album-tab')); const curI = Number(c[0].dataset.origIdx || 0); if (curI === wantIdx) break; if (curI < wantIdx) tabs.appendChild(c[0]); else tabs.insertBefore(c[c.length - 1], c[0]); } updateScrollbar(); }; tr.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); scrubTo(e.touches[0].clientY); }, { passive: false }); tr.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); scrubTo(e.touches[0].clientY); }, { passive: false });
      handle.addEventListener('click', (e) => { e.stopPropagation(); syncDockEdge(); decorateTabs(); if (dock.classList.toggle('is-open')) { focusActiveTab(); requestAnimationFrame(updateScrollbar); } });
      tabs.addEventListener('touchstart', (e) => { if (tabs.querySelectorAll('.album-tab').length > 5) { touchY = e.touches[0].clientY; touchMoved = false; } }, { passive: true });
      tabs.addEventListener('touchmove', (e) => { const it = Array.from(tabs.querySelectorAll('.album-tab')); if (touchY === null || it.length <= 5) return; e.preventDefault(); const y = e.touches[0].clientY, dy = y - touchY; touchY = y; if (Math.abs(dy) > 3) touchMoved = true; const topI = Number(it[0].dataset.origIdx || 0), atT = (topI === 0 && dy > 0 && dragOffset >= 0), atB = (topI === it.length - 1 && dy < 0 && dragOffset <= 0); if (atT || atB) { edgePull += dy; if (Math.abs(edgePull) < EDGE_THRESHOLD) { applyVisualOffset(edgePull * 0.28, false); return; } stepLoop(edgePull < 0 ? 1 : -1); edgePull = 0; dragOffset = 0; applyVisualOffset(0, true); return; } edgePull = 0; dragOffset += dy; while (dragOffset <= -STEP) { stepLoop(1); dragOffset += STEP; } while (dragOffset >= STEP) { stepLoop(-1); dragOffset -= STEP; } applyVisualOffset(dragOffset, false); }, { passive: false });
      tabs.addEventListener('touchend', () => { touchY = null; edgePull = 0; dragOffset = 0; applyVisualOffset(0, true); setTimeout(() => { touchMoved = false; }, 70); }, { passive: true });
      tabs.addEventListener('wheel', (e) => { if (tabs.querySelectorAll('.album-tab').length > 5) { e.preventDefault(); stepLoop(e.deltaY > 0 ? 1 : -1); applyVisualOffset(0, true); } }, { passive: false });
      tabs.addEventListener('click', (e) => { if (touchMoved) { e.stopPropagation(); e.preventDefault(); return; } if (e.target.closest('.album-tab')) { if (String(inp.value || '').trim().length > 0) { inp.value = ''; window.activeSearchQuery = ''; window.updateSearchClearBtn?.(); syncSearchRow(); } setTimeout(() => dock.classList.remove('is-open'), 150); } }, true);
      document.addEventListener('pointerdown', (e) => { if (dock.classList.contains('is-open') && !dock.contains(e.target)) dock.classList.remove('is-open'); }, true);
      window.addEventListener('scroll', () => { updatePinnedBar(); if (dock.classList.contains('is-open')) dock.classList.remove('is-open'); }, { passive: true });
      window.addEventListener('resize', updatePinnedBar, { passive: true }); window.addEventListener('hashchange', updatePinnedBar);
    }
    syncDockEdge(); updatePinnedBar();
  };
  const oRender232 = window.renderAlbum;
  window.renderAlbum = function() { if (typeof oRender232 === 'function') oRender232.apply(this, arguments); setupPhoneAlbumUI(); };
  setupPhoneAlbumUI();
})();
// === MODUL V233: EDYCJA NAZWY KOLAZU - STABILNA KLAWIATURA I POWROT NA LISTE ===
(function(){
  if (window._jagaInstantFixV233) return; window._jagaInstantFixV233 = true;
  const origOpenInstant = window.openJagaInstantInput;
  if (typeof origOpenInstant === 'function') {
    window.openJagaInstantInput = function(title, initialVal, allowEmpty, onSave, returnSelector) {
      window._clearJagaMenuCtx = () => { menuCtx = null; }; window._updateJagaMenuCtxName = (newSub) => { if (menuCtx && menuCtx.type === 'col' && newSub) { const b = String(menuCtx.full || '').split(' / ')[0].trim(); menuCtx.full = b + ' / ' + String(newSub).replace(/\//g, '-').trim(); } }; window._reopenSettingsAfterAction = () => {};
      const res = origOpenInstant.apply(this, arguments);
      window._clearJagaMenuCtx = () => { menuCtx = null; }; window._updateJagaMenuCtxName = (newSub) => { if (menuCtx && menuCtx.type === 'col' && newSub) { const b = String(menuCtx.full || '').split(' / ')[0].trim(); menuCtx.full = b + ' / ' + String(newSub).replace(/\//g, '-').trim(); } }; window._reopenSettingsAfterAction = () => {};
      const inp = document.getElementById('jagaInstantInp');
      const box = document.getElementById('jagaInstantBox');
      if (inp) {
        inp.focus();
        const len = String(inp.value || '').length;
        if (len > 0) { try { inp.setSelectionRange(len, len); } catch (e) {} }
      }
      if (box) {
        box.addEventListener('touchmove', (e) => { if (e.target === inp) e.stopPropagation(); }, { passive: true });
      }
      return res;
    };
  }
  const finishNow = () => {
    const inp = document.getElementById('jagaInstantInp');
    if (inp) inp.blur();
    document.activeElement?.blur?.();
    setTimeout(() => {
      document.querySelectorAll('#jagaInstantBox, #jagaColSettingsSheet').forEach(el => el.remove());
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      if (window._admCollageFolderOpen) window.renderCustomAlbumsManager?.();
    }, 110);
  };
  document.addEventListener('submit', (e) => { if (e.target?.id === 'jagaInstantForm') finishNow(); }, true);
  document.addEventListener('click', (e) => { if (e.target?.closest?.('#jagaInstantSubmit, #jagaInstantCancel')) finishNow(); }, true);
})();
// === MODUL V234: TELEFON - SYNCHRONIZACJA PRZYCISKU WSTECZ ZE STOSEM JAGANAV ===
(function(){
  if (!document.documentElement.classList.contains('is-phone')) return;
  if (window._jagaPhoneBackStackV234) return; window._jagaPhoneBackStackV234 = true;
  let internalPop = false;
  const ensureGuardState = () => {
    try {
      if (!history.state?.jagaAdminGuard) {
        history.pushState(Object.assign({}, history.state || {}, { jagaAdminGuard: true }), '', location.href);
      }
    } catch (e) {}
  };
  if (window.JagaNav && typeof window.JagaNav.PUSH === 'function') {
    const origPush234 = window.JagaNav.PUSH.bind(window.JagaNav);
    window.JagaNav.PUSH = function(v) {
      origPush234(v);
      ensureGuardState();
    };
  }
  const origShowPage234 = window.showPage;
  if (typeof origShowPage234 === 'function') {
    window.showPage = function(id) {
      const res = origShowPage234.apply(this, arguments);
      if (String(id || '').replace(/^#?(page-)?/, '') === 'admin') ensureGuardState();
      return res;
    };
  }
  window.addEventListener('popstate', (e) => {
    if (internalPop) { internalPop = false; return; }
    if (window.JagaRouter?.isIgnoringPop?.()) return;
    const admPage = document.getElementById('page-admin');
    const isAdmActive = admPage && (admPage.classList.contains('active') || getComputedStyle(admPage).display !== 'none');
    if (!isAdmActive) return;
    const hasModal = !!document.querySelector('#jagaFbConfirmModal, #jagaInstantBox, #jagaMoveModal, #jagaDelGroupModal, #jagaColSettingsSheet');
    const stackLen = Number(window.JagaNav?.state?.stack?.length || 1);
    const inSubView = hasModal || stackLen > 1 || !!window._admCollageFolderOpen || (window._admPhotosMainMode && window._admPhotosMainMode !== 'closed');
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!inSubView) {
      window.JagaNav?.RESET_ADMIN?.();
      window.showPage?.('home');
      return;
    }
    try { history.pushState({ jagaAdminGuard: true }, '', '#admin'); } catch (err) {}
    if (document.getElementById('jagaInstantBox')) {
      window._closeInstantFromRouter?.();
      return;
    }
    if (document.getElementById('jagaFbConfirmModal')) {
      document.getElementById('jagaFbConfirmModal').remove();
      window._reopenSettingsAfterAction?.();
      return;
    }
    if (document.querySelector('#jagaMoveModal, #jagaDelGroupModal')) {
      window.closeJagaAdminModal?.(true);
      return;
    }
    if (document.getElementById('jagaColSettingsSheet')) {
      window.closeCollageSettingsMenu?.(true, true);
      return;
    }
    if (stackLen > 1 && typeof window.JagaNav?.BACK === 'function') {
      window.JagaNav.BACK();
    } else if (window._admCollageFolderOpen) {
      window._admCollageFolderOpen = false;
      window._admPhotosMainMode = 'closed';
      window.renderPhotosAndCollagesHub?.();
    }
  }, true);
})();