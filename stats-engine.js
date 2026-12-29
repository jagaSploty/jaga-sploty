(function(){
  if (window._jagaUnifiedStatsV200) return;
  window._jagaUnifiedStatsV200 = true;
  const detectSource = () => {
    const p = new URLSearchParams(location.search);
    const utm = (p.get('src') || p.get('utm_source') || '').trim();
    if (utm) return utm.toUpperCase();
    const ua = navigator.userAgent || '', ref = (document.referrer || '').toLowerCase();
    if (/FBAN|FBAV/i.test(ua) || ref.includes('facebook.com')) return 'FB';
    if (/FB_IAB|Orca/i.test(ua) || ref.includes('messenger.com')) return 'Messenger';
    if (/Instagram/i.test(ua) || ref.includes('instagram.com')) return 'Instagram';
    if (/WhatsApp/i.test(ua) || ref.includes('wa.me')) return 'WhatsApp';
    if (ref.includes('google.')) return 'Google';
    return '';
  };
  window._jagaEntrySource = detectSource();
  const isAdmOrExcl = () => !location.search.includes('testvpn=1') && !!(window.isOwnerDeviceExcluded?.() || Object.keys(localStorage).some(k => k.includes('auth-token')));
  const getDev = () => {
    const ua = navigator.userAgent || '';
    const type = /iPad|Tablet/i.test(ua) ? 'Tablet' : (/Android|iPhone|Mobile/i.test(ua) ? 'Telefon' : 'Komputer');
    const os = /Windows/i.test(ua) ? 'Windows' : (/Android/i.test(ua) ? 'Android' : (/iPhone|iPad/i.test(ua) ? 'iOS' : 'Inny'));
    const br = /Edg\//i.test(ua) ? 'Edge' : (/Chrome\//i.test(ua) ? 'Chrome' : (/Firefox\//i.test(ua) ? 'Firefox' : (/Safari\//i.test(ua) ? 'Safari' : 'Inna')));
    return { type, os, browser: br, screen: screen.width + 'x' + screen.height, lang: navigator.language || '', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '', source: window._jagaEntrySource || 'Bezpośrednie' };
  };
  let curGeo = null, vpnBlocked = false, checking = false, lastVpnIp = '';
  const showVpnWall = () => {
    try { document.activeElement?.blur(); } catch (e) {}
    if (document.getElementById('jagaGlobalVpnOverlay')) return;
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    const ov = document.createElement('div'); ov.id = 'jagaGlobalVpnOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#141110;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    ov.innerHTML = '<div style="max-width:480px;width:100%;background:#1e1916;border:2px solid #ef4444;border-radius:16px;padding:26px 20px;text-align:center;color:#F9F6F0;box-shadow:0 16px 45px rgba(0,0,0,0.9);"><div style="font-size:44px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;font-size:19px;">Dostęp zablokowany (Wykryto VPN / Proxy)</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Wyłącz połączenie VPN lub Proxy, aby korzystać ze strony <strong>Jaga-Studio Splotów</strong>.</p><button type="button" id="btnVpnCheck200" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>';
    document.body.appendChild(ov);
    document.getElementById('btnVpnCheck200').onclick = () => verifyLive(true);
  };
  window.sendUnifiedEvent = async function(opts) {
    if (typeof sb === 'undefined' || isAdmOrExcl()) return;
    const g = curGeo || {}, cid = window.getJagaClientId?.() || '', name = (opts.name || localStorage.getItem('jaga_saved_author_name') || '').trim(), src = window._jagaEntrySource || '';
    const act = opts.action ? (src && opts.isNewSession ? '[' + src + '] ' + opts.action : opts.action) : '';
    try { await sb.rpc('jaga_record_unified_visit', { p_cid: cid, p_ip: g.ip || '', p_name: name, p_city: g.city || '', p_region: g.region || '', p_country: g.country || '', p_postal: g.postal || '', p_isp: g.isp || '', p_asn: g.asn || '', p_is_vpn: !!g.is_vpn, p_source: src, p_device: getDev(), p_action: act, p_page: opts.page || '', p_is_new_session: !!opts.isNewSession, p_is_contact: !!opts.isContact, p_add_seconds: opts.sec || 0, p_sec_event: opts.secEvent || '' }); } catch (e) {}
  };
  const verifyLive = async (manual) => {
    if (checking || isAdmOrExcl()) return; checking = true;
    const ctrl = new AbortController(); const tid = setTimeout(() => ctrl.abort(), 2800);
    try {
      let d = null;
try { const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' }); if (r.ok) d = await r.json(); } catch (e) {}
if (!d || d.success === false || !d.ip) {
  try {
    const rCf = await fetch('https://cloudflare.com', { cache: 'no-store' });
    if (rCf.ok) {
      const txt = await rCf.text();
      const ipM = (txt.match(/ip=([^\r\n]+)/) || [])[1] || '';
      const locM = (txt.match(/loc=([^\r\n]+)/) || [])[1] || '';
      if (ipM) d = { success: true, ip: ipM.trim(), country: locM === 'PL' ? 'Poland' : locM, city: '', region: '', postal: '', connection: {}, security: {} };
    }
  } catch (e) {}
}
clearTimeout(tid);
      if (d && d.success !== false && d.ip) {
        const sec = d.security || {}, conn = d.connection || {}, isp = String(conn.isp || conn.org || '');
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
        const isVpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn|fastly/i.test(isp));
        curGeo = { ip: d.ip, city: d.city || '', region: d.region || '', country: d.country || '', postal: d.postal || '', isp, asn: conn.asn ? ('AS' + conn.asn) : '', is_vpn: isVpn };
        if (isVpn) {
          vpnBlocked = true; sessionStorage.setItem('jaga_vpn_active', '1'); showVpnWall();
          if (d.ip !== lastVpnIp) { lastVpnIp = d.ip; await window.sendUnifiedEvent({ action: '🛡️ Próba wejścia z VPN (' + d.ip + ')', page: 'Blokada VPN', isNewSession: true, secEvent: '🛡️ VPN: ' + d.ip + ' (' + (d.country || '?') + ', ' + (d.city || '?') + ')' }); }
          return;
        }
      }
      vpnBlocked = false; lastVpnIp = ''; sessionStorage.removeItem('jaga_vpn_active');
      document.getElementById('jagaGlobalVpnOverlay')?.remove(); document.documentElement.style.overflow = ''; document.body.style.overflow = '';
      if (manual) alert('Połączenie zweryfikowane poprawnie!');
    } catch (e) { clearTimeout(tid); } finally { checking = false; }
  };
  if (sessionStorage.getItem('jaga_vpn_active') === '1') showVpnWall();
  verifyLive(false).then(() => { if (!vpnBlocked && !sessionStorage.getItem('jaga_ses_logged')) { sessionStorage.setItem('jaga_ses_logged', '1'); window.sendUnifiedEvent({ action: 'Wejście na stronę', page: 'Wizytówka', isNewSession: true }); } });
  navigator.connection?.addEventListener?.('change', () => verifyLive(false)); window.addEventListener('online', () => verifyLive(false)); window.addEventListener('focus', () => verifyLive(false)); document.addEventListener('visibilitychange', () => { if (!document.hidden) verifyLive(false); });
  ['pointerdown', 'submit'].forEach(ev => document.addEventListener(ev, e => { if (vpnBlocked && !e.target?.closest?.('#jagaGlobalVpnOverlay')) { e.preventDefault(); e.stopImmediatePropagation(); verifyLive(false); } }, true));
})();
(function(){
  const visitedTabs = new Set(['Wizytówka']);
  const pNames = { home: 'Wizytówka', oferta: 'Oferta', album: 'Album', opinie: 'Opinie', kontakt: 'Kontakt', zamowienia: 'Zamówienia' };
  const logPage = (raw) => {
    const k = String(raw || location.hash || 'home').replace(/^#?(page-)?/, '').toLowerCase() || 'home';
    if (k === 'admin') return;
    const lbl = pNames[k] || k;
    if (k === 'kontakt' || k === 'zamowienia') {
      window.recordAdminContact?.(false);
      window.sendUnifiedEvent?.({ action: '📞 Kontakt z Adminem (' + lbl + ')', page: lbl, isContact: true });
    } else if (!visitedTabs.has(lbl)) {
      visitedTabs.add(lbl);
      window.sendUnifiedEvent?.({ page: lbl });
    }
  };
  const oShow = window.showPage; if (oShow) window.showPage = function(id) { oShow(id); logPage(id); };
  window.addEventListener('hashchange', () => logPage());

  const oLikeSite = window.toggleWholeSiteLike;
  if (oLikeSite) window.toggleWholeSiteLike = async function() { const had = localStorage.getItem('jaga_site_liked') === '1'; await oLikeSite.apply(this, arguments); if (!had && localStorage.getItem('jaga_site_liked') === '1') window.sendUnifiedEvent?.({ action: '❤️ Polubił(a) aplikację' }); };
  const oLikePh = window.likePhoto;
  if (oLikePh) window.likePhoto = async function(id) { const had = JSON.parse(localStorage.getItem('jaga_likes') || '[]').includes(id); const ph = (window.allPhotos || []).find(x => x.id === id); await oLikePh.apply(this, arguments); if (!had && ph) window.sendUnifiedEvent?.({ action: '👍 Zdjęcie Nr ' + ph.photo_number + ' (' + ph.album_name + ')' }); };
  const oLikeRv = window.likeReview;
  if (oLikeRv) window.likeReview = async function(raw) { const id = Number(raw), had = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]').map(Number).includes(id); const r = (window._allReviews || []).find(x => Number(x.id) === id); await oLikeRv.apply(this, arguments); if (!had && r) window.sendUnifiedEvent?.({ action: '👍 Polubił(a) opinię od: ' + r.author_name }); };
  const oSub = window.submitReview;
  if (oSub) window.submitReview = async function() { const isEd = !!window._editingRevId; const nm = (document.getElementById('revAuthor')?.value || '').trim(); await oSub.apply(this, arguments); if (nm) window.sendUnifiedEvent?.({ action: (isEd ? '✏️ Edytował(a) opinię jako: ' : '💬 Dodał(a) opinię jako: ') + nm, name: nm }); };

  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('a, button, input[type="submit"]'); if (!el || el.closest('#page-admin')) return;
    const h = (el.getAttribute('href') || '').toLowerCase(), t = (el.textContent || el.value || '').trim();
    if (h.startsWith('tel:') || /zadzwoń/i.test(t)) window.sendUnifiedEvent?.({ action: '📞 Kontakt (Telefon)', isContact: true });
    else if (h.startsWith('sms:') || /wyślij sms/i.test(t)) window.sendUnifiedEvent?.({ action: '📞 Kontakt (SMS)', isContact: true });
    else if (h.startsWith('mailto:') || /wyślij e-?mail/i.test(t)) window.sendUnifiedEvent?.({ action: '📞 Kontakt (E-mail)', isContact: true });
    else if (h.includes('wa.me') || h.includes('whatsapp') || /whatsapp/i.test(t)) window.sendUnifiedEvent?.({ action: '📞 Kontakt (WhatsApp)', isContact: true });
  }, true);

  setInterval(() => { if (document.visibilityState === 'visible') window.sendUnifiedEvent?.({ sec: 20 }); }, 20000);
  setInterval(() => {
    const b = document.getElementById('jagaDesktopAnalyticsBtn');
    if (b && b.textContent.includes('Pełna analityka')) b.innerHTML = b.innerHTML.replace(/Pełna analityka[^<]*/g, '📊 Analiza');
    const h = document.querySelector('#admDesktopAnalyticsMount h4');
    if (h && h.textContent.includes('Pełna analityka')) h.textContent = '📊 Analiza ruchu, urządzeń i bezpieczeństwa';
  }, 500);
})();
(function(){
  const fmtPlDate = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' - ' + p(d.getHours()) + '.' + p(d.getMinutes()) + '.' + p(d.getSeconds());
  };
  const oVis = window.renderVisitorsHistoryTab;
  if (oVis) window.renderVisitorsHistoryTab = async function() {
    await oVis.apply(this, arguments);
    const logs = window._lastDesktopLogsCache || [];
    const byIp = new Map(logs.map(x => [String(x.ip_address || x.client_id || ''), x]));
    document.querySelectorAll('#admVisitorsMount .jaga-body-table tbody tr').forEach(tr => {
      const nameTd = tr.children[1], dtTd = tr.children[2], cTd = tr.children[3], ipTd = tr.children[8];
      if (!nameTd || !ipTd) return;
      const ip = (ipTd.querySelector('div')?.textContent || '').trim();
      const rec = byIp.get(ip) || {};
      const country = (cTd?.textContent || '').trim();
      if ((!country || country === '-') && !rec.is_vpn) {
        nameTd.querySelectorAll('span').forEach(sp => { if (/VPN/i.test(sp.textContent)) sp.parentElement?.remove(); });
        ipTd.querySelectorAll('span').forEach(sp => { if (/VPN/i.test(sp.textContent)) sp.remove(); });
      }
      const src = rec.source_tag || rec.device_info?.source || '';
      if (src && src !== 'Bezpośrednie' && !nameTd.innerHTML.includes('📘 ' + src)) {
        nameTd.insertAdjacentHTML('beforeend', '<div style="margin-top:4px;"><span style="display:inline-block;background:#1e3a8a;color:#bfdbfe;border:1px solid #3b82f6;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;">📘 ' + src + '</span></div>');
      }
      if (dtTd && rec.last_seen && !dtTd.querySelector('details')) dtTd.textContent = fmtPlDate(rec.last_seen);
    });
  };
  const oAna = window.renderDesktopFullAnalytics;
  if (oAna) window.renderDesktopFullAnalytics = async function() {
    await oAna.apply(this, arguments);
    const tbody = document.querySelector('#admDesktopAnalyticsMount table tbody');
    if (!tbody) return;
    const rows = Array.from(tbody.querySelectorAll('tr'));
    rows.reverse().forEach((tr, i) => {
      if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' <span style="font-size:10px;">▶</span>';
      tbody.appendChild(tr);
    });
  };
})();

