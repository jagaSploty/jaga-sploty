const SB_URL = 'https://fycguvqnsqcolygidike.supabase.co';
const SB_KEY = 'sb_publishable_4iyk3EuBWiX42GZfk5dOTQ_AP7MNAKt';
const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;
let allPhotos = [], currentAlbum = 'Wszystkie', lbList = [], lbIdx = 0, clientIp = 'unknown';

async function initCloud() {
    try { const r = await fetch('https://ipify.org'); clientIp = (await r.json()).ip; } catch(e) {}
    const { data: sess } = await sb.auth.getSession();
    const isAdmin = !!sess.session;
    const { data: ban } = await sb.from('blacklist').select('*').eq('ip_or_id', clientIp).maybeSingle();
    if (ban && !isAdmin) { document.body.innerHTML = '<div style="padding:60px;text-align:center;color:#fff;background:#141110;min-height:100vh;"><h2>Dostęp zablokowany przez system anty-spamowy.</h2></div>'; return; }
    const { data: st } = await sb.from('site_settings').select('*').eq('id', 1).single();
    if (st) {
        const inp = document.getElementById('lockMsgInput'); if (inp) inp.value = st.lock_message;
        if (st.is_locked && !isAdmin) {
            document.getElementById('siteLockText').innerText = st.lock_message;
            document.getElementById('siteLockOverlay').classList.add('active');
        }
    }
    updateAdminUI(isAdmin);
    await loadPhotos();
}

async function loadPhotos() {
    const { data } = await sb.from('photos').select('*').order('album_name').order('photo_number', { ascending: true });
    allPhotos = data || [];
    renderAlbum();
    renderAdminPhotos();
}

function renderAlbum() {
    const tabs = document.getElementById('albumTabs'), grid = document.getElementById('albumGrid');
    if (!tabs || !grid) return;
    const albums = ['Wszystkie', ...new Set(allPhotos.map(p => p.album_name))];
    tabs.innerHTML = albums.map(a => '<button class="album-tab ' + (a===currentAlbum?'active':'') + '" onclick="currentAlbum=\'' + a + '\';renderAlbum()">' + a + '</button>').join('');
    const filtered = currentAlbum === 'Wszystkie' ? allPhotos : allPhotos.filter(p => p.album_name === currentAlbum);
    lbList = filtered.map(p => p.image_url);
    const likedIds = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
    grid.innerHTML = filtered.length ? filtered.map((p, i) => '<div class="album-item"><img src="' + p.image_url + '" loading="lazy" onclick="openLightbox(' + i + ')"><div class="album-meta"><span>' + p.album_name + ' #' + p.photo_number + '</span><button class="btn-like ' + (likedIds.includes(p.id)?'liked':'') + '" onclick="likePhoto(' + p.id + ')">♥ ' + p.likes + '</button></div></div>').join('') : '<p style="text-align:center;padding:30px;">Brak zdjęć w wybranym albumie.</p>';
}

async function likePhoto(id) {
    let liked = JSON.parse(localStorage.getItem('jaga_likes') || '[]');
    if (liked.includes(id)) return alert('Już polubiłeś to zdjęcie!');
    let clicks = JSON.parse(sessionStorage.getItem('jaga_clicks') || '[]').filter(t => Date.now() - t < 15000);
    clicks.push(Date.now()); sessionStorage.setItem('jaga_clicks', JSON.stringify(clicks));
    if (clicks.length > 10) {
        await sb.from('blacklist').insert({ ip_or_id: clientIp, reason: 'Automatyczna blokada: spam kliknięć' });
        location.reload(); return;
    }
    liked.push(id); localStorage.setItem('jaga_likes', JSON.stringify(liked));
    await sb.rpc('like_photo', { p_id: id });
    await loadPhotos();
}

function openLightbox(i) { if (!lbList.length) return; lbIdx = (i + lbList.length) % lbList.length; document.getElementById('lbImg').src = lbList[lbIdx]; document.getElementById('lightbox').classList.add('open'); }
function closeLightbox() { document.getElementById('lightbox').classList.remove('open'); }
function stepLightbox(d) { openLightbox(lbIdx + d); }

async function adminLogin() { if(!sb) return alert('Biblioteka chmury jeszcze się ładuje - odśwież stronę (F5).');
    const email = document.getElementById('admEmail').value.trim(), password = document.getElementById('admPass').value;
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return alert('Błąd logowania: ' + error.message);
    document.getElementById('siteLockOverlay').classList.remove('active');
    updateAdminUI(true); loadBlacklist();
}
async function adminLogout() { await sb.auth.signOut(); updateAdminUI(false); }
function updateAdminUI(isAdmin) {
    document.getElementById('adminLoginBox').style.display = isAdmin ? 'none' : 'block';
    document.getElementById('adminPanelBox').style.display = isAdmin ? 'block' : 'none';
    if (isAdmin) loadBlacklist();
}
function switchAdmTab(name) {
    ['photos','blacklist','lock'].forEach(t => document.getElementById('admTab-'+t).style.display = (t===name?'block':'none'));
    if (name === 'blacklist') loadBlacklist();
}

