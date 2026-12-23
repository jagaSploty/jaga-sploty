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

window._setViewportZoomLock = function(lock) {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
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

(function() {
  const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const apply = () => { const img = document.getElementById('jagaZoomImg'), s = window._zState; if (img && s) img.style.transform = 'translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.scale + ')'; };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => { if (document.getElementById('jagaZoomBox')) e.preventDefault(); }, { passive: false }));
  document.addEventListener('touchstart', e => {
    if (!document.getElementById('jagaZoomBox') || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    const s = window._zState;
    if (e.touches.length >= 2) { e.preventDefault(); s.moved = true; s.startDist = getDist(e.touches); s.startScale = s.scale; }
    else if (e.touches.length === 1) { s.downTime = Date.now(); s.moved = false; s.startX = e.touches[0].clientX - s.x; s.startY = e.touches[0].clientY - s.y; }
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (!document.getElementById('jagaZoomBox') || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault(); const s = window._zState;
    if (e.touches.length >= 2) { s.moved = true; s.scale = Math.min(6, Math.max(1, s.startScale * (getDist(e.touches) / (s.startDist || 1)))); if (s.scale <= 1.03) { s.scale = 1; s.x = 0; s.y = 0; } apply(); }
    else if (e.touches.length === 1 && s.scale > 1) { const nx = e.touches[0].clientX - s.startX, ny = e.touches[0].clientY - s.startY; if (Math.hypot(nx - s.x, ny - s.y) > 5) s.moved = true; s.x = nx; s.y = ny; apply(); }
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!document.getElementById('jagaZoomBox') || !window._zState || e.target.closest('#jagaZoomLegend')) return;
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) { e.preventDefault(); closeJagaFeed(); }
    else if (e.touches.length === 1) { s.startX = e.touches[0].clientX - s.x; s.startY = e.touches[0].clientY - s.y; }
  }, { passive: false });
  document.addEventListener('wheel', e => { if (!e.target.closest('#jagaZoomStage') || !window._zState) return; e.preventDefault(); const s = window._zState; s.scale = Math.min(6, Math.max(1, s.scale + (e.deltaY < 0 ? 0.35 : -0.35))); if (s.scale === 1) { s.x = 0; s.y = 0; } apply(); }, { passive: false });
  document.addEventListener('mousedown', e => { if (!e.target.closest('#jagaZoomStage') || !window._zState) return; const s = window._zState; s.dragging = true; s.moved = false; s.startX = e.clientX - s.x; s.startY = e.clientY - s.y; });
  document.addEventListener('mousemove', e => { const s = window._zState; if (!s || !s.dragging || s.scale <= 1) return; const nx = e.clientX - s.startX, ny = e.clientY - s.startY; if (Math.hypot(nx - s.x, ny - s.y) > 4) s.moved = true; s.x = nx; s.y = ny; apply(); });
  document.addEventListener('mouseup', e => { const s = window._zState; if (!s || !s.dragging) return; s.dragging = false; if (!s.moved && e.target.closest('#jagaZoomStage')) closeJagaFeed(); });
})();

if (typeof allPhotos !== 'undefined' && allPhotos.length) renderAlbum();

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
  if (window._jagaCaptureZoom) return;
  window._jagaCaptureZoom = true;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const renderImg = () => {
    const img = document.getElementById('jagaZoomImg'), s = window._zState;
    if (img && s) img.style.transform = 'translate3d(' + s.x + 'px,' + s.y + 'px,0) scale(' + s.scale + ')';
  };

  window.addEventListener('touchstart', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length >= 2) {
      s.moved = true;
      s.startDist = dist(e.touches);
      s.startScale = s.scale;
    } else if (e.touches.length === 1) {
      s.downTime = Date.now();
      s.moved = false;
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { capture: true, passive: false });

  window.addEventListener('touchmove', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length >= 2) {
      s.moved = true;
      s.scale = Math.min(6, Math.max(1, s.startScale * (dist(e.touches) / (s.startDist || 1))));
      if (s.scale <= 1.03) { s.scale = 1; s.x = 0; s.y = 0; }
      renderImg();
    } else if (e.touches.length === 1 && s.scale > 1) {
      const nx = e.touches[0].clientX - s.startX, ny = e.touches[0].clientY - s.startY;
      if (Math.hypot(nx - s.x, ny - s.y) > 5) s.moved = true;
      s.x = nx; s.y = ny;
      renderImg();
    }
  }, { capture: true, passive: false });

  window.addEventListener('touchend', (e) => {
    const box = document.getElementById('jagaZoomBox');
    if (!box || !window._zState) return;
    if (e.target.closest('#jagaZoomLegend')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const s = window._zState;
    if (e.touches.length === 0 && !s.moved && (Date.now() - s.downTime) < 350) {
      window.closeJagaFeed();
    } else if (e.touches.length === 1) {
      s.startX = e.touches[0].clientX - s.x;
      s.startY = e.touches[0].clientY - s.y;
    }
  }, { capture: true, passive: false });

  window.addEventListener('wheel', (e) => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    e.preventDefault();
    const s = window._zState;
    s.scale = Math.min(6, Math.max(1, s.scale + (e.deltaY < 0 ? 0.35 : -0.35)));
    if (s.scale === 1) { s.x = 0; s.y = 0; }
    renderImg();
  }, { capture: true, passive: false });

  window.addEventListener('mousedown', (e) => {
    if (!e.target.closest('#jagaZoomStage') || !window._zState) return;
    const s = window._zState;
    s.dragging = true; s.moved = false;
    s.startX = e.clientX - s.x; s.startY = e.clientY - s.y;
  }, true);

  window.addEventListener('mousemove', (e) => {
    const s = window._zState;
    if (!s || !s.dragging || s.scale <= 1) return;
    const nx = e.clientX - s.startX, ny = e.clientY - s.startY;
    if (Math.hypot(nx - s.x, ny - s.y) > 4) s.moved = true;
    s.x = nx; s.y = ny;
    renderImg();
  }, true);

  window.addEventListener('mouseup', (e) => {
    const s = window._zState;
    if (!s || !s.dragging) return;
    s.dragging = false;
    if (!s.moved && e.target.closest('#jagaZoomStage')) window.closeJagaFeed();
  }, true);
})();