(function(){
  const oAna4 = window.renderDesktopFullAnalytics;
  if (!oAna4) return;
  window.renderDesktopFullAnalytics = async function() {
    await oAna4.apply(this, arguments);
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbody = mount?.querySelector('table tbody');
    if (!mount || !tbody) return;
    mount.querySelectorAll('th.th-vpn-forensics').forEach(th => { th.innerHTML = '🚨 Alarm'; th.style.color = '#fca5a5'; });
    const logs = window._lastDesktopLogsCache || [], bSet = window._bannedSet || new Set();
    const byIp = new Map(logs.map(x => [String(x.ip_address || x.client_id || ''), x]));
    Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
      const ipCell = tr.children[1], repCell = tr.children[5]; if (!ipCell || !repCell || tr.dataset.jagaRowDone === '1') return; tr.dataset.jagaRowDone = '1';
      const ipRaw = (ipCell.textContent || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      const rec = byIp.get(ipRaw) || {};
      if ((!ipRaw || ipRaw === '-') && (!rec.pages_visited || !rec.pages_visited.length) && (!rec.actions || !rec.actions.length)) { tr.remove(); return; }
      const rawName = (rec.client_name || (ipCell.textContent.match(/Powiązany klient:\s*([^\n•]+)/) || [])[1] || '').trim();
      const dispName = rawName ? (rawName.charAt(0).toUpperCase() + rawName.slice(1)) : '';
      const src = rec.source_tag || rec.device_info?.source || '';
      if ((dispName || (src && src !== 'Bezpośrednie')) && !ipCell.querySelector('.jaga-inline-client')) {
        const badgeName = dispName ? '<span style="color:#4ade80;font-weight:800;font-size:12px;">👤 ' + dispName + '</span>' : '';
        const badgeSrc = (src && src !== 'Bezpośrednie') ? '<span style="background:#1e3a8a;color:#bfdbfe;border:1px solid #3b82f6;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;margin-left:6px;">📘 ' + src + '</span>' : '';
        ipCell.insertAdjacentHTML('beforeend', '<div class="jaga-inline-client" style="margin-top:5px;">' + badgeName + badgeSrc + '</div>');
      }
      const evts = Array.isArray(rec.security_events) ? rec.security_events.map(e => String(e.evt || e.txt || e)) : [];
      const isVpn = !!(rec.is_vpn || ipCell.innerHTML.includes('VPN/Proxy'));
      const isBanned = [rec.ip_address, rec.client_id, rawName ? ('AUTOR:' + rawName) : ''].some(k => k && bSet.has(String(k).trim()));
      const isDanger = isVpn || isBanned || evts.length > 0;
      if (isDanger) {
        tr.style.cssText = 'background:rgba(153,27,27,0.28)!important;outline:2px solid #ef4444!important;box-shadow:inset 0 0 14px rgba(239,68,68,0.45)!important;';
        if (repCell) {
          const list = [...(isBanned ? ['🚫 Klient znajduje się na Czarnej Liście (BAN)'] : []), ...(isVpn ? ['🛡️ Wykryto połączenie VPN / Proxy / maskowanie lokalizacji'] : []), ...evts];
          repCell.innerHTML = '<details open><summary style="cursor:pointer;color:#fca5a5;font-weight:800;">🚨 ZAGROŻENIE (' + Math.max(1, list.length) + ')</summary><div style="margin-top:5px;max-height:130px;overflow-y:auto;font-size:11px;color:#fecaca;line-height:1.4;">' + list.map(x => '<div style="padding:2px 0;border-bottom:1px dashed rgba(239,68,68,0.3);">• ' + x + '</div>').join('') + '</div></details>';
        }
      } else if (repCell) {
        repCell.innerHTML = '<span style="color:#4ade80;font-size:11px;">✅ Brak zagrożeń</span>';
      }
    });
    const seenByName = new Map();
Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
  const nm = (tr.children[1]?.querySelector('span[style*="#4ade80"]')?.textContent || '').trim().toLowerCase();
  if (!nm) return;
  if (!seenByName.has(nm)) { seenByName.set(nm, tr); return; }
  const m = seenByName.get(nm), ipExtra = (tr.children[1]?.textContent || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
  if (ipExtra && ipExtra !== '-') m.children[1].insertAdjacentHTML('beforeend', '<div style="font-family:monospace;font-size:11px;color:#facc15;">↳ ' + ipExtra + '</div>');
  tr.remove();
});
Array.from(tbody.querySelectorAll('tr')).forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' <span style="font-size:10px;">▶</span>'; }); const tbl = mount.querySelector('table'), topIn = mount.querySelector('.jaga-top-scroll-inner'); if (tbl && topIn) topIn.style.width = tbl.scrollWidth + 'px'; if (_obs) _obs.observe(document.body, { childList: true, subtree: true }); };
})();


