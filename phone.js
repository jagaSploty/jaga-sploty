// === JAGA-STUDIO SPLOTÓW – DEDYKOWANY MODUŁ TELEFONU (html.is-phone) ===
(function(){
  if (!document.documentElement.classList.contains('is-phone')) return;
  if (window._jagaPhoneModuleLoaded) return;
  window._jagaPhoneModuleLoaded = true;

  window.cleanHeaderAndLayout = function() {
    const navList = document.querySelector('header .nav-links');
    if (!navList) return;
    const admBtn = document.getElementById('nav-admin');
    const admLi = admBtn ? admBtn.closest('li') : null;
    const isAdminVisible = document.documentElement.classList.contains('jaga-adm-ok') || !!window._jagaAdminUnlockedInTab;

    if (admLi) admLi.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');
    if (admBtn) admBtn.style.setProperty('display', isAdminVisible ? 'flex' : 'none', 'important');

    const albLi = document.getElementById('nav-album')?.closest('li');
    navList.style.cssText = 'display:grid!important;grid-template-columns:' + (isAdminVisible ? '1fr 1fr' : '1fr') + '!important;gap:8px!important;width:100%!important;';
    if (albLi) {
      albLi.style.setProperty('display', 'flex', 'important');
      albLi.style.setProperty('width', '100%', 'important');
      albLi.style.setProperty('grid-column', isAdminVisible ? 'auto' : '1 / -1', 'important');
    }
  };

  window.syncTopBackButton = function() {
    const btn = document.getElementById('btnBackTop');
    if (btn) btn.style.setProperty('display', 'none', 'important');
  };

  window.addEventListener('DOMContentLoaded', window.cleanHeaderAndLayout);
  window.addEventListener('resize', window.cleanHeaderAndLayout);

  function jagaBlur(el) {
    if (el && typeof el.blur === 'function') el.blur();
  }

  document.addEventListener('focusin', function(e) {
    const el = e.target;
    if (el?.matches?.('input[type="text"],input[type="email"],input:not([type])')) {
      el.setAttribute('enterkeyhint', 'done');
    }
  }, true);

  document.addEventListener('keydown', function(e) {
    const el = e.target;
    if (e.key === 'Enter' && !e.isComposing && el?.matches?.('input[type="text"],input[type="email"],input:not([type])')) {
      jagaBlur(el);
    }
  }, true);

  document.addEventListener('pointerdown', function(e) {
    const el = document.activeElement;
    if (!el?.matches?.('input,textarea')) return;
    if (e.target.closest?.('input,textarea,select,label')) return;
    jagaBlur(el);
  }, true);
})();
