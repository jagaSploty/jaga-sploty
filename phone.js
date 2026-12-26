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

  const isSingleLineInput = (el) => {
    if (!el || !el.matches) return false;
    if (el.id === 'admEmail' || el.id === 'admPass' || el.id === 'photoSearchInput') return false;
    return el.matches('input[type="text"], input[type="email"], input[type="tel"], input[type="search"], input:not([type])');
  };

  const isAnyTextField = (el) => {
    if (!el || !el.matches) return false;
    return el.matches('input[type="text"], input[type="email"], input[type="password"], input[type="tel"], input[type="search"], input:not([type]), textarea');
  };

  function jagaBlur(el) {
    const target = el || document.activeElement;
    if (target && typeof target.blur === 'function') target.blur();
  }

  // Ochrona przed opuszczeniem strony przez gest Wstecz na Honor Magic6 Lite przy otwartej klawiaturze
  document.addEventListener('focusin', function(e) {
    const el = e.target;
    if (!isAnyTextField(el)) return;
    if (isSingleLineInput(el)) {
      el.setAttribute('enterkeyhint', 'done');
    }
    try {
      if (!history.state || !history.state.jagaKbd) {
        history.pushState({ ...(history.state || {}), jagaKbd: true }, '', location.href);
      }
    } catch (err) {}
  }, true);

  document.addEventListener('focusout', function(e) {
    const el = e.target;
    if (!isAnyTextField(el)) return;
    setTimeout(() => {
      const act = document.activeElement;
      if (!isAnyTextField(act) && history.state && history.state.jagaKbd) {
        try { history.back(); } catch (err) {}
      }
    }, 120);
  }, true);

  window.addEventListener('popstate', function(e) {
    const act = document.activeElement;
    if (isAnyTextField(act)) {
      e.stopImmediatePropagation();
      jagaBlur(act);
    }
  }, true);

  // Obsluga przycisku OK / Gotowe (keydown + beforeinput) dla pol jednoliniowych
  document.addEventListener('keydown', function(e) {
    const el = e.target;
    if (!isSingleLineInput(el)) return;
    if ((e.key === 'Enter' || e.keyCode === 13 || e.which === 13) && !e.isComposing) {
      e.preventDefault();
      jagaBlur(el);
    }
  }, true);

  document.addEventListener('beforeinput', function(e) {
    const el = e.target;
    if (!isSingleLineInput(el)) return;
    if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') {
      e.preventDefault();
      jagaBlur(el);
    }
  }, true);

  // Zamkniecie klawiatury po dotknieciu poza polem tekstowym
  document.addEventListener('pointerdown', function(e) {
    const el = document.activeElement;
    if (!el?.matches?.('input, textarea')) return;
    if (e.target.closest?.('input, textarea, select, label')) return;
    jagaBlur(el);
  }, true);
})();