async function uploadAdminPhotos() {
    const files = document.getElementById('newPhotoFiles').files;
    if (!files.length) return alert('Wybierz najpierw zdjęcia!');
    const album = document.getElementById('newAlbumName').value.trim() || 'Ogólny';
    const existing = allPhotos.filter(p => p.album_name.toLowerCase() === album.toLowerCase());
    let nextNum = 1;
    if (existing.length > 0) {
        nextNum = Math.max(...existing.map(p => p.photo_number)) + 1;
        if (!confirm('Album "' + album + '" już istnieje (ma ' + existing.length + ' zdjęć). Czy dodać nowe zdjęcia z dalszą numeracją od nr ' + nextNum + '?')) return;
    }
    const btn = document.getElementById('btnUpload'); btn.disabled = true; btn.innerText = 'Wysyłanie...';
    for (let f of files) {
        const ext = f.name.split('.').pop() || 'jpg';
        const path = Date.now() + '_' + nextNum + '.' + ext;
        const { error: upErr } = await sb.storage.from('album-photos').upload(path, f);
        if (!upErr) {
            const { data: pub } = sb.storage.from('album-photos').getPublicUrl(path);
            await sb.from('photos').insert({ album_name: album, photo_number: nextNum, image_url: pub.publicUrl, storage_path: path });
            nextNum++;
        }
    }
    document.getElementById('newPhotoFiles').value = '';
    btn.disabled = false; btn.innerText = 'Wyślij zdjęcia do albumu';
    await loadPhotos();
    alert('Zdjęcia zostały dodane!');
}

function renderAdminPhotos() {
    const box = document.getElementById('adminPhotoGrid'); if (!box) return;
    box.innerHTML = allPhotos.map(p => '<div class="admin-photo-card"><img src="' + p.image_url + '"><div style="font-size:0.85rem;margin-bottom:8px;"><strong>' + p.album_name + '</strong> #' + p.photo_number + ' (♥ ' + p.likes + ')</div><div style="display:flex;gap:6px;"><button onclick="movePhoto(' + p.id + ',\'' + p.album_name + '\')" style="flex:1;padding:6px;cursor:pointer;">Przenieś</button><button onclick="deletePhoto(' + p.id + ',\'' + p.storage_path + '\')" style="flex:1;padding:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">Usuń</button></div></div>').join('');
}

async function movePhoto(id, oldAlbum) {
    const target = prompt('Podaj nazwę docelowego albumu:', oldAlbum);
    if (!target || target.trim() === oldAlbum) return;
    const clean = target.trim();
    const existing = allPhotos.filter(p => p.album_name.toLowerCase() === clean.toLowerCase());
    const nextNum = existing.length ? Math.max(...existing.map(p => p.photo_number)) + 1 : 1;
    await sb.from('photos').update({ album_name: clean, photo_number: nextNum }).eq('id', id);
    await loadPhotos();
}

async function deletePhoto(id, path) {
    if (!confirm('Czy na pewno usunąć to zdjęcie?')) return;
    await sb.storage.from('album-photos').remove([path]);
    await sb.from('photos').delete().eq('id', id);
    await loadPhotos();
}

async function loadBlacklist() {
    const { data } = await sb.from('blacklist').select('*').order('created_at', { ascending: false });
    const box = document.getElementById('blacklistContainer'); if (!box) return;
    box.innerHTML = (data && data.length) ? data.map(b => '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid var(--border-gold);"><span><strong>' + b.ip_or_id + '</strong> — ' + (b.reason || 'Brak opisu') + '</span><button onclick="removeBan(' + b.id + ')" style="padding:5px 12px;background:var(--gold);border:none;border-radius:6px;cursor:pointer;">Usuń z listy</button></div>').join('') : '<p>Czarna lista jest pusta.</p>';
}

async function addBan() {
    const ip = document.getElementById('banInput').value.trim(), reason = document.getElementById('banReason').value.trim();
    if (!ip) return;
    await sb.from('blacklist').insert({ ip_or_id: ip, reason });
    document.getElementById('banInput').value = ''; document.getElementById('banReason').value = '';
    loadBlacklist();
}
async function removeBan(id) { await sb.from('blacklist').delete().eq('id', id); loadBlacklist(); }

async function setSiteLock(locked) {
    const msg = document.getElementById('lockMsgInput').value.trim();
    await sb.from('site_settings').update({ is_locked: locked, lock_message: msg }).eq('id', 1);
    alert(locked ? 'Strona została ZABLOKOWANA dla odwiedzających!' : 'Strona została ODBLOKOWANA.');
}

window.addEventListener('DOMContentLoaded', initCloud);