(function(){
  const st = document.createElement('style');
  st.textContent = '#admDesktopAnalyticsMount tr.jaga-danger-row { background: rgba(153,27,27,0.34) !important; box-shadow: inset 0 0 0 2px #ef4444 !important; } #admDesktopAnalyticsMount th:last-child, #admDesktopAnalyticsMount td:last-child { min-width: 260px !important; max-width: 310px !important; white-space: normal !important; word-break: break-word !important; padding-right: 16px !important; }';
  document.head.appendChild(st);
  window.savePromoBadgeText = async function(clear) {
    const inp = document.getElementById('admPromoBadgeInp');
    const val = clear ? '' : (inp?.value || '').trim();
    const { error } = await sb.from('site_settings').update({ promo_badge: val }).eq('id', 1);
    if (error) return alert('Błąd zapisu ramki: ' + error.message);
    if (inp) inp.value = val;
    window.applyPromoBadge?.(val);
    alert(val ? 'Zapisano nową treść złotej ramki!' : 'Przywrócono domyślny napis adresowy!');
  };
  const ensurePromoBox = async () => {
    const lockTab = document.getElementById('admTab-lock');
    if (!lockTab || document.getElementById('admPromoBadgeInp')) return;
    lockTab.insertAdjacentHTML('afterbegin', '<div style="margin-bottom:20px;"><h3 style="color:#d4af37;margin-bottom:10px;">✨ Złota ramka promocyjna na wizytówce</h3><div class="form-group"><label>Tekst w ramce (zostaw puste, aby wyświetlać adres 58-260 Bielawa):</label><input type="text" id="admPromoBadgeInp" placeholder="np. PROMOCJA -20% NA WARKOCZE DO KOŃCA MIESIĄCA!"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><button type="button" onclick="savePromoBadgeText(false)" class="btn-card btn-card-gold" style="justify-content:center;cursor:pointer;">💾 Zapisz złotą ramkę</button><button type="button" onclick="savePromoBadgeText(true)" class="btn-card btn-card-outline" style="justify-content:center;cursor:pointer;">🔄 Przywróć domyślny</button></div><hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;"></div>');
    try { const { data } = await sb.from('site_settings').select('promo_badge').eq('id', 1).maybeSingle(); if (data?.promo_badge) document.getElementById('admPromoBadgeInp').value = data.promo_badge; } catch (e) {}
  };
  let obs = null;
  const runUI = () => {
    if (obs) obs.disconnect();
    try {
      ensurePromoBox();
      const mount = document.getElementById('admDesktopAnalyticsMount');
      const tbody = mount?.querySelector('table tbody');
      if (!mount || !tbody) return;
      document.querySelectorAll('th.th-vpn-forensics').forEach(th => { th.innerHTML = '🚨 Alarm'; th.style.color = '#fca5a5'; });
      const logs = window._lastDesktopLogsCache || [], bSet = window._bannedSet || new Set();
      const byIp = new Map(logs.map(x => [String(x.ip_address || x.client_id || ''), x]));
      Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
        const ipCell = tr.children[1], repCell = tr.children[5];
        if (!ipCell || !repCell || tr.dataset.jagaDone === '1') return;
        tr.dataset.jagaDone = '1';
        const ipRaw = (ipCell.textContent || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
        const rec = byIp.get(ipRaw) || {};
        if ((!ipRaw || ipRaw === '-') && (!rec.pages_visited?.length) && (!rec.actions?.length)) { tr.remove(); return; }
        const rawName = (rec.client_name || (ipCell.textContent.match(/Powiązany klient:\s*([^\n•]+)/) || [])[1] || '').trim();
        const dispName = rawName ? (rawName.charAt(0).toUpperCase() + rawName.slice(1)) : '';
        const src = rec.source_tag || rec.device_info?.source || '';
        if (dispName || (src && src !== 'Bezpośrednie')) {
          const bN = dispName ? '<span style="color:#4ade80;font-weight:800;font-size:12px;">👤 ' + dispName + '</span>' : '';
          const bS = (src && src !== 'Bezpośrednie') ? '<span style="background:#1e3a8a;color:#bfdbfe;border:1px solid #3b82f6;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;margin-left:6px;">📘 ' + src + '</span>' : '';
          ipCell.insertAdjacentHTML('beforeend', '<div style="margin-top:4px;">' + bN + bS + '</div>');
        }
        const evts = Array.isArray(rec.security_events) ? rec.security_events.map(e => String(e.evt || e.txt || e)) : [];
        const ipReason = (ipCell.textContent.match(/Wykryto VPN:\s*([^\n]+)/) || [])[1] || '';
        const isVpn = !!(rec.is_vpn || ipCell.innerHTML.includes('VPN/Proxy'));
        const isBan = [rec.ip_address, rec.client_id, rawName ? ('AUTOR:' + rawName) : ''].some(k => k && bSet.has(String(k).trim()));
        if (isVpn || isBan || evts.length > 0) {
          tr.classList.add('jaga-danger-row');
          const list = [...(isBan ? ['🚫 Klient znajduje się na Czarnej Liście (BAN)'] : []), ...(ipReason ? ['🛡️ ' + ipReason.trim()] : (isVpn ? ['🛡️ Wykryto połączenie VPN / Proxy'] : [])), ...evts];
          repCell.innerHTML = '<details><summary style="cursor:pointer;color:#fca5a5;font-weight:800;">🚨 ZAGROŻENIE (' + list.length + ')</summary><div style="margin-top:5px;max-height:110px;overflow-y:auto;font-size:11px;color:#fecaca;">' + list.map(x => '<div>• ' + x + '</div>').join('') + '</div></details>';
        } else { repCell.innerHTML = '<span style="color:#4ade80;font-size:11px;">✅ Brak zagrożeń</span>'; }
      });
      const seenByName = new Map();
Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
  const nm = (tr.children[1]?.querySelector('span[style*="#4ade80"]')?.textContent || '').trim().toLowerCase();
  if (!nm) return;
  if (!seenByName.has(nm)) { seenByName.set(nm, tr); return; }
  const m = seenByName.get(nm), ipExtra = (tr.children[1]?.textContent || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
  if (ipExtra && ipExtra !== '-') m.children[1].insertAdjacentHTML('beforeend', '<div style="font-family:monospace;font-size:11px;color:#facc15;">↳ ' + ipExtra + '</div>');
  tr.remove();
});
Array.from(tbody.querySelectorAll('tr')).forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' <span style="font-size:10px;">▶</span>'; }); const tbl = mount.querySelector('table'), topIn = mount.querySelector('.jaga-top-scroll-inner'); if (tbl && topIn) topIn.style.width = tbl.scrollWidth + 'px';
    } finally { if (obs) obs.observe(document.body, { childList: true, subtree: true }); }
  };
  obs = new MutationObserver(runUI);
  obs.observe(document.body, { childList: true, subtree: true });
})();





