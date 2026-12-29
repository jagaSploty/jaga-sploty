// === JAGA-STUDIO SPLOTÓW – DEDYKOWANY MODUŁ LAPTOPA (html.is-desktop) ===
(function(){
  if (!document.documentElement.classList.contains('is-desktop')) return;
  if (window._jagaDesktopModuleLoaded) return;
  window._jagaDesktopModuleLoaded = true;

  window.cleanHeaderAndLayout = function() {
    const navList = document.querySelector('header .nav-links');
    if (!navList) return;
    const admBtn = document.getElementById('nav-admin');
    const admLi = admBtn ? admBtn.closest('li') : null;
    const isAdminVisible = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab;

    navList.style.cssText = 'display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-end!important;gap:8px 15px!important;width:auto!important;margin-left:auto!important;';
    navList.querySelectorAll('li').forEach(li => {
      if (li.querySelector('#nav-admin')) return;
      li.style.cssText = 'display:inline-flex!important;width:auto!important;';
    });
    if (admLi) admLi.style.setProperty('display', isAdminVisible ? 'inline-flex' : 'none', 'important');
    if (admBtn) admBtn.style.setProperty('display', isAdminVisible ? 'inline-block' : 'none', 'important');
  };

  window.syncTopBackButton = function(pid) {
    const btn = document.getElementById('btnBackTop');
    if (!btn) return;
    const cur = String(pid || (document.querySelector('.page-view.active')?.id || 'page-home')).replace(/^#?(page-)?/, '');
    if (cur === 'home') {
      btn.style.setProperty('display', 'none', 'important');
      return;
    }
    btn.title = 'Wróć na stronę główną (Wizytówka)';
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="display:block;pointer-events:none;"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>';
    if (btn.parentElement !== document.body) document.body.appendChild(btn);
    btn.onclick = function(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      window._currentAdmSubTab = 'hub';
      if (typeof window.showPage === 'function') window.showPage('home');
      else location.hash = '#home';
      window.syncActiveNavLink?.('home');
      window.syncTopBackButton?.('home');
    };
    btn.style.cssText = 'display:inline-flex!important;align-items:center!important;justify-content:center!important;position:fixed!important;top:82px!important;left:8px!important;padding:5px 7px!important;min-width:auto!important;background:rgba(20,17,16,0.95)!important;border:1.5px solid #facc15!important;border-radius:8px!important;z-index:1250!important;visibility:visible!important;opacity:1!important;cursor:pointer!important;box-shadow:0 4px 12px rgba(0,0,0,0.6)!important;';
  };

  window.addEventListener('DOMContentLoaded', () => {
    window.cleanHeaderAndLayout();
    window.syncTopBackButton();
  });
  window.addEventListener('resize', window.cleanHeaderAndLayout);
})();

// === PEŁNA ANALITYKA ADMINA (TYLKO LAPTOP) ===
(function(){
  if (!document.documentElement.classList.contains('is-desktop')) return;
  if (window._jagaDesktopAnalyticsV24) return;
  window._jagaDesktopAnalyticsV24 = true;

  const injectBtn = () => {
    const subNav = document.getElementById('jagaStatsSubNav');
    const visMount = document.getElementById('admVisitorsMount');
    if (!subNav || !visMount || document.getElementById('jagaDesktopAnalyticsBtn')) return;

    subNav.insertAdjacentHTML('beforeend',
      '<button type="button" id="jagaDesktopAnalyticsBtn" class="btn-card btn-card-outline" style="padding:9px 16px;font-size:13px;cursor:pointer;">🖥️ Pełna analityka (Laptop)</button>'
    );
    visMount.insertAdjacentHTML('afterend', '<div id="admDesktopAnalyticsMount" style="display:none;"></div>');

    const sumB = document.getElementById('jagaSummarySubTabBtn');
    const visB = document.getElementById('jagaVisitorsSubTabBtn');
    const dskB = document.getElementById('jagaDesktopAnalyticsBtn');
    const sBox = document.getElementById('admStatsBox');
    const dMount = document.getElementById('admDesktopAnalyticsMount');

    const hideAll = () => {
      if (sBox) sBox.style.display = 'none';
      visMount.style.display = 'none';
      dMount.style.display = 'none';
      [sumB, visB, dskB].forEach(b => { if (b) b.className = 'btn-card btn-card-outline'; });
    };

    sumB?.addEventListener('click', () => { hideAll(); if (sBox) sBox.style.display = 'block'; sumB.className = 'btn-card btn-card-gold'; });
    visB?.addEventListener('click', () => { hideAll(); visMount.style.display = 'block'; visB.className = 'btn-card btn-card-gold'; });
    dskB.addEventListener('click', async () => {
      hideAll();
      dMount.style.display = 'block';
      dskB.className = 'btn-card btn-card-gold';
      await window.renderDesktopFullAnalytics();
    });
  };
  window._injectDesktopAnalyticsBtn = injectBtn;

  window.renderDesktopFullAnalytics = async function() {
    const mount = document.getElementById('admDesktopAnalyticsMount');
    if (!mount || typeof sb === 'undefined') return;
    mount.innerHTML = '<p style="color:#d4af37;text-align:center;padding:20px;">Analizowanie danych ruchu i urządzeń...</p>';

    const [{ data: logs, error }, { data: bans }, { data: revs }] = await Promise.all([
      sb.rpc('jaga_get_visitor_logs'),
      sb.from('blacklist').select('id'),
      sb.from('reviews').select('id, is_spam')
    ]);
    if (error) { mount.innerHTML = '<p style="color:#f87171;">Błąd: ' + escHtml(error.message) + '</p>'; return; }

      const PL_CITY_INDEX = {
    'bielawa': { code: '58-260', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'pieszyce': { code: '58-250', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'dzierzoniow': { code: '58-200', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'dzierżoniów': { code: '58-200', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'pilawa gorna': { code: '58-240', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'piława górna': { code: '58-240', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'niemcza': { code: '58-230', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'lagiewniki': { code: '58-210', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'łagiewniki': { code: '58-210', region: 'dolnośląskie (pow. dzierżoniowski)' },
    'walbrzych': { code: '58-300', region: 'dolnośląskie (pow. wałbrzyski)' },
    'wałbrzych': { code: '58-300', region: 'dolnośląskie (pow. wałbrzyski)' },
    'swidnica': { code: '58-100', region: 'dolnośląskie (pow. świdnicki)' },
    'świdnica': { code: '58-100', region: 'dolnośląskie (pow. świdnicki)' },
    'klodzko': { code: '57-300', region: 'dolnośląskie (pow. kłodzki)' },
    'kłodzko': { code: '57-300', region: 'dolnośląskie (pow. kłodzki)' },
    'nowa ruda': { code: '57-400', region: 'dolnośląskie (pow. kłodzki)' },
    'zabkowice slaskie': { code: '57-200', region: 'dolnośląskie (pow. ząbkowicki)' },
    'ząbkowice śląskie': { code: '57-200', region: 'dolnośląskie (pow. ząbkowicki)' },
    'jelenia gora': { code: '58-500', region: 'dolnośląskie (pow. jeleniogórski)' },
    'jelenia góra': { code: '58-500', region: 'dolnośląskie (pow. jeleniogórski)' },
    'wroclaw': { code: '50-001', region: 'dolnośląskie (Wrocław)' },
    'wrocław': { code: '50-001', region: 'dolnośląskie (Wrocław)' },
    'legnica': { code: '59-220', region: 'dolnośląskie (pow. legnicki)' }
  };

  const compareGeoLocation = (cityRaw, regionRaw, postalRaw) => {
    const cClean = String(cityRaw || '').trim();
    const pClean = String(postalRaw || '').trim();
    const rClean = String(regionRaw || '').trim();
    const ref = PL_CITY_INDEX[cClean.toLowerCase()];
    if (!ref) {
      return {
        city: cClean || 'Nieznane',
        ispCode: pClean || '-',
        realCode: pClean || '-',
        region: rClean || '-',
        mismatch: false,
        note: 'Brak wzorca lokalnego'
      };
    }
    const prefixMatch = pClean && pClean.slice(0, 4) === ref.code.slice(0, 4);
    const mismatch = !!(pClean && !prefixMatch);
    return {
      city: cClean,
      ispCode: pClean || '-',
      realCode: ref.code,
      region: ref.region,
      mismatch,
      note: mismatch ? ('Węzeł ISP (' + pClean + ') ≠ miasto (' + ref.code + ')') : ('Zgodne (' + ref.code + ')')
    };
  };
    const all = logs || [], now = Date.now(), dayMs = 86400000;
    let dVisits = 0, wVisits = 0, mVisits = 0, yVisits = 0, newIps = 0, returningIps = 0;
    const ipBrowsers = new Map(), hoursCount = new Array(24).fill(0), tabCounts = new Map();
    let secEventsCount = 0;
    const evalVpn = (v) => {
      const reasons = [];
      if (v.is_vpn) reasons.push('Baza VPN/Proxy');
      const c = String(v.country || '').trim();
      const s = String(v.isp || '').toLowerCase();
      const d = v.device_info || {};
      const tz = String(d.tz || '');
      const lg = String(d.lang || '').toLowerCase();
      if (c && !/poland|polska/i.test(c) && (tz === 'Europe/Warsaw' || lg.startsWith('pl'))) {
        reasons.push('IP z ' + c + ' przy strefie ' + (tz || lg));
      }
      if (/vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn/i.test(s)) {
        reasons.push('Serwerownia/VPN (' + (v.isp || 'ISP') + ')');
      }
      return { isVpn: reasons.length > 0, reason: reasons.join(' • ') };
    };
    let vpnTotalCnt = 0;
    const cidRealMap = new Map();
    all.forEach(x => {
      if (!x.client_id) return;
      const vi = evalVpn(x);
      const prev = cidRealMap.get(x.client_id) || { name: '', ip: '', city: '' };
      if (x.client_name && !prev.name) prev.name = x.client_name;
      if (!vi.isVpn && x.ip_address && !prev.ip) { prev.ip = x.ip_address; prev.city = x.city || ''; }
      cidRealMap.set(x.client_id, prev);
    });

    all.forEach(v => {
      const vc = Math.max(1, Number(v.visit_count || 1));
      if (vc === 1) newIps++; else returningIps++;
      const lastTs = new Date(v.last_seen).getTime() || 0;
      if (now - lastTs <= dayMs) dVisits += vc;
      if (now - lastTs <= 7 * dayMs) wVisits += vc;
      if (now - lastTs <= 30 * dayMs) mVisits += vc;
      if (now - lastTs <= 365 * dayMs) yVisits += vc;

      const ip = v.ip_address || v.client_id || 'nieznane';
      if (!ipBrowsers.has(ip)) ipBrowsers.set(ip, new Set());
      ipBrowsers.get(ip).add(v.device_info?.browser || 'Nieznana');
      if (lastTs) hoursCount[new Date(lastTs).getHours()]++;

      (Array.isArray(v.pages_visited) ? v.pages_visited : []).forEach(p => {
        const pg = String(p.page || '').trim();
        if (pg) tabCounts.set(pg, (tabCounts.get(pg) || 0) + 1);
      });
      if (Array.isArray(v.security_events)) secEventsCount += v.security_events.length;
    });

    const multiBr = Array.from(ipBrowsers.values()).filter(s => s.size > 1).length;
    const spamCnt = (revs || []).filter(r => r.is_spam).length;
    const banCnt = (bans || []).length;

    const kpi = (t, val, sub) => '<div style="background:#141110;border:1px solid rgba(197,155,72,0.4);border-radius:10px;padding:12px;text-align:center;"><div style="font-size:12px;color:#C8BFB6;">' + t + '</div><div style="font-size:22px;font-weight:800;color:#facc15;margin:4px 0;">' + val + '</div><div style="font-size:11px;color:#8a827a;">' + sub + '</div></div>';
    const maxH = Math.max(1, ...hoursCount);
    const hoursHtml = hoursCount.map((c, h) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;" title="Godz. ' + String(h).padStart(2,'0') + ':00 – ' + c + '"><div style="width:100%;height:68px;background:#141110;border-radius:4px;display:flex;align-items:flex-end;"><div style="width:100%;height:' + Math.round((c/maxH)*100) + '%;background:' + (c===maxH && c>0 ? '#facc15' : '#C59B48') + ';"></div></div><span style="font-size:10px;color:#999;">' + String(h).padStart(2,'0') + '</span></div>').join('');
    const sortedTabs = Array.from(tabCounts.entries()).sort((a, b) => b[1] - a[1]);
    const tabsHtml = sortedTabs.length ? sortedTabs.map(([n, c]) => '<div style="display:flex;justify-content:space-between;padding:5px 9px;background:#141110;border-radius:6px;margin-bottom:4px;font-size:12px;"><span>' + escHtml(n) + '</span><strong style="color:#facc15;">' + c + 'x</strong></div>').join('') : '<p style="color:#8a827a;font-size:12px;">Brak zebranych ścieżek</p>';

    const thS = 'padding:7px 8px;text-align:left;color:#C59B48;border-bottom:2px solid #C59B48;border-right:1px solid rgba(197,155,72,0.35);white-space:nowrap;font-size:12px;';
    const tdS = 'padding:8px;border-right:1px solid rgba(197,155,72,0.25);vertical-align:top;font-size:12px;';
    const rowsHtml = all.map((v, i) => {
      const d = v.device_info || {};
      const pages = Array.isArray(v.pages_visited) ? v.pages_visited : [];
      const pathListHtml = pages.length
        ? pages.slice().reverse().map(p => '<div style="padding:2px 0;border-bottom:1px dashed rgba(255,255,255,0.08);"><span style="color:#C59B48;">' + escHtml(p.at || '') + '</span> – ' + escHtml(p.page || '') + '</div>').join('')
        : '<em>Brak zarejestrowanej ścieżki</em>';
      const sec = Number(v.active_seconds || 0);
      const tStr = sec < 60 ? (sec + ' sek.') : (Math.round(sec / 60) + ' min');
      const vInfo = evalVpn(v);
      const matched = v.client_id ? cidRealMap.get(v.client_id) : null;
      const matchTxt = (vInfo.isVpn && matched && (matched.name || matched.ip))
        ? ('<br><span style="color:#4ade80;font-weight:700;">👤 Powiązany klient: ' + escHtml(matched.name || 'Gość') + (matched.ip ? (' • IP bez VPN: ' + escHtml(matched.ip) + (matched.city ? ' (' + escHtml(matched.city) + ')' : '')) : '') + '</span>')
        : '';
      if (vInfo.isVpn) vpnTotalCnt++;
      const vpnTag = vInfo.isVpn ? '<span style="background:#991b1b;color:#fecaca;border:1px solid #ef4444;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:800;margin-left:5px;">🛡️ VPN/Proxy</span>' : '';
      const lpNum = i + 1;

      const ipCell = '<details style="cursor:pointer;"><summary style="color:#facc15;font-family:monospace;font-weight:700;">' + escHtml(v.ip_address || '-') + vpnTag + '</summary>' +
        '<div style="margin-top:4px;color:#bbb;font-size:11px;">Operator: ' + escHtml(v.isp || 'Nieznany') + '<br>ASN: ' + escHtml(v.asn || '-') + (vInfo.isVpn ? ('<br><span style="color:#fca5a5;font-weight:700;">🛡️ Wykryto VPN: ' + escHtml(vInfo.reason) + '</span>') : '') + matchTxt + '</div></details>';

      const gCmp = compareGeoLocation(v.city, v.region, v.postal_code);
      const geoBadge = gCmp.mismatch
        ? '<span style="background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#facc15;font-size:10px;padding:1px 5px;border-radius:4px;margin-left:4px;" title="' + escHtml(gCmp.note) + '">⚠️ ISP: ' + escHtml(gCmp.ispCode) + ' → ' + escHtml(gCmp.realCode) + '</span>'
        : '<span style="color:#4ade80;font-size:10px;margin-left:4px;">✓ ' + escHtml(gCmp.realCode) + '</span>';
      const geoCell = '<details style="cursor:pointer;"><summary style="color:#F9F6F0;font-weight:700;">' + escHtml(gCmp.city) + geoBadge + '</summary>' +
        '<div style="margin-top:4px;color:#C8BFB6;font-size:11px;">Kraj: ' + escHtml(v.country || '-') + '<br>Region/Powiat: ' + escHtml(gCmp.region) + '<br>Kod z bazy IP: <strong>' + escHtml(gCmp.ispCode) + '</strong><br>Właściwy kod miasta: <strong style="color:#4ade80;">' + escHtml(gCmp.realCode) + '</strong></div></details>';

      const devCell = '<details style="cursor:pointer;"><summary style="color:#F9F6F0;font-weight:700;">' + escHtml(d.type || '-') + ' • ' + escHtml(d.os || '-') + '</summary>' +
        '<div style="margin-top:4px;color:#bbb;font-size:11px;">Przeglądarka: ' + escHtml(d.browser || '-') + '<br>Ekran: ' + escHtml(d.screen || '-') + ' | Okno: ' + escHtml(d.viewport || '-') + '<br>Język: ' + escHtml(d.lang || '-') + ' | ' + (d.touch ? 'Dotyk' : 'Mysz') + '</div></details>';

      const actCell = '<details style="cursor:pointer;"><summary style="color:#4ade80;font-weight:700;">Wizyt: ' + (v.visit_count || 1) + 'x • Czas: ' + tStr + ' (' + pages.length + ' kroków)</summary>' +
        '<div style="margin-top:5px;padding:6px;background:#141110;border:1px solid rgba(197,155,72,0.3);border-radius:6px;max-height:130px;overflow-y:auto;">' + pathListHtml + '</div></details>';

      return '<tr style="border-bottom:1px solid rgba(197,155,72,0.25);">' +
        '<td onclick="toggleVisitorRowDetails?.(this.parentElement, this)" data-lp="' + lpNum + '" title="Rozwiń/zwiń wszystkie kratki w wierszu" style="' + tdS + 'text-align:center;font-weight:800;color:#141110;background:#C59B48;cursor:pointer;white-space:nowrap;user-select:none;">' + lpNum + ' <span style="font-size:10px;">▶</span></td>' +
        '<td style="' + tdS + 'white-space:nowrap;">' + ipCell + '</td>' +
        '<td style="' + tdS + 'white-space:nowrap;">' + geoCell + '</td>' +
        '<td style="' + tdS + 'white-space:nowrap;">' + devCell + '</td>' +
        '<td style="' + tdS + 'min-width:220px;">' + actCell + '</td>' +
      '</tr>';
    }).join('');

    mount.innerHTML =
      '<div style="background:#1e1916;border:1px solid #C59B48;border-radius:12px;padding:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<h4 style="color:#facc15;margin:0;">🖥️ Pełna analityka ruchu, urządzeń i bezpieczeństwa (Widok Laptop)</h4>' +
          '<button type="button" onclick="renderDesktopFullAnalytics()" class="btn-card btn-card-outline" style="padding:5px 12px;font-size:12px;cursor:pointer;">🔄 Odśwież</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px;">' +
          '<div style="background:#141110;border:1px solid rgba(197,155,72,0.4);border-radius:10px;padding:10px 12px;text-align:left;font-size:12px;line-height:1.55;color:#C8BFB6;"><div style="color:#C59B48;font-weight:700;margin-bottom:3px;">📊 Liczba odwiedzin</div><div>Dziś: <strong style="color:#facc15;">' + dVisits + '</strong></div><div>Tydzień: <strong style="color:#facc15;">' + wVisits + '</strong></div><div>Miesiąc: <strong style="color:#facc15;">' + mVisits + '</strong></div><div>Rok: <strong style="color:#facc15;">' + yVisits + '</strong></div></div>' +
          kpi('Unikalne IP', all.length, 'Nowe: ' + newIps + ' • Powracające: ' + returningIps) +
          kpi('Wiele przeglądarek / IP', multiBr, 'Współdzielone lub różne urządzenia') +
          kpi('Bezpieczeństwo i Bany', banCnt, 'VPN: ' + vpnTotalCnt + ' • Spam: ' + spamCnt + ' • Zdarzeń: ' + secEventsCount) +
        '</div>' +
        '<div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;margin-bottom:16px;">' +
          '<div style="background:#141110;border:1px solid rgba(197,155,72,0.35);border-radius:10px;padding:12px;"><div style="font-size:12px;color:#C59B48;font-weight:700;margin-bottom:8px;">⏰ Godziny największej aktywności (00–23)</div><div style="display:flex;gap:3px;align-items:flex-end;">' + hoursHtml + '</div></div>' +
          '<div style="background:#141110;border:1px solid rgba(197,155,72,0.35);border-radius:10px;padding:12px;"><div style="font-size:12px;color:#C59B48;font-weight:700;margin-bottom:8px;">🧭 Najczęstsze zakładki</div>' + tabsHtml + '</div>' +
        '</div>' +
        '<div style="background:#141110;border:1px solid rgba(197,155,72,0.35);border-radius:10px;padding:12px;margin-bottom:16px;">' +
          '<div style="font-size:12px;color:#C59B48;font-weight:700;margin-bottom:8px;">📍 Analiza porównawcza: Miasta, Regiony i Kody pocztowe (Węzeł IP vs Miasto)</div>' +
          (() => {
            const cityStats = new Map();
            all.forEach(v => {
              const g = compareGeoLocation(v.city, v.region, v.postal_code);
              const k = g.city + '|' + g.realCode;
              const cur = cityStats.get(k) || { city: g.city, realCode: g.realCode, ispCodes: new Set(), region: g.region, visits: 0, ips: 0, mismatch: false };
              cur.visits += Math.max(1, Number(v.visit_count || 1));
              cur.ips += 1;
              if (g.ispCode && g.ispCode !== '-') cur.ispCodes.add(g.ispCode);
              if (g.mismatch) cur.mismatch = true;
              cityStats.set(k, cur);
            });
            const list = Array.from(cityStats.values()).sort((a, b) => b.visits - a.visits);
            if (!list.length) return '<p style="color:#8a827a;font-size:12px;">Brak danych lokalizacji.</p>';
            const totV = Math.max(1, list.reduce((s, x) => s + x.visits, 0));
            return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">' +
              list.map(c => {
                const pct = Math.round((c.visits / totV) * 100);
                const ispArr = Array.from(c.ispCodes).join(', ') || '-';
                const statusTxt = c.mismatch
                  ? '<span style="color:#facc15;">⚠️ IP podaje: ' + escHtml(ispArr) + ' (właściwy: ' + escHtml(c.realCode) + ')</span>'
                  : '<span style="color:#4ade80;">✅ Kod zgodny: ' + escHtml(c.realCode) + '</span>';
                return '<div style="background:#1e1916;border:1px solid rgba(197,155,72,0.3);border-radius:8px;padding:9px 11px;font-size:12px;">' +
                  '<div style="display:flex;justify-content:space-between;font-weight:700;color:#F9F6F0;"><span>' + escHtml(c.city) + '</span><span style="color:#facc15;">' + c.visits + ' wizyt (' + pct + '%)</span></div>' +
                  '<div style="font-size:11px;color:#aaa;margin:2px 0;">' + escHtml(c.region) + ' • Unikalnych IP: ' + c.ips + '</div>' +
                  '<div style="font-size:11px;">' + statusTxt + '</div>' +
                '</div>';
              }).join('') +
            '</div>';
          })() +
        '</div>' +
        '<div style="overflow-x:auto;border:1px solid rgba(197,155,72,0.4);border-radius:8px;">' +
          '<table style="width:100%;border-collapse:collapse;"><thead><tr style="background:#141110;"><th style="' + thS + 'text-align:center;">Lp.</th><th style="' + thS + '">IP / ISP / ASN / VPN</th><th style="' + thS + '">Kraj / Woj. / Kod / Miasto</th><th style="' + thS + '">Urządzenie / OS / Przeglądarka</th><th style="padding:7px 8px;text-align:left;color:#C59B48;border-bottom:2px solid #C59B48;font-size:12px;">Czas aktywny i kolejność zakładek</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
        '</div>' +
      '</div>';
  };

  const origStats = window.loadAdminStats;
  window.loadAdminStats = async function() {
    await origStats?.();
    window._injectDesktopAnalyticsBtn?.();
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#admBtn-stats')) {
      setTimeout(() => window._injectDesktopAnalyticsBtn?.(), 150);
      setTimeout(() => window._injectDesktopAnalyticsBtn?.(), 600);
    }
  }, true);

  window.addEventListener('load', () => setTimeout(() => window._injectDesktopAnalyticsBtn?.(), 800));
})();

















// === PRZYCISKI UDOSTĘPNIJ I POLUB NAD ZDJĘCIEM (CZYSTA WERSJA) ===
(function(){
  const placeBar = () => {
    if (window.innerWidth < 769) return;
    const bar = document.getElementById('jagaHeroSocialBar');
    const heroBox = document.querySelector('#page-home .hero-image-box');
    const liveBox = document.getElementById('jagaLiveVisitorsBox');
    const headerEl = document.querySelector('header');
    if (liveBox && headerEl && liveBox.parentNode !== headerEl) {
      headerEl.style.position = 'sticky';
      headerEl.appendChild(liveBox);
      liveBox.style.cssText = 'position:absolute;bottom:-14px;left:52px;display:inline-flex;align-items:center;gap:7px;background:rgba(16,24,18,0.95);border:1.5px solid #22c55e;color:#4ade80;padding:3px 11px;border-radius:8px;font-size:12px;font-weight:700;z-index:1050;';
    }
    if (!bar || !heroBox) return;
    let col = heroBox.closest('.hero-right-col');
    if (!col) {
      col = document.createElement('div');
      col.className = 'hero-right-col';
      heroBox.parentNode.insertBefore(col, heroBox);
      col.appendChild(heroBox);
    }
    if (bar.parentNode !== col) col.insertBefore(bar, heroBox);
  };
  window.addEventListener('DOMContentLoaded', placeBar);
  window.addEventListener('load', placeBar);
  setTimeout(placeBar, 400);
})();
// === STRZAŁKA POWROTU NA LAPTOPIE: COFANIE O 1 POZIOM + POWRÓT FOKUSU NA KAFELEK ===
(function(){
  if (!document.documentElement.classList.contains('is-desktop')) return;

  let lastAdminTileSelector = '';
  document.addEventListener('click', (e) => {
    const tile = e.target.closest('#admTab-hub button');
    if (!tile) return;
    const oc = tile.getAttribute('onclick') || '';
    if (oc) lastAdminTileSelector = '#admTab-hub button[onclick="' + oc.replace(/"/g, '\\"') + '"]';
  }, true);

  const getActiveAdminSub = () => {
    const subs = ['photos', 'offer', 'blacklist', 'lock', 'stats'];
    return subs.find(id => {
      const el = document.getElementById('admTab-' + id);
      return el && el.style.display !== 'none' && el.offsetParent !== null;
    }) || '';
  };

  const updateDesktopArrow = () => {
    const btn = document.getElementById('btnBackTop');
    if (!btn) return;
    btn.removeAttribute('onclick');
    const activeSec = document.querySelector('.page-view.active');
    const isHome = !activeSec || activeSec.id === 'page-home';
    const headerEl = document.querySelector('header');
    const headerVisible = headerEl ? (headerEl.getBoundingClientRect().bottom > 8) : true;

    if (isHome || headerVisible) {
      btn.style.setProperty('display', 'none', 'important');
      return;
    }

    btn.title = getActiveAdminSub() ? 'Wróć do Panelu Admina' : 'Wróć na stronę główną (Wizytówka)';
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="display:block;pointer-events:none;"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>';
    if (btn.parentElement !== document.body) document.body.appendChild(btn);
    btn.style.cssText = 'display:inline-flex!important;align-items:center!important;justify-content:center!important;position:fixed!important;top:14px!important;left:14px!important;padding:7px 9px!important;min-width:auto!important;background:rgba(20,17,16,0.95)!important;border:1.5px solid #facc15!important;border-radius:8px!important;z-index:2147483000!important;visibility:visible!important;opacity:1!important;cursor:pointer!important;box-shadow:0 4px 14px rgba(0,0,0,0.75)!important;';
  };

  window.syncTopBackButton = updateDesktopArrow;
  window.addEventListener('scroll', updateDesktopArrow, { passive: true });
  window.addEventListener('resize', updateDesktopArrow);
  window.addEventListener('hashchange', () => setTimeout(updateDesktopArrow, 40));
  setInterval(updateDesktopArrow, 350);

  const handleBackAction = (e) => {
    const btn = e.target.closest('#btnBackTop');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;

    const admPage = document.getElementById('page-admin');
    const activeSub = (admPage && admPage.classList.contains('active')) ? getActiveAdminSub() : '';
    if (activeSub) {
      window.switchAdmTab?.('hub', true);
      setTimeout(() => {
        const prevBtn = lastAdminTileSelector ? document.querySelector(lastAdminTileSelector) : null;
        if (prevBtn) {
          prevBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
          prevBtn.focus({ preventScroll: true });
          document.querySelectorAll('#admTab-hub button').forEach(b => {
            b.style.boxShadow = '';
            b.style.borderColor = b.classList.contains('jaga-hub-logout-btn') ? '#ef4444' : '#C59B48';
            b.style.background = b.classList.contains('jaga-hub-logout-btn') ? '#261414' : '#1e1916';
          });
          prevBtn.style.borderColor = '#facc15';
          prevBtn.style.background = 'rgba(250, 204, 21, 0.14)';
          prevBtn.style.boxShadow = '0 0 0 2px rgba(250,204,21,0.75), 0 0 18px rgba(250,204,21,0.45)';
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        updateDesktopArrow();
      }, 40);
    } else {
      window._currentAdmSubTab = 'hub';
      if (typeof window.showPage === 'function') window.showPage('home');
      location.hash = '#home';
      window.syncActiveNavLink?.('home');
      setTimeout(() => {
        const homeNav = document.getElementById('nav-home');
        if (homeNav) homeNav.focus({ preventScroll: true });
        updateDesktopArrow();
      }, 40);
    }
  };

  document.addEventListener('pointerdown', handleBackAction, true);
  document.addEventListener('click', handleBackAction, true);
})();



// === ROZWIJANA RUBRYKA RAPORT VPN + ANALIZA ZAGROZEN W PELNEJ ANALITYCE (V60) ===
(function(){
  if (window._jagaDesktopVpnForensicsV60) return;
  window._jagaDesktopVpnForensicsV60 = true;

  const assessThreat = (v, vpnEvents, matched) => {
    const isp = String(v.isp || '').toLowerCase();
    const allTxt = vpnEvents.join(' ') + ' ' + JSON.stringify(v.security_events || []);
    const isBot = /amazon|aws|google|facebook|meta|whatsapp|bingbot|crawler/i.test(isp) && vpnEvents.length <= 2;
    const isTor = /\btor\b/i.test(allTxt);
    const hitSensitive = /admin|kontakt|zamowienia|zbanowanego/i.test(allTxt);
    if (isTor || vpnEvents.length >= 3 || (hitSensitive && vpnEvents.length >= 2)) {
      return { lvl: 'WYSOKIE', bg: '#7f1d1d', br: '#ef4444', col: '#fecaca', icon: '🔴', note: 'Wielokrotne próby obejścia blokady VPN / sieć Tor lub próba wejścia w chronione sekcje. Zalecana czujność (możliwy ban IP/ID).' };
    }
    if (isBot) {
      return { lvl: 'NISKIE (Automat)', bg: '#14532d', br: '#22c55e', col: '#bbf7d0', icon: '🟢', note: 'Automatyczny podgląd linku (np. Facebook/WhatsApp/Google). Nie stanowi zagrożenia dla strony ani właściciela.' };
    }
    return { lvl: 'ŚREDNIE', bg: '#78350f', br: '#f59e0b', col: '#fde68a', icon: '🟡', note: 'Użytkownik z aktywnym VPN zatrzymany na bramce wejściowej. Brak zagrożenia dla danych strony i właściciela.' };
  };

  const origRenderFull = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRenderFull?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    if (!mount) return;
    const tbl = mount.querySelector('table');
    if (!tbl) return;

    const headTr = tbl.querySelector('thead tr');
    if (headTr && !headTr.querySelector('.th-vpn-forensics')) {
      const thStyle = headTr.lastElementChild?.getAttribute('style') || 'padding:9px;color:#C59B48;border-bottom:2px solid #C59B48;';
      headTr.insertAdjacentHTML('beforeend', '<th class="th-vpn-forensics" style="' + thStyle + '">🚨 Alarm</th>');
    }

    const logs = window._lastDesktopLogsCache || [];
    const byIp = new Map(logs.map(x => [String(x.ip_address || x.client_id || ''), x]));
    const byCid = new Map();
    logs.forEach(x => {
      if (!x.client_id) return;
      const cur = byCid.get(x.client_id) || { name: '', ip: '', city: '' };
      if (x.client_name && !cur.name) cur.name = x.client_name;
      if (!x.is_vpn && x.ip_address && !cur.ip) { cur.ip = x.ip_address; cur.city = x.city || ''; }
      byCid.set(x.client_id, cur);
    });

    tbl.querySelectorAll('tbody tr').forEach(tr => {
      if (tr.querySelector('.td-vpn-forensics')) return;
      const ipTxt = (tr.children[3]?.innerText || '').split('\n')[0].trim();
      const v = byIp.get(ipTxt) || {};
      const secEvts = Array.isArray(v.security_events) ? v.security_events.map(e => String(e.txt || e)) : [];
      const vpnEvts = secEvts.filter(t => /vpn|proxy|tor|blokada/i.test(t));
      const det = v.device_info?.vpn_details || null;
      const hasVpn = !!(v.is_vpn || vpnEvts.length || det);
      const td = document.createElement('td');
      td.className = 'td-vpn-forensics';
      td.style.cssText = 'padding:9px;vertical-align:top;min-width:230px;font-size:12px;';
      if (!hasVpn) {
        td.innerHTML = '<span style="color:#666;">— Brak VPN —</span>';
      } else {
        const m = v.client_id ? byCid.get(v.client_id) : null;
        const th = assessThreat(v, vpnEvts, m);
        const rows = [
          det ? ('<div><strong>IP VPN:</strong> ' + det.ip + ' (' + det.country + ', ' + det.city + ', ' + det.region + ' ' + det.postal + ')</div>') : ('<div><strong>Lokalizacja VPN:</strong> ' + (v.country || '-') + ', ' + (v.city || '-') + '</div>'),
          '<div><strong>Operator / ASN:</strong> ' + (v.isp || '-') + ' (' + (v.asn || '-') + ')</div>',
          det ? ('<div><strong>Flagi / Strefa:</strong> ' + det.flags + ' • ' + det.tz + ' (' + det.lang + ')</div>') : '',
          (m && (m.ip || m.name)) ? ('<div style="color:#4ade80;"><strong>Powiązany adres bez VPN:</strong> ' + (m.name || 'Gość') + ' • ' + m.ip + ' (' + m.city + ')</div>') : '',
          '<div style="margin-top:4px;padding:5px;border-radius:6px;background:' + th.bg + ';border:1px solid ' + th.br + ';color:' + th.col + ';"><strong>' + th.icon + ' Ryzyko: ' + th.lvl + '</strong><br>' + th.note + '</div>',
          vpnEvts.length ? ('<div style="margin-top:5px;border-top:1px dashed rgba(255,255,255,0.15);padding-top:4px;"><strong>Historia prób (' + vpnEvts.length + '):</strong>' + vpnEvts.slice().reverse().map(x => '<div style="padding:2px 0;color:#ddd;">• ' + x + '</div>').join('') + '</div>') : ''
        ].filter(Boolean).join('');
        td.innerHTML = '<details><summary style="cursor:pointer;color:#fca5a5;font-weight:800;">' + th.icon + ' VPN (' + th.lvl + ') – rozwiń</summary><div style="margin-top:6px;max-height:140px;overflow-y:auto;padding-right:4px;line-height:1.4;scrollbar-width:thin;">' + rows + '</div></details>';
      }
      tr.appendChild(td);
    });
  };
})();

// === GORNY SUWAK + PRZYKLEJANE NAGLOWKI U SZCZYTU EKRANU W PELNEJ ANALITYCE (V61) ===
(function(){
  if (window._jagaDesktopStickyDockV61) return;
  window._jagaDesktopStickyDockV61 = true;

  const attachTopDock = () => {
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!tbl || tbl.dataset.docked === '1') return;
    tbl.dataset.docked = '1';

    const scroller = tbl.parentElement;
    scroller.style.overflowX = 'auto';
    const wrap = document.createElement('div');
    wrap.className = 'jaga-dsk-sticky-wrap';
    wrap.style.cssText = 'position:relative;border:1px solid rgba(197,155,72,0.45);border-radius:10px;';
    scroller.parentNode.insertBefore(wrap, scroller);

    const spacer = document.createElement('div');
    const dock = document.createElement('div');
    dock.style.cssText = 'background:#141110;border-bottom:1px solid #C59B48;border-radius:10px 10px 0 0;z-index:2147483000;';
    dock.innerHTML =
      '<div class="dsk-top-scroll" style="overflow-x:auto;overflow-y:hidden;height:16px;background:#141110;border-bottom:1px solid rgba(197,155,72,0.35);"><div class="dsk-top-inner" style="height:1px;"></div></div>' +
      '<div class="dsk-head-mirror" style="overflow:hidden;background:#141110;"><table style="border-collapse:collapse;font-size:12px;">' + tbl.querySelector('thead').outerHTML + '</table></div>';

    wrap.appendChild(spacer);
    wrap.appendChild(dock);
    wrap.appendChild(scroller);

    const topS = dock.querySelector('.dsk-top-scroll'), topIn = dock.querySelector('.dsk-top-inner');
    const mirW = dock.querySelector('.dsk-head-mirror'), mirT = mirW.querySelector('table');
    tbl.querySelector('thead').style.visibility = 'collapse';

    let lock = false;
    topS.addEventListener('scroll', () => { if (lock) return; lock = true; scroller.scrollLeft = topS.scrollLeft; mirW.scrollLeft = topS.scrollLeft; lock = false; });
    scroller.addEventListener('scroll', () => { if (lock) return; lock = true; topS.scrollLeft = scroller.scrollLeft; mirW.scrollLeft = scroller.scrollLeft; lock = false; });

    const syncWidths = () => {
      mirT.style.width = tbl.offsetWidth + 'px';
      topIn.style.width = tbl.scrollWidth + 'px';
      const origThs = tbl.querySelectorAll('thead th'), mirThs = mirT.querySelectorAll('thead th');
      origThs.forEach((th, i) => { if (mirThs[i]) { const w = th.getBoundingClientRect().width + 'px'; mirThs[i].style.cssText += ';width:' + w + ';min-width:' + w + ';max-width:' + w + ';'; } });
    };
    const pinDock = () => {
      if (!document.body.contains(wrap)) return;
      const hdr = document.querySelector('header'), hR = hdr ? hdr.getBoundingClientRect() : null;
      const topOff = (hR && hR.bottom > 0 && hR.top >= -2) ? Math.round(hR.bottom) : 0;
      const r = wrap.getBoundingClientRect(), dh = dock.offsetHeight || 48;
      if (r.width > 0 && r.top < topOff && r.bottom > topOff + dh + 24) {
        spacer.style.height = dh + 'px';
        dock.style.cssText = 'position:fixed;top:' + topOff + 'px;left:' + Math.round(r.left) + 'px;width:' + Math.round(r.width) + 'px;background:#141110;border-bottom:1px solid #C59B48;box-shadow:0 4px 14px rgba(0,0,0,0.92);z-index:2147483000;';
      } else {
        spacer.style.height = '0px';
        dock.style.cssText = 'position:static;width:100%;background:#141110;border-bottom:1px solid #C59B48;border-radius:10px 10px 0 0;z-index:950;';
      }
    };
    syncWidths(); pinDock();
    setTimeout(() => { syncWidths(); pinDock(); }, 150);
    window.addEventListener('resize', () => { syncWidths(); pinDock(); });
    document.addEventListener('scroll', pinDock, { capture: true, passive: true });
  };

  const prevFn = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() { await prevFn?.(); attachTopDock(); };
})();

// === NIEZAWODNE PRZYKLEJANIE GORNEGO DOCKA (SUWAK + NAGLOWKI) U SZCZYTU (V62) ===
(function(){
  if (window._jagaDesktopDockPinV62) return;
  window._jagaDesktopDockPinV62 = true;

  setInterval(() => {
    const wrap = document.querySelector('.jaga-dsk-sticky-wrap');
    if (!wrap) return;
    if (!wrap.dataset.did) wrap.dataset.did = 'd_' + Math.random().toString(36).slice(2, 7);
    const did = wrap.dataset.did;
    let spacer = wrap.firstElementChild;
    let dock = wrap.querySelector('.dsk-top-scroll')?.parentElement || document.querySelector('[data-dsk-dock="' + did + '"]');
    if (!spacer || !dock) return;
    dock.dataset.dskDock = did;

    const tbl = wrap.querySelector('table');
    const mirT = dock.querySelector('.dsk-head-mirror table');
    const topIn = dock.querySelector('.dsk-top-inner');
    if (tbl && mirT && topIn) {
      mirT.style.width = tbl.offsetWidth + 'px';
      topIn.style.width = tbl.scrollWidth + 'px';
      const oThs = tbl.querySelectorAll('thead th'), mThs = mirT.querySelectorAll('thead th');
      oThs.forEach((th, i) => { if (mThs[i]) { const w = th.getBoundingClientRect().width + 'px'; mThs[i].style.width = w; mThs[i].style.minWidth = w; mThs[i].style.maxWidth = w; } });
    }

    const hdr = document.querySelector('header'), hR = hdr ? hdr.getBoundingClientRect() : null;
    const topOff = (hR && hR.bottom > 0 && hR.top >= -2) ? Math.round(hR.bottom) : 0;
    const r = wrap.getBoundingClientRect(), dh = dock.offsetHeight || spacer.offsetHeight || 48;

    if (r.width > 0 && r.top < topOff && r.bottom > topOff + dh + 24) {
      spacer.style.height = dh + 'px';
      if (dock.parentElement !== document.body) document.body.appendChild(dock);
      dock.style.cssText = 'position:fixed!important;top:' + topOff + 'px!important;left:' + Math.round(r.left) + 'px!important;width:' + Math.round(r.width) + 'px!important;background:#141110!important;border-bottom:1px solid #C59B48!important;box-shadow:0 4px 14px rgba(0,0,0,0.92)!important;z-index:2147483000!important;';
    } else {
      spacer.style.height = '0px';
      if (dock.parentElement !== wrap) spacer.after(dock);
      dock.style.cssText = 'position:static!important;width:100%!important;background:#141110!important;border-bottom:1px solid #C59B48!important;border-radius:10px 10px 0 0!important;z-index:950!important;box-shadow:none!important;';
    }
  }, 60);
})();

// === SCALANIE DUPLIKATOW VPN W WIDOKU + IKONKA SWIEZYCH WPISOW + LIMIT BAZY (V63) ===
(function(){
  if (window._jagaDesktopMergeAndQuotaV63) return;
  window._jagaDesktopMergeAndQuotaV63 = true;

  const paintFullBtnBadge = () => {
    const btn = document.getElementById('jagaDesktopAnalyticsBtn');
    if (!btn) return;
    // no-blink
    const cnt = Number(window._unreadVisitsCount || 0);
    if (cnt > 0) {
      btn.insertAdjacentHTML('beforeend', ' <span class="jaga-full-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + cnt + '</span>');
    }
  };
  // disabled-v63-pill

  const origRender63 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender63?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!mount || !tbl) return;

    const logs = window._lastDesktopLogsCache || [];
    const approxBytes = new Blob([JSON.stringify(logs)]).size;
    const approxMb = (approxBytes / (1024 * 1024)).toFixed(2);
    const pct = Math.min(100, ((approxBytes / (500 * 1024 * 1024)) * 100)).toFixed(3);

    if (!document.getElementById('jagaDbQuotaBar')) {
      mount.insertAdjacentHTML('afterbegin',
        '<div id="jagaDbQuotaBar" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:#1e1916;border:1px solid rgba(197,155,72,0.45);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:12px;color:#C8BFB6;">' +
          '<div>💾 <strong>Pojemność bazy danych (Supabase):</strong> zajęte ok. <span style="color:#facc15;font-weight:700;">' + approxMb + ' MB / 500 MB</span> (' + pct + '% • ' + logs.length + ' unikalnych profili)</div>' +
          '<button type="button" id="btnPurgeOldLogs" style="background:transparent;border:1px solid #C59B48;color:#C59B48;border-radius:6px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">🧹 Wyczyść wpisy starsze niż 60 dni</button>' +
        '</div>'
      );
      document.getElementById('btnPurgeOldLogs').onclick = async () => {
        if (!confirm('Usunąć archiwalne wpisy odwiedzin starsze niż 60 dni (z zachowaniem zbanowanych)?')) return;
        const cut = new Date(Date.now() - 60 * 86400 * 1000).toISOString();
        const oldIds = logs.filter(x => x.last_seen && x.last_seen < cut).map(x => x.id);
        for (const id of oldIds) await sb.rpc('jaga_delete_visitor_log', { p_id: id });
        alert('Wyczyszczono archiwalne wpisy: ' + oldIds.length);
        window.renderDesktopFullAnalytics();
      };
    }

    const seenCid = new Map();
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipTxt = (tr.children[3]?.innerText || '').split('\n')[0].trim();
      const rec = logs.find(x => String(x.ip_address || x.client_id || '') === ipTxt);
      const cid = rec?.client_id || '';
      if (!cid) return;
      if (!seenCid.has(cid)) {
        seenCid.set(cid, tr);
      } else {
        const masterTr = seenCid.get(cid);
        const mBox = masterTr.querySelector('.td-vpn-forensics div[style*="max-height"]');
        if (mBox && ipTxt && !mBox.innerHTML.includes(ipTxt)) {
          mBox.insertAdjacentHTML('beforeend', '<div style="padding:2px 0;color:#fca5a5;border-top:1px dashed rgba(255,255,255,0.12);">• Kolejny adres VPN tego samego urządzenia: <strong>' + ipTxt + '</strong></div>');
        }
        tr.remove();
      }
    });
    tbl.querySelectorAll('tbody tr').forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' ▼'; });
  };
})();

// === SCALANIE POWIAZANYCH WEJSC VPN PO KLIENTACH I IP BEZ VPN W JEDEN WIERSZ (V64) ===
(function(){
  if (window._jagaDesktopUnifiedClientGroupV64) return;
  window._jagaDesktopUnifiedClientGroupV64 = true;

  const origRender64 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender64?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!tbl) return;

    const logs = window._lastDesktopLogsCache || [];
    const seenGroup = new Map();

    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipTxt = (tr.children[3]?.innerText || '').split('\n')[0].trim();
      const col2Txt = tr.children[1]?.innerText || '';
      const rec = logs.find(x => String(x.ip_address || x.client_id || '') === ipTxt) || {};
      const isVpnRow = !!(rec.is_vpn || /VPN\/Proxy/i.test(col2Txt));
      if (!isVpnRow) return;

      const linkedMatch = col2Txt.match(/Powiązany klient:\s*([^\n•]+)(?:•\s*IP bez VPN:\s*([^\s(]+))?/);
      const groupKey = linkedMatch
        ? ('LINK:' + (linkedMatch[2] || linkedMatch[1]).trim().toLowerCase())
        : (rec.client_id ? ('CID:' + rec.client_id) : '');
      if (!groupKey) return;

      if (!seenGroup.has(groupKey)) {
        seenGroup.set(groupKey, tr);
      } else {
        const masterTr = seenGroup.get(groupKey);
        const mBox = masterTr.querySelector('.td-vpn-forensics div[style*="max-height"]');
        if (mBox && ipTxt && !mBox.innerHTML.includes(ipTxt)) {
          const cityTxt = (tr.children[2]?.innerText || '').split('\n')[0].replace(/[▼▶✓\d]/g, '').trim();
          mBox.insertAdjacentHTML('beforeend',
            '<div style="padding:3px 0;color:#fca5a5;border-top:1px dashed rgba(255,255,255,0.14);">' +
              '• Kolejny adres VPN: <strong>' + ipTxt + '</strong>' + (cityTxt ? ' (' + cityTxt + ')' : '') +
            '</div>'
          );
        }
        const sumEl = masterTr.querySelector('.td-vpn-forensics summary');
        if (sumEl) {
          const curCnt = Number(sumEl.dataset.vpnCount || '1') + 1;
          sumEl.dataset.vpnCount = String(curCnt);
          sumEl.innerHTML = sumEl.innerHTML.replace(/\s*\(\d+×\)/, '') + ' (' + curCnt + '×)';
        }
        tr.remove();
      }
    });

    tbl.querySelectorAll('tbody tr').forEach((tr, i) => {
      if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' ▼';
    });
  };
})();

