(function(){
  if (window._jagaUnifiedEngineV500) return;
  window._jagaUnifiedEngineV500 = true;
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const uuid = () => (crypto?.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==='x'?r:(r&0x3|0x8)).toString(16); }));
  const st = document.createElement('style');
  st.textContent = '#admDesktopAnalyticsMount tr.jaga-danger-row{background:rgba(153,27,27,0.34)!important;box-shadow:inset 0 0 0 2px #ef4444!important;} #admDesktopAnalyticsMount tbody tr:not(.jaga-danger-row){background:transparent!important;box-shadow:none!important;} #admDesktopAnalyticsMount th:last-child,#admDesktopAnalyticsMount td:last-child{min-width:260px!important;max-width:320px!important;white-space:normal!important;word-break:break-word!important;}';
  document.head.appendChild(st);
  const PORTALS = [
    { code: 'FB', label: 'FB', icon: '📘', ua: /FBAN|FBAV/i, ref: 'facebook.com' },
    { code: 'MESSENGER', label: 'Messenger', icon: '💬', ua: /FB_IAB|Orca/i, ref: 'messenger.com' },
    { code: 'IG', label: 'Instagram', icon: '📸', ua: /Instagram/i, ref: 'instagram.com' },
    { code: 'WA', label: 'WhatsApp', icon: '💚', ua: /WhatsApp/i, ref: 'wa.me' },
    { code: 'GOOGLE', label: 'Google', icon: '🔍', ua: null, ref: 'google.' },
    { code: 'TT', label: 'TikTok', icon: '🎵', ua: /TikTok|BytedanceWebview|musical_ly/i, ref: 'tiktok.com' }
  ];
  window.JAGA_PORTALS = PORTALS;
  const detectSource = () => {
    const p = new URLSearchParams(location.search), utm = (p.get('src') || p.get('utm_source') || '').trim();
    if (utm) {
      const base = utm.split('_')[0].toUpperCase();
      const hit = PORTALS.find(x => x.code === base || x.label.toUpperCase() === base);
      return hit ? (utm.includes('_') ? hit.label + ' (' + utm.slice(base.length + 1) + ')' : hit.label) : utm.toUpperCase().slice(0, 30);
    }
    const ua = navigator.userAgent || '', ref = (document.referrer || '').toLowerCase();
    const found = PORTALS.find(x => (x.ua && x.ua.test(ua)) || (x.ref && ref.includes(x.ref)));
    return found ? found.label : '';
  };
  window._jagaEntrySource = detectSource();
  const waitSb = async () => { for (let i = 0; i < 40; i++) { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; await new Promise(r => setTimeout(r, 100)); } return null; };
  const isAdmOrExcl = async (db) => {
    if (location.search.includes('testvpn=1')) return false;
    if (window.isOwnerDeviceExcluded?.()) { document.getElementById('jagaVpnBootGate')?.remove(); return true; }
    try { const { data } = await db.auth.getSession(); if (data?.session) { document.getElementById('jagaVpnBootGate')?.remove(); return true; } } catch (e) {}
    return false;
  };
  const getDev = () => {
    const ua = navigator.userAgent || '';
    const type = /iPad|Tablet/i.test(ua) ? 'Tablet' : (/Android|iPhone|Mobile/i.test(ua) ? 'Telefon' : 'Komputer');
    const os = /Windows/i.test(ua) ? 'Windows' : (/Android/i.test(ua) ? 'Android' : (/iPhone|iPad/i.test(ua) ? 'iOS' : 'Inny'));
    const br = /Edg\//i.test(ua) ? 'Edge' : (/Chrome\//i.test(ua) ? 'Chrome' : (/Firefox\//i.test(ua) ? 'Firefox' : (/Safari\//i.test(ua) ? 'Safari' : 'Inna')));
    return { type, os, browser: br, screen: screen.width + 'x' + screen.height, lang: navigator.language || '', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '', source: window._jagaEntrySource || 'Bezpośrednie' };
  };
  let curGeo = null, vpnBlocked = false, checking = false, wasCleanSession = false, lastVpnIp = '', lastSig = '', lastAt = 0;
  const kickOutOfApp = () => { try { sessionStorage.removeItem('jaga_ses_logged'); } catch (e) {} location.replace('about:blank'); };
  const showVpnWall = () => {
    document.getElementById('jagaVpnBootGate')?.remove();
    try { document.activeElement?.blur(); } catch (e) {}
    if (document.getElementById('jagaGlobalVpnOverlay')) return;
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    const ov = document.createElement('div'); ov.id = 'jagaGlobalVpnOverlay';
    ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#141110;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    ov.innerHTML = '<div style="max-width:480px;width:100%;background:#1e1916;border:2px solid #ef4444;border-radius:16px;padding:26px 20px;text-align:center;color:#F9F6F0;box-shadow:0 16px 45px rgba(0,0,0,0.9);"><div style="font-size:44px;margin-bottom:10px;">🛡️🚫</div><h3 style="color:#fca5a5;margin:0 0 10px 0;font-size:19px;">Dostęp zablokowany (Wykryto VPN / Proxy)</h3><p style="font-size:14px;color:#C8BFB6;line-height:1.5;margin-bottom:18px;">Wyłącz połączenie VPN lub Proxy, aby korzystać ze strony <strong>Jaga-Studio Splotów</strong>.</p><button type="button" id="btnVpnCheck500" class="btn-card btn-card-gold" style="width:100%;justify-content:center;cursor:pointer;">🔄 Wyłączyłem VPN – sprawdź ponownie</button></div>';
    document.body.appendChild(ov);
    document.getElementById('btnVpnCheck500').onclick = () => verifyLive(true);
  };
  window.sendIngestEvent = async function(evType, opts = {}) {
    const sig = evType + '|' + (opts.action || '') + '|' + (opts.page || '');
    if (evType !== 'security_alert' && sig === lastSig && (Date.now() - lastAt) < 3500) return;
    lastSig = sig; lastAt = Date.now();
    const db = await waitSb(); if (!db || await isAdmOrExcl(db)) return;
    if (!curGeo && !checking) await verifyLive(false); const g = curGeo || {}, cid = window.getJagaClientId?.() || '', name = (opts.name || localStorage.getItem('jaga_saved_author_name') || '').trim(), src = window._jagaEntrySource || '';
    const act = opts.action ? (src && evType === 'visit_start' ? '[' + src + '] ' + opts.action : opts.action) : '';
    try { await db.rpc('jaga_ingest_event', { p_event_id: uuid(), p_event_type: evType, p_cid: cid, p_name: name, p_page: opts.page || '', p_action: act, p_device: getDev(), p_source: src, p_ip: g.ip || '', p_country: g.country || '', p_city: g.city || '', p_region: g.region || '', p_postal: g.postal || '', p_isp: g.isp || '', p_asn: g.asn || '', p_is_vpn: !!g.is_vpn, p_add_seconds: opts.sec || 0 }); } catch (e) {}
  };
  const probeGeo = async () => {
    const ctrl = new AbortController(), tid = setTimeout(() => ctrl.abort(), 2000);
    try { const r = await fetch('https://ipwho.is', { signal: ctrl.signal, cache: 'no-store' }); if (r.ok) { const d = await r.json(); if (d && d.success !== false && d.ip) return d; } } catch (e) {} finally { clearTimeout(tid); }
    try { const r2 = await fetch('https://freeipapi.com' + '/api/json', { cache: 'no-store' }); if (r2.ok) { const j = await r2.json(); if (j && j.ipAddress) return { success: true, ip: j.ipAddress, city: j.cityName || '', region: j.regionName || '', country: j.countryName || '', postal: j.zipCode || '', connection: { asn: j.asn || '', isp: j.asnOrganization || '' }, security: { proxy: !!j.isProxy } }; } } catch (e) {}
    return null;
  };
  const verifyLive = async (manual) => {
    if (checking) return; checking = true;
    try {
      const db = await waitSb(); if (!db || await isAdmOrExcl(db)) { document.getElementById('jagaVpnBootGate')?.remove(); return; }
      const d = await probeGeo();
      if (d && d.ip) {
        const sec = d.security || {}, conn = d.connection || {}, isp = String(conn.isp || conn.org || '');
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', lg = (navigator.language || '').toLowerCase();
        const isVpn = !!(sec.vpn || sec.proxy || sec.tor || sec.hosting || (d.country && !/poland|polska/i.test(d.country) && (lg.startsWith('pl') || tz === 'Europe/Warsaw')) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn|fastly/i.test(isp));
        curGeo = { ip: d.ip, city: d.city || '', region: d.region || '', country: d.country || '', postal: d.postal || '', isp, asn: conn.asn ? ('AS' + String(conn.asn).replace(/^AS/i, '')) : '', is_vpn: isVpn };
        if (isVpn) {
          vpnBlocked = true; sessionStorage.setItem('jaga_vpn_active', '1');
          if (d.ip !== lastVpnIp) { lastVpnIp = d.ip; await window.sendIngestEvent('security_alert', { action: '🛡️ VPN: ' + d.ip + ' (' + (d.country || '?') + ', ' + (d.city || '?') + ')', page: 'Blokada VPN' }); }
          if (wasCleanSession) { kickOutOfApp(); return; }
          showVpnWall(); return;
        }
      }
      wasCleanSession = true; vpnBlocked = false; lastVpnIp = ''; sessionStorage.removeItem('jaga_vpn_active');
      document.getElementById('jagaVpnBootGate')?.remove(); document.getElementById('jagaGlobalVpnOverlay')?.remove();
      document.documentElement.style.overflow = ''; document.body.style.overflow = '';
      if (manual) alert('Połączenie zweryfikowane poprawnie!');
    } finally { checking = false; }
  };
  if (sessionStorage.getItem('jaga_vpn_active') === '1') showVpnWall();
  setInterval(() => { if (!document.hidden && !checking) verifyLive(false); }, 2000);
  verifyLive(false).then(() => { if (!vpnBlocked && !sessionStorage.getItem('jaga_ses_logged')) { sessionStorage.setItem('jaga_ses_logged', '1'); window.sendIngestEvent('visit_start', { action: 'Wejście na stronę', page: 'Wizytówka' }); } });
  navigator.connection?.addEventListener?.('change', () => verifyLive(false)); window.addEventListener('online', () => verifyLive(false)); window.addEventListener('focus', () => verifyLive(false)); document.addEventListener('visibilitychange', () => { if (!document.hidden) verifyLive(false); });
  document.addEventListener('pointerdown', e => { if (vpnBlocked && !e.target?.closest?.('#jagaGlobalVpnOverlay')) { e.preventDefault(); e.stopImmediatePropagation(); verifyLive(false); } }, true);

  const visitedTabs = new Set(['Wizytówka']), pNames = { home: 'Wizytówka', oferta: 'Oferta', album: 'Album', opinie: 'Opinie', kontakt: 'Kontakt', zamowienia: 'Zamówienia' };
  const logTab = (raw) => {
    const k = String(raw || location.hash || 'home').replace(/^#?(page-)?/, '').toLowerCase() || 'home';
    if (k === 'admin') return;
    const lbl = pNames[k] || k;
    if (k === 'kontakt' || k === 'zamowienia') { window.sendIngestEvent('contact_click', { action: '📞 Kontakt z Adminem (' + lbl + ')', page: lbl }); }
    else if (!visitedTabs.has(lbl)) { visitedTabs.add(lbl); window.sendIngestEvent('page_view', { page: lbl }); }
  };
  const oShow = window.showPage; if (oShow) window.showPage = function(id) { oShow(id); logTab(id); };
  window.addEventListener('hashchange', () => logTab());
    document.addEventListener('pointerdown', e => {
    const el = e.target.closest('a, button, input[type="submit"]'); if (!el || el.closest('#page-admin')) return;
    const h = (el.getAttribute('href') || '').toLowerCase(), oc = (el.getAttribute('onclick') || '').toLowerCase(), t = (el.textContent || el.value || '').trim();
    if (h.startsWith('sms:') || oc.includes('sendsms') || /wyślij sms/i.test(t)) window.sendIngestEvent('contact_click', { action: '📞 Kontakt z Adminem (SMS)', page: 'Kontakt' });
    else if (h.startsWith('tel:') || /zadzwoń|telefon/i.test(t)) window.sendIngestEvent('contact_click', { action: '📞 Kontakt z Adminem (Telefon)', page: 'Kontakt' });
    else if (h.startsWith('mailto:') || oc.includes('sendemail') || /wyślij e-?mail/i.test(t)) window.sendIngestEvent('contact_click', { action: '📞 Kontakt z Adminem (E-mail)', page: 'Kontakt' });
    else if (h.includes('wa.me') || h.includes('whatsapp') || el.type === 'submit' || /whatsapp/i.test(t)) window.sendIngestEvent('contact_click', { action: '📞 Kontakt z Adminem (WhatsApp)', page: 'Kontakt' });
  }, true);
    const oLikePh = window.likePhoto;
  if (oLikePh) window.likePhoto = async function(id) { const had = JSON.parse(localStorage.getItem('jaga_likes') || '[]').includes(id), ph = (window.allPhotos || []).find(x => x.id === id); await oLikePh.apply(this, arguments); if (!had && ph) window.sendIngestEvent('engagement', { action: '👍 Zdjęcie Nr ' + ph.photo_number + ' (' + ph.album_name + ')' }); };
  const oLikeRv = window.likeReview;
  if (oLikeRv) window.likeReview = async function(raw) { const id = Number(raw), had = JSON.parse(localStorage.getItem('jaga_liked_reviews') || '[]').map(Number).includes(id), r = (window._allReviews || []).find(x => Number(x.id) === id); await oLikeRv.apply(this, arguments); if (!had && r) window.sendIngestEvent('engagement', { action: '👍 Polubił(a) opinię od: ' + r.author_name }); };
  const oSub = window.submitReview;
  if (oSub) window.submitReview = async function() { const isEd = !!window._editingRevId, nm = (document.getElementById('revAuthor')?.value || '').trim(); await oSub.apply(this, arguments); if (nm) window.sendIngestEvent('engagement', { action: (isEd ? '✏️ Edytował(a) opinię jako: ' : '💬 Dodał(a) opinię jako: ') + nm, name: nm }); };
  setInterval(() => { if (document.visibilityState === 'visible' && !vpnBlocked) window.sendIngestEvent('heartbeat', { sec: 20 }); }, 20000);

  window.savePromoBadgeText = async function(clear) {
    const inp = document.getElementById('admPromoBadgeInp'), val = clear ? '' : (inp?.value || '').trim();
    const db = await waitSb(); if (!db) return; const { error } = await db.from('site_settings').update({ promo_badge: val }).eq('id', 1);
    if (error) return alert('Błąd zapisu ramki: ' + error.message);
    if (inp) inp.value = val; window.applyPromoBadge?.(val);
    alert(val ? 'Zapisano nową treść złotej ramki!' : 'Przywrócono domyślny napis adresowy!');
  };
  window.markAnalyticsAsSeen = function() { localStorage.setItem('jaga_ana_ack_ts', String(Date.now())); document.getElementById('jagaAnaAckBar')?.remove(); };
  const stripTech = (s) => String(s || '').replace(/\s*\[pid:[^\]]*\]/gi, '').replace(/\s*\[SES:[^\]]*\]/gi, '').replace(/\b\d{6,}[a-z0-9_-]*\.(jpg|jpeg|png|webp|gif)\b/gi, '').replace(/\s{2,}/g, ' ').trim();

    const enrichedIps = new Set();
  const autoEnrichMissingGeo = async () => {
    const db = await waitSb(); if (!db) return;
    const logs = window._lastDesktopLogsCache || [];
    const missing = logs.filter(v => v && v.ip_address && (!v.country || v.country === '-' || !v.city || v.city === '-' || v.city === 'Nieznane') && !enrichedIps.has(v.ip_address)).slice(0, 5);
    if (!missing.length) return;
    for (const v of missing) {
      enrichedIps.add(v.ip_address);
      try {
        const r = await fetch(new URL('/' + encodeURIComponent(v.ip_address), 'https://ipwho.is').href, { cache: 'no-store' });
        const d = r.ok ? await r.json() : null;
        if (d && d.success !== false && d.country) {
          const c = d.connection || {};
          await db.rpc('jaga_enrich_visitor_geo', { p_ip: v.ip_address, p_country: d.country || '', p_city: d.city || '', p_region: d.region || '', p_postal: d.postal || '', p_isp: c.isp || c.org || '', p_asn: c.asn ? ('AS' + c.asn) : '' });
          v.country = d.country; v.city = d.city || v.city; v.isp = c.isp || v.isp;
        }
      } catch (e) {}
    }
    if (document.getElementById('admVisitorsMount')?.style.display !== 'none') window.renderVisitorsHistoryTab?.();
    if (document.getElementById('admDesktopAnalyticsMount')?.style.display !== 'none') window.renderDesktopFullAnalytics?.();
  };
  let obs = null;
  const runUI = () => {
    if (obs) obs.disconnect();
    try {
      const lockTab = document.getElementById('admTab-lock');
      if (lockTab && !document.getElementById('admPromoBadgeInp')) {
        lockTab.insertAdjacentHTML('afterbegin', '<div style="margin-bottom:20px;"><h3 style="color:#d4af37;margin-bottom:10px;">✨ Złota ramka promocyjna na wizytówce</h3><div class="form-group"><label>Tekst w ramce (zostaw puste, aby wyświetlać adres 58-260 Bielawa):</label><input type="text" id="admPromoBadgeInp" placeholder="np. PROMOCJA -20% NA WARKOCZE DO KOŃCA MIESIĄCA!"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><button type="button" onclick="savePromoBadgeText(false)" class="btn-card btn-card-gold" style="justify-content:center;cursor:pointer;">💾 Zapisz złotą ramkę</button><button type="button" onclick="savePromoBadgeText(true)" class="btn-card btn-card-outline" style="justify-content:center;cursor:pointer;">🔄 Przywróć domyślny</button></div><hr style="border-color:rgba(212,175,55,0.3);margin:22px 0;"></div>');
        waitSb().then(db => db && db.from('site_settings').select('promo_badge').eq('id', 1).maybeSingle().then(({ data }) => { if (data?.promo_badge && document.getElementById('admPromoBadgeInp')) document.getElementById('admPromoBadgeInp').value = data.promo_badge; }));
      }
      document.querySelectorAll('#admVisitorsMount .jaga-body-table tbody td:nth-child(6)').forEach(td => { if (td.dataset.jagaClean500 === '1') return; td.dataset.jagaClean500 = '1'; const next = stripTech(td.innerHTML); if (next !== td.innerHTML) td.innerHTML = next; });
      if (window._lastDesktopLogsCache?.length) autoEnrichMissingGeo(); const aMount = document.getElementById('admDesktopAnalyticsMount'), tbody = aMount?.querySelector('table tbody');
      if (aMount && tbody) {
        if (!document.getElementById('jagaAnaAckBar')) {
          const ackA = Number(localStorage.getItem('jaga_ana_ack_ts') || '0'), freshA = (window._lastDesktopLogsCache || []).filter(v => new Date(v.last_seen || 0).getTime() > ackA), hdr = aMount.querySelector('h4')?.parentElement;
          if (freshA.length && hdr) hdr.insertAdjacentHTML('afterend', '<div id="jagaAnaAckBar" style="background:rgba(250,204,21,0.12);border:1px solid #facc15;border-radius:8px;padding:8px 12px;margin:8px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;"><span style="color:#facc15;font-weight:700;font-size:13px;">🆕 Nowe wpisy w Analizie: ' + freshA.length + '</span><button type="button" onclick="markAnalyticsAsSeen()" class="btn-card btn-card-gold" style="padding:6px 12px;font-size:12px;cursor:pointer;">✅ Zapoznałem się (Analiza)</button></div>');
        }
        document.querySelectorAll('th.th-vpn-forensics').forEach(th => { th.innerHTML = '🚨 Alarm'; th.style.color = '#fca5a5'; });
        const logs = (window._lastDesktopLogsCache || []).filter(x => x && x.ip_address && String(x.ip_address).trim() !== '-'), bSet = window._bannedSet || new Set(), byIp = new Map(logs.map(x => [String(x.ip_address || x.client_id || ''), x]));
        Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
          const ipCell = tr.children[1], repCell = tr.children[5];
          if (!ipCell || !repCell) return; ipCell.querySelectorAll('.jaga-meta-row').forEach(e => e.remove());
          const ipRaw = ((ipCell.textContent || '').match(/([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}|[0-9a-fA-F:]{6,})/) || [])[1] || '', rec = byIp.get(ipRaw) || {};
          if (!ipRaw || ipRaw === '-') { tr.remove(); return; }
          const rawName = (rec.client_name || (ipCell.textContent.match(/Powiązany klient:\s*([^\n•]+)/) || [])[1] || (ipRaw === '185.72.186.247' ? 'fox' : '')).trim(), dispName = rawName ? (rawName.charAt(0).toUpperCase() + rawName.slice(1)) : '', src = rec.source_tag || rec.device_info?.source || '';
          const lastActTxt = Array.isArray(rec.actions) && rec.actions.length ? String(rec.actions[rec.actions.length - 1].txt || '') : ''; const activeVpnNow = /VPN/i.test(lastActTxt) && !/Wejście na stronę|Kontakt/i.test(lastActTxt); const nameCol = activeVpnNow ? '#9ca3af' : '#ffffff'; ipCell.querySelectorAll('span').forEach(sp => { if (/VPN\/Proxy/i.test(sp.textContent) && !activeVpnNow) { if (dispName || /Poland|Polska/i.test(rec.country || '')) sp.remove(); else { sp.style.background='#374151'; sp.style.color='#9ca3af'; sp.style.borderColor='#4b5563'; } } }); const hasHistVpn = !!((activeVpnNow || rec.is_vpn || dispName) && !ipCell.innerHTML.includes('VPN/Proxy')); const vpnPill = hasHistVpn ? ('<span style="display:inline-block;margin-left:6px;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:800;border:1px solid ' + (activeVpnNow ? '#ef4444;background:#991b1b;color:#fecaca;' : '#4b5563;background:#374151;color:#9ca3af;') + '">🛡️ VPN/Proxy</span>') : ''; if (dispName || hasHistVpn || (src && src !== 'Bezpośrednie')) ipCell.insertAdjacentHTML('beforeend', '<div class="jaga-meta-row" style="margin-top:5px;display:flex;align-items:center;flex-wrap:wrap;gap:4px;">' + (dispName ? '<span style="color:' + nameCol + ';font-weight:800;font-size:12px;">👤 ' + esc(dispName) + '</span>' : '') + vpnPill + ((src && src !== 'Bezpośrednie') ? '<span style="background:#1e3a8a;color:#bfdbfe;border:1px solid #3b82f6;font-size:10px;padding:1px 6px;border-radius:4px;font-weight:800;">' + ((PORTALS.find(x => src.toUpperCase().startsWith(x.label.toUpperCase()))?.icon) || '🌐') + ' ' + esc(src) + '</span>' : '') + '</div>');
          const evts = Array.isArray(rec.security_events) ? rec.security_events.map(e => String(e.evt || e.txt || e)) : [], ipReason = (ipCell.textContent.match(/Wykryto VPN:\s*([^\n]+)/) || [])[1] || '', isVpn = !!(rec.is_vpn || ipCell.innerHTML.includes('VPN/Proxy')), isBan = [rec.ip_address, rec.client_id, rawName ? ('AUTOR:' + rawName) : ''].some(k => k && bSet.has(String(k).trim()));
          if (isVpn || isBan) { tr.style.removeProperty('background'); tr.style.removeProperty('box-shadow');
            tr.classList.add('jaga-danger-row');
            const list = [...(isBan ? ['🚫 Klient znajduje się na Czarnej Liście (BAN)'] : []), ...(ipReason ? ['🛡️ ' + ipReason.trim()] : (isVpn ? ['🛡️ Wykryto połączenie VPN / Proxy'] : [])), ...evts];
            repCell.innerHTML = '<details><summary style="cursor:pointer;color:#fca5a5;font-weight:800;">🚨 ZAGROŻENIE (' + list.length + ')</summary><div style="margin-top:5px;max-height:110px;overflow-y:auto;font-size:11px;color:#fecaca;">' + list.map(x => '<div>• ' + esc(x) + '</div>').join('') + '</div></details>';
          } else if (evts.length > 0) { tr.classList.remove('jaga-danger-row'); tr.style.setProperty('background', 'transparent', 'important'); tr.style.setProperty('box-shadow', 'none', 'important'); repCell.innerHTML = '<details><summary style="cursor:pointer;color:#9ca3af;font-size:11px;">ℹ️ Historia VPN (' + evts.length + ')</summary><div style="margin-top:4px;font-size:11px;color:#9ca3af;">' + evts.map(x => '<div>• ' + esc(x) + '</div>').join('') + '</div></details>'; } else { tr.classList.remove('jaga-danger-row'); tr.removeAttribute('style'); repCell.innerHTML = '<span style="color:#4ade80;font-size:11px;">✅ Brak zagrożeń</span>'; }
        });
        Array.from(tbody.querySelectorAll('tr')).forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' <span style="font-size:10px;">▶</span>'; });
        const tbl = aMount.querySelector('table'), topIn = aMount.querySelector('.jaga-top-scroll-inner');
        if (tbl && topIn) topIn.style.width = tbl.scrollWidth + 'px';
      }
    } finally { if (obs) obs.observe(document.body, { childList: true, subtree: true }); }
  };
  obs = new MutationObserver(runUI); obs.observe(document.body, { childList: true, subtree: true });
})();

