(function(){
  const st = document.createElement('style');
  st.textContent = '.jaga-act-box{max-height:145px;overflow-y:auto;margin-top:5px;padding:6px 8px;background:rgba(0,0,0,0.35);border-radius:6px;font-size:12px;line-height:1.45;} .jaga-top-scrollbar{display:block!important;overflow-x:auto!important;height:16px!important;}';
  document.head.appendChild(st);
  const fmtD = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso); if (isNaN(d)) return String(iso);
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' - ' + p(d.getHours()) + '.' + p(d.getMinutes()) + '.' + p(d.getSeconds());
  };
  const stripTech = (s) => String(s || '').replace(/\s*\[pid:[^\]]*\]/gi, '').replace(/\s*\[SES:[^\]]*\]/gi, '').replace(/\b\d{6,}[a-z0-9_-]*\.(jpg|jpeg|png|webp|gif)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  const wrapCollapse = (td) => {
    if (!td || td.dataset.jagaCollapsed === '1') return;
    td.dataset.jagaCollapsed = '1';
    const clean = stripTech(td.innerHTML);
    const items = clean.split(/\s*•\s*|<br\s*\/?>/i).map(x => x.trim()).filter(Boolean);
    if (items.length <= 1) { td.innerHTML = clean || '-'; return; }
    td.innerHTML = '<details><summary style="cursor:pointer;color:#facc15;font-weight:700;font-size:12px;user-select:none;">📋 Aktywności (' + items.length + ') – rozwiń</summary><div class="jaga-act-box">' + items.map(x => '<div style="padding:2px 0;border-bottom:1px dashed rgba(197,155,72,0.2);">• ' + x + '</div>').join('') + '</div></details>';
  };
  window.markAnalyticsAsSeen = function() {
    localStorage.setItem('jaga_ana_ack_ts', String(Date.now()));
    document.querySelectorAll('#admDesktopAnalyticsMount tr.jaga-ana-new').forEach(tr => tr.classList.remove('jaga-ana-new'));
    const b = document.getElementById('jagaAnaAckBar'); if (b) b.remove();
  };
  setInterval(() => {
    const hMount = document.getElementById('admVisitorsMount');
    if (hMount) {
      hMount.querySelectorAll('.jaga-sticky-table-wrap').forEach(w => {
        const tb = w.querySelector('.jaga-top-scrollbar'), ti = w.querySelector('.jaga-top-scrollbar-inner'), sc = w.querySelector('.jaga-table-scroller'), bt = w.querySelector('.jaga-body-table'), mt = w.querySelector('.jaga-mirror-table');
        if (!tb || !ti || !sc || !bt) return;
        const wid = Math.max(bt.scrollWidth, 1180);
        ti.style.width = wid + 'px'; if (mt) mt.style.width = wid + 'px';
        if (!tb.dataset.synced) { tb.dataset.synced = '1'; tb.onscroll = () => { sc.scrollLeft = tb.scrollLeft; const hm = w.querySelector('.jaga-head-mirror'); if (hm) hm.scrollLeft = tb.scrollLeft; }; sc.onscroll = () => { tb.scrollLeft = sc.scrollLeft; const hm = w.querySelector('.jaga-head-mirror'); if (hm) hm.scrollLeft = sc.scrollLeft; }; }
      });
      hMount.querySelectorAll('.jaga-body-table tbody tr').forEach(tr => { if (tr.children.length >= 9) wrapCollapse(tr.children[5]); });
      const h4 = Array.from(hMount.querySelectorAll('h4')).find(x => x.textContent.includes('Nowe i ponowne odwiedziny'));
      const box = h4?.closest('div[style*="border-radius:12px"]'), tbody = box?.querySelector('.jaga-body-table tbody');
      if (tbody && tbody.querySelectorAll('tr').length === 0) {
        const ack = Number(localStorage.getItem('jaga_hist_ack_ts') || '0');
        const fresh = (window._lastDesktopLogsCache || []).filter(v => !v.hidden_in_history && new Date(v.last_seen || 0).getTime() > ack);
        if (fresh.length) {
          tbody.innerHTML = fresh.map((v, i) => {
            const acts = Array.isArray(v.actions) ? v.actions.map(a => stripTech(a.txt || a)).filter(Boolean) : [];
            const actCell = acts.length ? '<details><summary style="cursor:pointer;color:#facc15;font-weight:700;font-size:12px;">📋 Aktywności (' + acts.length + ') – rozwiń</summary><div class="jaga-act-box">' + acts.map(x => '<div>• ' + x + '</div>').join('') + '</div></details>' : '-';
            const src = v.source_tag || v.device_info?.source || '';
            const bdg = (v.is_vpn ? '<span style="background:#7f1d1d;color:#fca5a5;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:800;">🛡️ VPN</span> ' : '') + (src && src !== 'Bezpośrednie' ? '<span style="background:#1e3a8a;color:#bfdbfe;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:800;">📘 ' + src + '</span>' : '');
            return '<tr style="border-bottom:1px solid rgba(197,155,72,0.2);"><td style="padding:8px;">' + (i + 1) + '</td><td style="padding:8px;"><strong style="color:#4ade80;">' + (v.client_name || 'Gość') + '</strong><div>' + bdg + '</div></td><td style="padding:8px;white-space:nowrap;">' + fmtD(v.last_seen) + '</td><td style="padding:8px;">' + (v.country || '-') + '</td><td style="padding:8px;">' + (v.city || '-') + '</td><td style="padding:8px;">' + actCell + '</td><td style="padding:8px;">-</td><td style="padding:8px;">' + (v.contact_clicks ? '📞 ' + v.contact_clicks + '×' : '-') + '</td><td style="padding:8px;font-family:monospace;font-size:11px;">' + (v.ip_address || v.client_id || '-') + '</td></tr>';
          }).join('');
        }
      }
    }
    const aMount = document.getElementById('admDesktopAnalyticsMount');
    if (aMount && !document.getElementById('jagaAnaAckBar')) {
      const ackA = Number(localStorage.getItem('jaga_ana_ack_ts') || '0');
      const freshA = (window._lastDesktopLogsCache || []).filter(v => new Date(v.last_seen || 0).getTime() > ackA);
      if (freshA.length) {
        const hdr = aMount.querySelector('h4')?.parentElement;
        if (hdr) hdr.insertAdjacentHTML('afterend', '<div id="jagaAnaAckBar" style="background:rgba(250,204,21,0.12);border:1px solid #facc15;border-radius:8px;padding:8px 12px;margin:8px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;"><span style="color:#facc15;font-weight:700;font-size:13px;">🆕 Nowe wpisy w Analizie od ostatniego potwierdzenia: ' + freshA.length + '</span><button type="button" onclick="markAnalyticsAsSeen()" class="btn-card btn-card-gold" style="padding:6px 12px;font-size:12px;cursor:pointer;">✅ Zapoznałem się (Analiza)</button></div>');
      }
    }
  }, 500);
})();