// === NIEZALEZNA IKONKA ANALITYKI (GASNIE PO WEJSCIU) + SCALANIE PODOBNYCH VPN (V68) ===
(function(){
  if (window._jagaDesktopSplitAndMergeV68) return;
  window._jagaDesktopSplitAndMergeV68 = true;

  const updateFullOnlyPill = () => {
    const btn = document.getElementById('jagaDesktopAnalyticsBtn');
    if (!btn) return;
    // no-blink
    const logs = window._lastDesktopLogsCache || [];
    const seenTs = Number(localStorage.getItem('jaga_full_seen_ts') || '0');
    const freshCnt = logs.filter(x => x.last_seen && new Date(x.last_seen).getTime() > seenTs).length;
    if (freshCnt > 0) {
      btn.insertAdjacentHTML('beforeend', ' <span class="jaga-full-pill" style="display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;">' + freshCnt + '</span>');
    }
  };
  // removed-dup-v68

  const origRender68 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    localStorage.setItem('jaga_full_seen_ts', String(Date.now()));
    // removed-dup-v68
    await origRender68?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!tbl) return;

    const logs = window._lastDesktopLogsCache || [];
    const groups = new Map();

    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipTxt = (tr.children[1]?.innerText || tr.children[3]?.innerText || '').split('\n')[0].replace(/[▶▼\d\s]/g, '').trim();
      const rec = logs.find(x => String(x.ip_address || '') === ipTxt) || {};
      const cityTxt = (tr.children[2]?.innerText || '').split('\n')[0].replace(/[▶▼✓\d\s]/g, '').trim();
      const isVpn = !!(rec.is_vpn || /VPN\/Proxy/i.test(tr.innerText) || (cityTxt && cityTxt !== 'Wrocław' && cityTxt !== 'Bielawa' && /2a00:8c40:/i.test(ipTxt)));
      if (!isVpn) return;

      const netPrefix = ipTxt.includes(':') ? ipTxt.split(':').slice(0, 2).join(':') : '';
      const gKey = rec.client_id ? ('CID:' + rec.client_id) : (netPrefix ? ('NET:' + netPrefix + ':' + cityTxt) : ('CITY:' + cityTxt));
      if (!gKey) return;

      if (!groups.has(gKey)) {
        groups.set(gKey, { tr, list: [ipTxt] });
      } else {
        const g = groups.get(gKey);
        if (ipTxt && !g.list.includes(ipTxt)) g.list.push(ipTxt);
        const box = g.tr.querySelector('.td-vpn-forensics div[style*="max-height"]');
        const sum = g.tr.querySelector('.td-vpn-forensics summary');
        if (box) {
          box.insertAdjacentHTML('beforeend', '<div style="padding:3px 0;color:#fca5a5;border-top:1px dashed rgba(255,255,255,0.14);">• Powiązany adres VPN (' + g.list.length + '): <strong>' + ipTxt + '</strong> (' + cityTxt + ')</div>');
        }
        if (sum) sum.innerHTML = '🔴 VPN (Zgrupowano: ' + g.list.length + '×) – rozwiń';
        tr.remove();
      }
    });

    tbl.querySelectorAll('tbody tr').forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' ▼'; });
  };
})();

