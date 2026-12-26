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

  // Zamykanie klawiatury ekranowej (Android / iOS) po kliknięciu Gotowe/Enter lub po zapisie
  const closeMobileKeyboard = (el) => {
    const target = el || document.activeElement;
    if (target && typeof target.blur === 'function') target.blur();
    if (window.visualViewport) window.scrollTo(window.scrollX, window.scrollY);
  };

  document.addEventListener('keydown', function(e) {
    if ((e.key === 'Enter' || e.keyCode === 13) && !e.shiftKey && e.target && e.target.matches('input, textarea')) {
      e.preventDefault();
      closeMobileKeyboard(e.target);
    }
  }, true);

  document.addEventListener('beforeinput', function(e) {
    if (e.inputType === 'insertLineBreak' && e.target && e.target.matches('input, textarea')) {
      e.preventDefault();
      closeMobileKeyboard(e.target);
    }
  }, true);

  document.addEventListener('click', function(e) {
    if (e.target.closest('#btnSendReview, #btnUpload, button[onclick*="save"], button[onclick*="editPhotoDesc"]')) {
      setTimeout(() => closeMobileKeyboard(), 50);
    }
  }, true);
})();
