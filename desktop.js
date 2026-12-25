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