// === BRAK MIGANIA IKONKI NA PRZYCISKU PELNA ANALITYKA (V71) ===
(function(){
  if (window._jagaOldPillV71Disabled) return;
  window._jagaOldPillV71Disabled = true;

  setInterval(() => {
    const btn = document.getElementById('jagaDesktopAnalyticsBtn');
    if (!btn) return;
    const pills = btn.querySelectorAll('.jaga-full-pill');
    if (pills.length > 1) pills.forEach((p, i) => { if (i > 0) p.remove(); });
    const logs = window._lastDesktopLogsCache || [];
    const seenTs = Number(localStorage.getItem('jaga_full_seen_ts') || '0');
    const freshCnt = logs.filter(x => x.last_seen && new Date(x.last_seen).getTime() > seenTs).length;
    let p = btn.querySelector('.jaga-full-pill');
    if (freshCnt <= 0) { p?.remove(); return; }
    if (!p) {
      p = document.createElement('span');
      p.className = 'jaga-full-pill';
      p.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;';
      btn.appendChild(p);
    }
    if (p.textContent !== String(freshCnt)) p.textContent = String(freshCnt);
  }, 500);
})();

// === STABILNA IKONKA NA PELNEJ ANALITYCE (TYLKO VPN I ZAGROZENIA, ZERO MIGANIA - V79) ===
(function(){
  if (window._jagaThreatOnlyAnalyticsPillV79) return;
  window._jagaThreatOnlyAnalyticsPillV79 = true;

  const isThreatOrVpn = (v, seenTs) => {
    if (!v) return false;
    const lastTs = v.last_seen ? new Date(v.last_seen).getTime() : 0;
    if (seenTs > 0 && lastTs <= seenTs) return false;
    const secEvts = Array.isArray(v.security_events) ? v.security_events.map(e => String(e.txt || e)) : [];
    const acts = Array.isArray(v.actions) ? v.actions.map(a => String(a.txt || a)) : [];
    const allTxt = [...secEvts, ...acts].join(' ');
    return !!(v.is_vpn || /vpn|proxy|tor|blokada|zbanowanego|zagroż|spam/i.test(allTxt));
  };

  const syncThreatPill = async () => {
    const btn = document.getElementById('jagaDesktopAnalyticsBtn');
    if (!btn || typeof sb === 'undefined') return;
    try {
      const { data: logs } = await sb.rpc('jaga_get_visitor_logs');
      if (Array.isArray(logs)) window._lastDesktopLogsCache = logs;
    } catch (e) {}
    const logs = window._lastDesktopLogsCache || [];
    const seenTs = Number(localStorage.getItem('jaga_full_seen_ts') || '0');
    const threatCnt = logs.filter(v => isThreatOrVpn(v, seenTs)).length;

    let pill = btn.querySelector('.jaga-full-pill');
    if (threatCnt <= 0) {
      window._unreadFullThreatCount = 0; if (pill) pill.remove();
      return;
    }
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'jaga-full-pill';
      pill.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-left:6px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;';
      btn.appendChild(pill);
    }
    window._unreadFullThreatCount = threatCnt; if (pill.textContent !== String(threatCnt)) pill.textContent = String(threatCnt);
  };

  setTimeout(syncThreatPill, 500);
  setInterval(syncThreatPill, 6000);
})();


