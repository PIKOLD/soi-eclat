(() => {
  'use strict';
  const book = document.getElementById('care-directory');
  if (!book) return;
  const rail = book.querySelector('.care-rail');
  const tabs = [...rail.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (!panels.every(Boolean)) return;

  function show(index) {
    tabs.forEach((tab, n) => {
      const selected = index === n;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      panels[n].hidden = !selected;
    });
  }

  function choose(index) {
    show(index);
    // Preserve the index when returning from an article. Only the generic view
    // goes into the fragment, never the selected symptom or any visitor data.
    if (tabs[index].hash !== location.hash) {
      try { history.replaceState(history.state, '', tabs[index].hash); } catch {}
    }
  }

  function fromHash(event) {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    if (index >= 0) {
      // An in-page link may point at a hidden panel the browser cannot scroll to.
      const wasHidden = panels[index].hidden;
      show(index);
      if (wasHidden && event?.type === 'hashchange') book.scrollIntoView({ block: 'start' });
    } else if (!book.hasAttribute('data-ready') || location.hash === '#care-directory') {
      show(0);
    }
  }

  rail.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      choose(index);
    });
    tab.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const vertical = getComputedStyle(rail).flexDirection === 'column';
      const next = { ArrowLeft: (index+tabs.length-1)%tabs.length,
        ArrowRight: (index+1)%tabs.length, Home: 0, End: tabs.length-1, ' ': index,
        ArrowUp: vertical ? (index+tabs.length-1)%tabs.length : undefined,
        ArrowDown: vertical ? (index+1)%tabs.length : undefined }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      choose(next);
      tabs[next].focus({ preventScroll: true });
    });
  });
  fromHash();
  book.setAttribute('data-ready', '');
  rail.hidden = false;
  addEventListener('hashchange', fromHash);
  addEventListener('pageshow', fromHash);
})();
