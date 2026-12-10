(() => {
  const tabs = [...document.querySelectorAll('.desk-choices [data-case]')];
  if (!tabs.length) return;
  const panels = tabs.map(tab => document.getElementById('desk-' + tab.dataset.case));
  if (panels.some(panel => !panel)) return;
  tabs[0].parentElement.setAttribute('role', 'tablist');
  function select(index, focus) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, i) => {
    tab.id = 'select-' + tab.dataset.case;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      select(i, true);
    });
    tab.addEventListener('keydown', event => {
      const byKey = { ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(byKey, event.key)) return;
      event.preventDefault();
      select(byKey[event.key], true);
    });
  });
  select(0, false);
})();