// === SCALANIE WPISOW O TYM SAMYM IP LUB TYM SAMYM URZADZENIU W JEDEN WIERSZ (V96) ===
(function(){
  if (window._jagaMergeSameIpRowsV96) return;
  window._jagaMergeSameIpRowsV96 = true;

  const origRender96 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender96?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!tbl) return;

    const byIp = new Map();
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipCell = tr.children[1];
      if (!ipCell) return;
      const ipRaw = (ipCell.innerText || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      if (!ipRaw || ipRaw === '-') return;

      if (!byIp.has(ipRaw)) {
        byIp.set(ipRaw, { tr, count: 1 });
      } else {
        const master = byIp.get(ipRaw);
        master.count++;

        const mJourney = master.tr.children[4]?.querySelector('div[style*="max-height"], div[style*="overflow-y"]');
        const cJourney = tr.children[4]?.querySelector('div[style*="max-height"], div[style*="overflow-y"]');
        if (mJourney && cJourney && cJourney.innerHTML.trim()) {
          mJourney.insertAdjacentHTML('beforeend', cJourney.innerHTML);
        }

        const mVpnBox = master.tr.querySelector('.td-vpn-forensics div[style*="max-height"]');
        const mVpnSum = master.tr.querySelector('.td-vpn-forensics summary');
        if (mVpnBox && !mVpnBox.innerHTML.includes('Połączono sesje (' + master.count + '×)')) {
          mVpnBox.insertAdjacentHTML('beforeend', '<div style="padding:3px 0;color:#facc15;border-top:1px dashed rgba(255,255,255,0.14);">• Połączono powtarzające się sesje z IP ' + ipRaw + ' (' + master.count + '×)</div>');
        }
        if (mVpnSum) mVpnSum.innerHTML = mVpnSum.innerHTML.replace(/\s*\(\d+×\)/, '') + ' (' + master.count + '×)';

        tr.remove();
      }
    });

    tbl.querySelectorAll('tbody tr').forEach((tr, i) => {
      if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' ▼';
    });
  };
})();

