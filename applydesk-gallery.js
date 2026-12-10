(() => {
  const links = Array.from(document.querySelectorAll('a[data-applydesk-image]'));
  const viewer = document.querySelector('.applydesk-viewer');
  if (!links.length || !viewer || typeof viewer.showModal !== 'function') return;
  const image = viewer.querySelector('.applydesk-viewer-stage img');
  const caption = viewer.querySelector('.applydesk-viewer-caption');
  const close = viewer.querySelector('.applydesk-viewer-close');
  let selected = 0;
  let opener = null;
  let backdropDown = false;
  function show(index) {
    selected = (index + links.length) % links.length;
    const link = links[selected];
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    caption.textContent = `${link.dataset.caption} · ${selected + 1} / ${links.length}`;
  }
  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || viewer.open) return;
      event.preventDefault();
      opener = link;
      show(index);
      viewer.showModal();
      document.documentElement.classList.add('applydesk-viewer-active');
      close.focus({preventScroll: true});
    });
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('applydesk-viewer-active');
    if (opener?.isConnected) opener.focus({preventScroll: true});
    opener = null;
    backdropDown = false;
  });
  viewer.addEventListener('pointerdown', event => { backdropDown = event.target === viewer; });
  viewer.addEventListener('click', event => {
    if (event.target === viewer && backdropDown) viewer.close();
    backdropDown = false;
  });
  viewer.querySelectorAll('button[data-applydesk-step]').forEach(button => {
    button.addEventListener('click', () => show(selected + Number(button.dataset.applydeskStep)));
  });
  viewer.addEventListener('keydown', event => {
    if (!viewer.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(selected + (event.key === 'ArrowLeft' ? -1 : 1));
  });
})();
