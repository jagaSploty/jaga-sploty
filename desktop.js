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

    navList.style.cssText = 'display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;gap:15px!important;width:auto!important;';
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
    btn.title = 'Wróć na stronę główną';
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="display:block;"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>';
    if (btn.parentElement !== document.body) document.body.appendChild(btn);
    btn.style.cssText = 'display:inline-flex!important;align-items:center!important;justify-content:center!important;position:fixed!important;top:82px!important;left:4px!important;padding:5px 6px!important;min-width:auto!important;background:rgba(20,17,16,0.92)!important;border:1.5px solid #facc15!important;border-radius:8px!important;z-index:1100!important;visibility:visible!important;opacity:1!important;cursor:pointer!important;box-shadow:0 4px 12px rgba(0,0,0,0.6)!important;';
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

    const all = logs || [], now = Date.now(), dayMs = 86400000;
    let dVisits = 0, wVisits = 0, mVisits = 0, yVisits = 0, newIps = 0, returningIps = 0;
    const ipBrowsers = new Map(), hoursCount = new Array(24).fill(0), tabCounts = new Map();
    let secEventsCount = 0;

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
        ? pages.map(p => '<div style="padding:2px 0;border-bottom:1px dashed rgba(255,255,255,0.08);"><span style="color:#C59B48;">' + escHtml(p.at || '') + '</span> – ' + escHtml(p.page || '') + '</div>').join('')
        : '<em>Brak zarejestrowanej ścieżki</em>';
      const sec = Number(v.active_seconds || 0);
      const tStr = sec < 60 ? (sec + ' sek.') : (Math.round(sec / 60) + ' min');
      const vpnTag = v.is_vpn ? '<span style="background:#991b1b;color:#fecaca;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;margin-left:4px;">VPN/Proxy</span>' : '';
      const lpNum = i + 1;

      const ipCell = '<details style="cursor:pointer;"><summary style="color:#facc15;font-family:monospace;font-weight:700;">' + escHtml(v.ip_address || '-') + vpnTag + '</summary>' +
        '<div style="margin-top:4px;color:#bbb;font-size:11px;">Operator: ' + escHtml(v.isp || 'Nieznany') + '<br>ASN: ' + escHtml(v.asn || '-') + '</div></details>';

      const geoCell = '<details style="cursor:pointer;"><summary style="color:#F9F6F0;font-weight:700;">' + escHtml(v.city || '-') + ' (' + escHtml(v.country || '-') + ')</summary>' +
        '<div style="margin-top:4px;color:#C8BFB6;font-size:11px;">Woj./Region: ' + escHtml(v.region || '-') + '<br>Kod pocztowy: ' + escHtml(v.postal_code || '-') + '</div></details>';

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
          kpi('Dziś / Tydzień', dVisits + ' / ' + wVisits, 'Miesiąc: ' + mVisits + ' • Rok: ' + yVisits) +
          kpi('Unikalne IP', all.length, 'Nowe: ' + newIps + ' • Powracające: ' + returningIps) +
          kpi('Wiele przeglądarek / IP', multiBr, 'Współdzielone lub różne urządzenia') +
          kpi('Bezpieczeństwo i Bany', banCnt, 'Spam: ' + spamCnt + ' • Zdarzeń: ' + secEventsCount) +
        '</div>' +
        '<div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;margin-bottom:16px;">' +
          '<div style="background:#141110;border:1px solid rgba(197,155,72,0.35);border-radius:10px;padding:12px;"><div style="font-size:12px;color:#C59B48;font-weight:700;margin-bottom:8px;">⏰ Godziny największej aktywności (00–23)</div><div style="display:flex;gap:3px;align-items:flex-end;">' + hoursHtml + '</div></div>' +
          '<div style="background:#141110;border:1px solid rgba(197,155,72,0.35);border-radius:10px;padding:12px;"><div style="font-size:12px;color:#C59B48;font-weight:700;margin-bottom:8px;">🧭 Najczęstsze zakładki</div>' + tabsHtml + '</div>' +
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