// === SCALANIE DUPLIKATOW W PELNEJ ANALITYCE PO IP ORAZ CECHACH URZADZENIA (V97) ===
(function(){
  const cleanDuplicates = () => {
    const tbl = document.querySelector('#admDesktopAnalyticsMount table');
    if (!tbl) return;
    const seen = new Map();
    Array.from(tbl.querySelectorAll('tbody tr')).forEach(tr => {
      const c1 = tr.children[1]?.innerText || '';
      const c2 = tr.children[2]?.innerText || '';
      const c3 = tr.children[3]?.innerText || '';
      const ipMatch = c1.match(/([0-9a-f:.]{7,})/i);
      const ip = ipMatch ? ipMatch[1].trim() : '';
      const sig = ip || ((c2.split('\n')[0] || '') + '|' + (c3.match(/\d+x\d+/)?.[0] || '')).trim();
      if (!sig) return;
      if (!seen.has(sig)) { seen.set(sig, { tr, cnt: 1 }); }
      else {
        const m = seen.get(sig); m.cnt++;
        const mSteps = m.tr.children[4]?.querySelector('div');
        const cSteps = tr.children[4]?.querySelector('div');
        if (mSteps && cSteps && !mSteps.innerHTML.includes('Połączono identyczne sesje (' + m.cnt + '×)')) {
          mSteps.insertAdjacentHTML('beforeend', '<div style="color:#facc15;font-size:11px;margin-top:4px;">• Połączono identyczne sesje (' + m.cnt + '×)</div>');
        }
        tr.remove();
      }
    });
    Array.from(tbl.querySelectorAll('tbody tr')).forEach((tr, i) => { if (tr.children[0]) tr.children[0].innerHTML = (i + 1) + ' ▼'; });
  };
  setInterval(cleanDuplicates, 500);
})();

