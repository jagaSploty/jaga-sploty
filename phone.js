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

  const isSingle = (el) => el?.matches?.('input[type="text"],input[type="email"],input[type="tel"],input:not([type])') && el.id !== 'admEmail' && el.id !== 'admPass' && el.id !== 'photoSearchInput';
  document.addEventListener('focusin', (e) => { if (isSingle(e.target)) e.target.setAttribute('enterkeyhint', 'done'); }, true);
  document.addEventListener('keydown', (e) => { if (isSingle(e.target) && (e.key === 'Enter' || e.keyCode === 13) && !e.isComposing) { e.preventDefault(); e.target.blur(); } }, true);
  document.addEventListener('pointerdown', (e) => {
    const el = document.activeElement;
    if (el?.matches?.('input,textarea') && !e.target.closest?.('input,textarea,select,label,button')) el.blur();
  }, true);
  const initPhoneSearchDrawer = () => {
    const page = document.getElementById('page-album');
    const inp = page?.querySelector('#photoSearchInput');
    if (!inp) return;
    const bar = inp.closest('.album-search-bar') || inp.parentElement;
    if (!bar) return;
    let act = document.getElementById('jagaPhoneSearchActions');
    if (!act) {
      act = document.createElement('div');
      act.id = 'jagaPhoneSearchActions';
      act.innerHTML = '<button type="button" id="jagaPhoneBtnSearch">🔍 Szukaj</button><button type="button" id="jagaPhoneBtnClear">✕ Wyczyść</button>';
      bar.appendChild(act);
      document.getElementById('jagaPhoneBtnSearch').onclick = () => { window.executePhotoSearch?.(); };
      document.getElementById('jagaPhoneBtnClear').onclick = () => {
        inp.value = '';
        window.activeSearchQuery = '';
        try { if (typeof activeSearchQuery !== 'undefined') activeSearchQuery = ''; } catch (e) {}
        act.classList.remove('is-open');
        window.renderAlbum?.();
      };
    }
    const syncAct = () => {
      const hasVal = String(inp.value || '').trim().length > 0;
      act.classList.toggle('is-open', hasVal);
      act.style.setProperty('height', hasVal ? '46px' : '0px', 'important');
      act.style.setProperty('opacity', hasVal ? '1' : '0', 'important');
      act.style.setProperty('transform', hasVal ? 'translateY(0)' : 'translateY(-100%)', 'important');
      act.style.setProperty('margin-top', hasVal ? '6px' : '0px', 'important');
      act.style.setProperty('pointer-events', hasVal ? 'auto' : 'none', 'important');
    };
    if (!inp.dataset.v700Hook) {
      inp.dataset.v700Hook = '1';
      ['input', 'keyup', 'change', 'focus'].forEach(ev => inp.addEventListener(ev, syncAct));
    }
    syncAct();
  };
  new MutationObserver(initPhoneSearchDrawer).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('DOMContentLoaded', initPhoneSearchDrawer);
  setTimeout(initPhoneSearchDrawer, 300);
})();