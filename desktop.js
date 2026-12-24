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
    btn.textContent = '← Wróć';
    if (btn.parentElement !== document.body) document.body.appendChild(btn);
    btn.style.cssText = 'display:inline-flex!important;position:fixed!important;top:86px!important;left:24px!important;z-index:1100!important;visibility:visible!important;opacity:1!important;';
  };

  window.addEventListener('DOMContentLoaded', () => {
    window.cleanHeaderAndLayout();
    window.syncTopBackButton();
  });
  window.addEventListener('resize', window.cleanHeaderAndLayout);
})();