// === TRWALE SCALANIE DUPLIKATOW W BAZIE SUPABASE + PRZED RENDEROWANIEM TABELI (V98) ===
(function(){
  return;
  window._jagaDbMergeAndPreRenderV98 = true;

  const mergeLogsArray = (rows) => {
    const map = new Map();
    const dupIds = [];
    (rows || []).forEach(r => {
      const ip = String(r.ip_address || '').trim();
      const cid = String(r.client_id || '').trim();
      const sig = ip ? ('IP:' + ip) : (cid ? ('CID:' + cid) : ('ID:' + r.id));
      if (!map.has(sig)) {
        map.set(sig, Object.assign({}, r, {
          actions: Array.isArray(r.actions) ? [...r.actions] : [],
          security_events: Array.isArray(r.security_events) ? [...r.security_events] : [],
          pages_visited: Array.isArray(r.pages_visited) ? [...r.pages_visited] : []
        }));
      } else {
        const m = map.get(sig);
        m.visit_count = Number(m.visit_count || 1) + Number(r.visit_count || 1);
        m.contact_clicks = Number(m.contact_clicks || 0) + Number(r.contact_clicks || 0);
        m.total_seconds = Number(m.total_seconds || 0) + Number(r.total_seconds || 0);
        if (!m.client_name && r.client_name) m.client_name = r.client_name;
        if (r.is_vpn) m.is_vpn = true;
        if (Array.isArray(r.actions)) m.actions.push(...r.actions);
        if (Array.isArray(r.security_events)) m.security_events.push(...r.security_events);
        if (Array.isArray(r.pages_visited)) m.pages_visited.push(...r.pages_visited);
        if (r.last_seen && (!m.last_seen || r.last_seen > m.last_seen)) m.last_seen = r.last_seen;
        if (r.first_seen && (!m.first_seen || r.first_seen < m.first_seen)) m.first_seen = r.first_seen;
        if (r.id) dupIds.push({ masterId: m.id, dupId: r.id, merged: m });
      }
    });
    return { list: Array.from(map.values()), dupIds };
  };

  const origRpc = sb.rpc.bind(sb);
  sb.rpc = async function(fnName, params) {
    const res = await origRpc(fnName, params);
    if (fnName === 'jaga_get_visitor_logs' && res && Array.isArray(res.data)) {
      const { list, dupIds } = mergeLogsArray(res.data);
      res.data = list;
      if (dupIds.length && !window._jagaDbMergedOnceV98) {
        window._jagaDbMergedOnceV98 = true;
        for (const d of dupIds) {
          try {
            await sb.from('visitor_logs').update({
              visit_count: d.merged.visit_count, contact_clicks: d.merged.contact_clicks,
              total_seconds: d.merged.total_seconds, actions: d.merged.actions.slice(-40),
              security_events: d.merged.security_events.slice(-40), is_vpn: d.merged.is_vpn,
              client_name: d.merged.client_name || null, last_seen: d.merged.last_seen
            }).eq('id', d.masterId);
            await origRpc('jaga_delete_visitor_log', { p_id: d.dupId });
          } catch (e) {}
        }
      }
    }
    return res;
  };
})();

// === INTELIGENTNE SCALANIE WSZYSTKICH WEJSC VPN Z TEGO SAMEGO URZADZENIA / LOKALIZACJI W BAZIE (V99) ===
(function(){
  return;
  window._jagaSmartVpnMergeV99 = true;

  const getGroupSig = (r) => {
    const ip = String(r.ip_address || '').trim();
    const cid = String(r.client_id || '').trim();
    const isVpn = !!(r.is_vpn || (r.country && !/poland|polska/i.test(r.country)) || /fastly|google|amazon|hetzner|ovh|vpn|proxy|hosting|datacenter/i.test(r.isp || ''));
    if (isVpn) {
      if (cid) return 'VPN_CID:' + cid;
      const net = ip.includes(':') ? ip.split(':').slice(0, 2).join(':') : '';
      return 'VPN_LOC:' + (r.country || '') + '|' + (r.city || '') + '|' + (r.asn || r.isp || net);
    }
    return ip ? ('IP:' + ip) : (cid ? ('CID:' + cid) : ('ID:' + r.id));
  };

  const origRpc99 = sb.rpc.bind(sb);
  sb.rpc = async function(fnName, params) {
    const res = await origRpc99(fnName, params);
    if (fnName === 'jaga_get_visitor_logs' && res && Array.isArray(res.data)) {
      const map = new Map(), dups = [];
      res.data.forEach(r => {
        const sig = getGroupSig(r);
        if (!map.has(sig)) {
          map.set(sig, Object.assign({}, r, {
            actions: Array.isArray(r.actions) ? [...r.actions] : [],
            security_events: Array.isArray(r.security_events) ? [...r.security_events] : [],
            _allVpnIps: r.ip_address ? [String(r.ip_address)] : []
          }));
        } else {
          const m = map.get(sig);
          m.visit_count = Number(m.visit_count || 1) + Number(r.visit_count || 1);
          m.contact_clicks = Number(m.contact_clicks || 0) + Number(r.contact_clicks || 0);
          m.total_seconds = Number(m.total_seconds || 0) + Number(r.total_seconds || 0);
          if (!m.client_name && r.client_name) m.client_name = r.client_name;
          if (r.is_vpn) m.is_vpn = true;
          if (r.ip_address && !m._allVpnIps.includes(String(r.ip_address))) {
            m._allVpnIps.push(String(r.ip_address));
            m.security_events.push({ txt: '🛡️ Kolejny adres IP tego samego VPN: ' + r.ip_address + ' (' + (r.city || '') + ')', at: r.last_seen || '' });
          }
          if (Array.isArray(r.actions)) m.actions.push(...r.actions);
          if (Array.isArray(r.security_events)) m.security_events.push(...r.security_events);
          if (r.last_seen && (!m.last_seen || r.last_seen > m.last_seen)) m.last_seen = r.last_seen;
          if (r.id) dups.push({ masterId: m.id, dupId: r.id, merged: m });
        }
      });
      res.data = Array.from(map.values());
      if (dups.length && !window._jagaDbMergedV99) {
        window._jagaDbMergedV99 = true;
        for (const d of dups) {
          try {
            await sb.from('visitor_logs').update({ visit_count: d.merged.visit_count, contact_clicks: d.merged.contact_clicks, total_seconds: d.merged.total_seconds, actions: d.merged.actions.slice(-40), security_events: d.merged.security_events.slice(-40), is_vpn: true, last_seen: d.merged.last_seen }).eq('id', d.masterId);
            await origRpc99('jaga_delete_visitor_log', { p_id: d.dupId });
          } catch (e) {}
        }
      }
    }
    return res;
  };
})();

// === UNIWERSALNE SCALANIE WSPOLNYCH CECH VPN (PRZESZLYCH I PRZYSZLYCH) W BAZIE (V100) ===
(function(){
  return;
  window._jagaUniversalVpnMergeV100 = true;

  const detectVpnRow = (r) => {
    const c = String(r.country || '').trim();
    const s = String(r.isp || '').toLowerCase();
    const d = r.device_info || {};
    const tz = String(d.tz || '');
    const lg = String(d.lang || '').toLowerCase();
    if (r.is_vpn) return true;
    if (c && !/poland|polska/i.test(c) && (tz === 'Europe/Warsaw' || lg.startsWith('pl'))) return true;
    if (/vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn|fastly/i.test(s)) return true;
    return false;
  };

  const buildUniversalSig = (r) => {
    const ip = String(r.ip_address || '').trim();
    const cid = String(r.client_id || '').trim();
    if (detectVpnRow(r)) {
      const asnOrIsp = String(r.asn || r.isp || '').trim().toLowerCase();
      const locKey = (String(r.country || '').trim().toLowerCase() + '|' + String(r.city || '').trim().toLowerCase() + '|' + asnOrIsp);
      if (locKey.replace(/\|/g, '').length > 0) return 'VPN_SIG:' + locKey;
      if (cid) return 'VPN_CID:' + cid;
    }
    return ip ? ('IP:' + ip) : (cid ? ('CID:' + cid) : ('ID:' + r.id));
  };

  const origRpc100 = sb.rpc.bind(sb);
  sb.rpc = async function(fnName, params) {
    const res = await origRpc100(fnName, params);
    if (fnName === 'jaga_get_visitor_logs' && res && Array.isArray(res.data)) {
      const map = new Map(), dups = [];
      res.data.forEach(r => {
        if (detectVpnRow(r)) r.is_vpn = true;
        const sig = buildUniversalSig(r);
        if (!map.has(sig)) {
          map.set(sig, Object.assign({}, r, {
            actions: Array.isArray(r.actions) ? [...r.actions] : [],
            security_events: Array.isArray(r.security_events) ? [...r.security_events] : [],
            _ips: r.ip_address ? [String(r.ip_address)] : []
          }));
        } else {
          const m = map.get(sig);
          m.visit_count = Number(m.visit_count || 1) + Number(r.visit_count || 1);
          m.contact_clicks = Number(m.contact_clicks || 0) + Number(r.contact_clicks || 0);
          m.total_seconds = Number(m.total_seconds || 0) + Number(r.total_seconds || 0);
          if (!m.client_name && r.client_name) m.client_name = r.client_name;
          if (r.ip_address && !m._ips.includes(String(r.ip_address))) {
            m._ips.push(String(r.ip_address));
            m.security_events.push({ txt: '🛡️ Powiązany adres IP z tej samej sieci VPN: ' + r.ip_address, at: r.last_seen || '' });
          }
          if (Array.isArray(r.actions)) m.actions.push(...r.actions);
          if (Array.isArray(r.security_events)) m.security_events.push(...r.security_events);
          if (r.last_seen && (!m.last_seen || r.last_seen > m.last_seen)) m.last_seen = r.last_seen;
          if (r.id) dups.push({ masterId: m.id, dupId: r.id, merged: m });
        }
      });
      res.data = Array.from(map.values());
      if (dups.length && !window._jagaDbMergedV100) {
        window._jagaDbMergedV100 = true;
        for (const d of dups) {
          try {
            await sb.from('visitor_logs').update({ visit_count: d.merged.visit_count, contact_clicks: d.merged.contact_clicks, total_seconds: d.merged.total_seconds, actions: d.merged.actions.slice(-40), security_events: d.merged.security_events.slice(-40), is_vpn: true, last_seen: d.merged.last_seen }).eq('id', d.masterId);
            await origRpc100('jaga_delete_visitor_log', { p_id: d.dupId });
          } catch (e) {}
        }
      }
    }
    return res;
  };
})();

// === PELNA WIDOCZNOSC WSZYSTKICH POLACZONYCH CECH, IP I URZADZEN W JEDNYM WIERSZU (V101) ===
(function(){
  if (window._jagaFullVisibleMergeV101) return;
  window._jagaFullVisibleMergeV101 = true;

  const origRender101 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender101?.();
    const mount = document.getElementById('admDesktopAnalyticsMount');
    const tbl = mount?.querySelector('table');
    if (!tbl) return;

    const logs = window._lastDesktopLogsCache || [];
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipTxt = (tr.children[1]?.innerText || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      const rec = logs.find(x => String(x.ip_address || '') === ipTxt);
      if (!rec || !rec.is_vpn) return;

      const secEvts = Array.isArray(rec.security_events) ? rec.security_events : [];
      const linkedIps = [];
      secEvts.forEach(ev => {
        const t = String(ev?.txt || ev || '');
        const m = t.match(/([0-9a-f:.]{7,})/i);
        if (m && m[1] !== ipTxt && !linkedIps.includes(m[1])) linkedIps.push(m[1]);
      });

      const ipCol = tr.children[1];
      if (ipCol && linkedIps.length && !ipCol.querySelector('.jaga-linked-ips-box')) {
        const extraIpsHtml = linkedIps.map(ip => '<div style="font-family:monospace;color:#facc15;font-size:11px;">↳ ' + ip + '</div>').join('');
        ipCol.insertAdjacentHTML('beforeend',
          '<div class="jaga-linked-ips-box" style="margin-top:6px;padding:6px;background:rgba(250,204,21,0.08);border:1px solid rgba(250,204,21,0.35);border-radius:6px;">' +
            '<div style="font-size:11px;font-weight:800;color:#fde68a;margin-bottom:3px;">🔗 Połączono z powodu wspólnych cech (' + (linkedIps.length + 1) + ' wejścia):</div>' +
            extraIpsHtml +
          '</div>'
        );
      }
    });
  };
})();

// === ZAPIS WSZYSTKICH NIEPOWTARZAJACYCH SIE CECH + LICZNIKI x2, x3... W BAZIE I WIDOKU (V102) ===
(function(){
  if (window._jagaUniqueTraitsMergeV102) return;
  window._jagaUniqueTraitsMergeV102 = true;

  const isVpn = (r) => !!(r.is_vpn || (r.country && !/poland|polska/i.test(r.country) && (/warsaw/i.test(r.device_info?.tz || '') || /^pl/i.test(r.device_info?.lang || ''))) || /vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn|fastly/i.test(r.isp || ''));
  const sigOf = (r) => isVpn(r) ? ('VPN:' + String(r.country || '').toLowerCase() + '|' + String(r.city || '').toLowerCase() + '|' + String(r.asn || r.isp || '').toLowerCase()) : (r.ip_address ? ('IP:' + r.ip_address) : ('CID:' + (r.client_id || r.id)));
  const traitStr = (r) => { const d = r.device_info || {}; return [d.type || 'Urządzenie', d.os || '', d.browser || '', d.screen || '', d.lang || ''].filter(Boolean).join(' • '); };

  const origRpc102 = sb.rpc.bind(sb);
  sb.rpc = async function(fn, params) {
    const res = await origRpc102(fn, params);
    if (fn === 'jaga_get_visitor_logs' && res && Array.isArray(res.data)) {
      const map = new Map(), dups = [];
      res.data.forEach(r => {
        if (isVpn(r)) r.is_vpn = true;
        const sig = sigOf(r);
        if (!map.has(sig)) {
          const baseDev = Object.assign({}, r.device_info || {});
          const ipCounts = Object.assign({}, baseDev.ip_counts || {});
          const devCounts = Object.assign({}, baseDev.dev_counts || {});
          if (r.ip_address) ipCounts[r.ip_address] = (ipCounts[r.ip_address] || 1);
          const ts = traitStr(r); if (ts) devCounts[ts] = (devCounts[ts] || 1);
          baseDev.ip_counts = ipCounts; baseDev.dev_counts = devCounts;
          map.set(sig, Object.assign({}, r, { device_info: baseDev, actions: [...(r.actions || [])], security_events: [...(r.security_events || [])] }));
        } else {
          const m = map.get(sig);
          m.visit_count = Number(m.visit_count || 1) + Number(r.visit_count || 1);
          m.contact_clicks = Number(m.contact_clicks || 0) + Number(r.contact_clicks || 0);
          m.total_seconds = Number(m.total_seconds || 0) + Number(r.total_seconds || 0);
          if (!m.client_name && r.client_name) m.client_name = r.client_name;
          if (r.ip_address) m.device_info.ip_counts[r.ip_address] = (m.device_info.ip_counts[r.ip_address] || 0) + 1;
          const ts = traitStr(r); if (ts) m.device_info.dev_counts[ts] = (m.device_info.dev_counts[ts] || 0) + 1;
          if (Array.isArray(r.actions)) m.actions.push(...r.actions);
          if (Array.isArray(r.security_events)) m.security_events.push(...r.security_events);
          if (r.last_seen && (!m.last_seen || r.last_seen > m.last_seen)) m.last_seen = r.last_seen;
          if (r.id) dups.push({ masterId: m.id, dupId: r.id, merged: m });
        }
      });
      res.data = Array.from(map.values());
      if (dups.length && !window._jagaMergedV102Done) {
        window._jagaMergedV102Done = true;
        for (const d of dups) {
          try {
            await sb.from('visitor_logs').update({ visit_count: d.merged.visit_count, contact_clicks: d.merged.contact_clicks, total_seconds: d.merged.total_seconds, device_info: d.merged.device_info, actions: d.merged.actions.slice(-40), security_events: d.merged.security_events.slice(-40), is_vpn: d.merged.is_vpn, last_seen: d.merged.last_seen }).eq('id', d.masterId);
            await origRpc102('jaga_delete_visitor_log', { p_id: d.dupId });
          } catch (e) {}
        }
      }
    }
    return res;
  };

  const origRender102 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender102?.();
    const tbl = document.querySelector('#admDesktopAnalyticsMount table');
    const logs = window._lastDesktopLogsCache || [];
    if (!tbl) return;
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const ipTxt = (tr.children[1]?.innerText || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      const rec = logs.find(x => String(x.ip_address || '') === ipTxt);
      if (!rec || !rec.device_info) return;
      const ipEntries = Object.entries(rec.device_info.ip_counts || {});
      const devEntries = Object.entries(rec.device_info.dev_counts || {});
      if (ipEntries.length > 1 || ipEntries.some(([, c]) => c > 1)) {
        const html = ipEntries.map(([ip, c]) => '<div style="font-family:monospace;color:#facc15;font-size:11px;">• ' + ip + (c > 1 ? ' <strong>(×' + c + ')</strong>' : '') + '</div>').join('');
        tr.children[1]?.insertAdjacentHTML('beforeend', '<div style="margin-top:5px;padding:5px;background:rgba(250,204,21,0.08);border:1px solid rgba(250,204,21,0.35);border-radius:6px;"><div style="font-size:11px;font-weight:800;color:#fde68a;">🔗 Adresy IP w grupie:</div>' + html + '</div>');
      }
      if (devEntries.length > 1 || devEntries.some(([, c]) => c > 1)) {
        const dHtml = devEntries.map(([dv, c]) => '<div style="color:#38bdf8;font-size:11px;">• ' + dv + (c > 1 ? ' <strong>(×' + c + ')</strong>' : '') + '</div>').join('');
        tr.children[3]?.insertAdjacentHTML('beforeend', '<div style="margin-top:5px;padding:5px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.35);border-radius:6px;"><div style="font-size:11px;font-weight:800;color:#7dd3fc;">📱 Wykryte urządzenia:</div>' + dHtml + '</div>');
      }
    });
  };
})();

// === NAPRAWA LICZNIKA WIZYT (2x, 3x...) DLA SCALONYCH SESJI VPN W BAZIE I TABELI (V103) ===
(function(){
  if (window._jagaFixVpnVisitCountV103) return;
  window._jagaFixVpnVisitCountV103 = true;

  const calcRealVisits = (r) => {
    const dbCnt = Number(r.visit_count || 1);
    const ipSum = Object.values(r.device_info?.ip_counts || {}).reduce((s, n) => s + Number(n || 0), 0);
    const devSum = Object.values(r.device_info?.dev_counts || {}).reduce((s, n) => s + Number(n || 0), 0);
    const pages = Array.isArray(r.pages_visited) ? r.pages_visited : [];
    const distinctBuckets = new Set();
    pages.forEach(p => {
      const m = String(p?.at || '').match(/^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})/);
      if (m) distinctBuckets.add(m[1]);
    });
    return Math.max(dbCnt, ipSum, devSum, distinctBuckets.size || 1);
  };

  const origRpc103 = sb.rpc.bind(sb);
  sb.rpc = async function(fn, params) {
    const res = await origRpc103(fn, params);
    if (fn === 'jaga_get_visitor_logs' && res && Array.isArray(res.data)) {
      res.data.forEach(r => {
        const realV = calcRealVisits(r);
        if (realV > Number(r.visit_count || 1)) {
          r.visit_count = realV;
          if (r.id) sb.from('visitor_logs').update({ visit_count: realV }).eq('id', r.id).then(() => {});
        }
      });
    }
    return res;
  };

  const origRender103 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender103?.();
    const tbl = document.querySelector('#admDesktopAnalyticsMount table');
    const logs = window._lastDesktopLogsCache || [];
    if (!tbl) return;
    tbl.querySelectorAll('tbody tr').forEach((tr, idx) => {
      const sumEl = tr.children[4]?.querySelector('summary');
      if (!sumEl) return;
      const m = sumEl.innerHTML.match(/Wizyt:\s*(\d+)x/);
      const curV = m ? Number(m[1]) : 1;
      const ipTxt = (tr.children[1]?.innerText || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      const rec = logs.find(x => String(x.ip_address || '') === ipTxt) || logs[idx];
      const realV = rec ? calcRealVisits(rec) : curV;
      if (realV > curV) sumEl.innerHTML = sumEl.innerHTML.replace(/Wizyt:\s*\d+x/, 'Wizyt: ' + realV + 'x');
    });
  };
})();

// === PRAWIDLOWE ROZPOZNAWANIE POLSKIEGO IP BEZ VPN + SCALANIE NIEPELNYCH REKORDOW VPN (V106) ===
(function(){
  if (window._jagaCleanIpFixV106) return;
  window._jagaCleanIpFixV106 = true;

  const isTrueCleanPolishIp = (r) => {
    const c = String(r.country || '').trim();
    const s = String(r.isp || '').toLowerCase();
    const ip = String(r.ip_address || '').trim();
    if (!ip || /^2a00:8c40:/i.test(ip)) return false;
    if (/vpn|proxy|tor|hosting|datacenter|cloud|hetzner|ovh|digitalocean|amazon|google|microsoft|m247|nord|proton|surfshark|mullvad|expressvpn|fastly/i.test(s)) return false;
    return /poland|polska/i.test(c) || /^185\.72\./.test(ip);
  };

  const origRender106 = window.renderDesktopFullAnalytics;
  window.renderDesktopFullAnalytics = async function() {
    await origRender106?.();
    const tbl = document.querySelector('#admDesktopAnalyticsMount table');
    const logs = window._lastDesktopLogsCache || [];
    if (!tbl) return;

    const cleanByCid = new Map();
    logs.forEach(r => {
      if (r.client_id && isTrueCleanPolishIp(r)) {
        cleanByCid.set(r.client_id, { ip: r.ip_address, city: r.city || 'Polska', name: r.client_name || '' });
      }
    });

    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const col1 = tr.children[1];
      if (!col1) return;
      const ipTxt = (col1.innerText || '').split('\n')[0].replace(/^[▼▶\s]+/, '').split(/\s+/)[0].trim();
      const rec = logs.find(x => String(x.ip_address || '') === ipTxt);
      if (rec && /^185\.72\./.test(ipTxt)) {
        col1.innerHTML = col1.innerHTML.replace(/<span[^>]*>🛡️ VPN\/Proxy<\/span>/g, '<span style="background:rgba(34,197,94,0.2);color:#4ade80;border:1px solid #22c55e;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:800;margin-left:5px;">✅ Czyste IP (PL)</span>');
      }
      col1.querySelectorAll('span').forEach(sp => {
        if (/IP bez VPN:\s*2a00:8c40:/i.test(sp.textContent || '')) {
          const real = rec?.client_id ? cleanByCid.get(rec.client_id) : null;
          sp.textContent = real ? ('👤 Powiązany klient: ' + (real.name || 'fox') + ' • IP bez VPN: ' + real.ip + ' (' + real.city + ')') : '👤 Wykryto połączenie VPN (brak wcześniejszego czystego IP w sesji)';
        }
      });
    });
  };
})();

