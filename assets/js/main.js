/* Progressive enhancement only: all academic content is already in index.html. */
(() => {
  'use strict';
  const root = document.documentElement;
  const filters = [...document.querySelectorAll('[data-filter]')];
  const papers = [...document.querySelectorAll('.publication')];
  const count = document.getElementById('publication-count');
  const showAll = document.getElementById('show-all-publications');

  function setFilter(value) {
    if (!['selected', 'all'].includes(value)) return;
    let visible = 0;
    for (const paper of papers) {
      const included = value === 'all' || paper.dataset.selected === 'true';
      paper.hidden = !included;
      if (included) visible += 1;
    }
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === value));
    }
    if (count) count.textContent = value === 'selected'
      ? `${visible} selected works · manuscripts and publications`
      : `${visible} works · full publication list`;
    if (showAll) showAll.hidden = value === 'all';
  }
  for (const button of filters) button.addEventListener('click', () => setFilter(button.dataset.filter));
  if (showAll) showAll.addEventListener('click', () => {
    setFilter('all');
    const firstExtra = papers.find(paper => paper.dataset.selected !== 'true');
    if (firstExtra) {
      firstExtra.tabIndex = -1;
      firstExtra.focus({preventScroll: true});
      firstExtra.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
  });
  setFilter('selected');

  // Use initials rather than a broken-image icon when the old-site photo is unavailable.
  const photo = document.getElementById('profile-image');
  if (photo) {
    const handleError = () => { photo.hidden = true; photo.closest('.profile-photo')?.setAttribute('aria-label', 'Rui Yang — profile photo unavailable'); };
    photo.addEventListener('error', handleError);
    if (photo.complete && photo.naturalWidth === 0) handleError();
  }

  const themeButton = document.getElementById('theme-toggle');
  function updateThemeLabel() {
    const isDark = root.dataset.theme === 'dark';
    themeButton?.setAttribute('aria-pressed', String(isDark));
    themeButton?.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  if (themeButton) themeButton.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('rui-yang-theme', next); } catch (_) { /* Storage can be blocked. */ }
    updateThemeLabel();
  });
  updateThemeLabel();

  // Highlight the last section that has crossed the top reading boundary.
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  let framePending = false;
  function updateNavigation() {
    framePending = false;
    let active = sections[0]?.id;
    for (const section of sections) if (section.getBoundingClientRect().top <= 155) active = section.id;
    for (const link of navLinks) {
      if (link.getAttribute('href') === `#${active}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', () => {
    if (!framePending) { framePending = true; requestAnimationFrame(updateNavigation); }
  }, {passive: true});
  updateNavigation();
})();

/* Paper figures only. Failure never triggers a generated replacement. */
(() => {
  'use strict';
  const links = [...document.querySelectorAll('[data-paper-figure]')];
  const hideFailedFigure = (img) => {
    const figure = img.closest('.paper-media');
    const article = img.closest('.publication');
    if (figure) figure.hidden = true;
    if (article) { article.classList.remove('has-figure'); article.classList.add('no-figure'); }
  };
  for (const link of links) {
    const img = link.querySelector('img');
    if (!img) continue;
    img.addEventListener('error', () => hideFailedFigure(img));
    if (img.complete && img.naturalWidth === 0) hideFailedFigure(img);
  }
  if (!links.length || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'figure-dialog';
  dialog.setAttribute('aria-labelledby', 'figure-dialog-title');
  dialog.innerHTML = '<div class="figure-dialog-header"><h2 id="figure-dialog-title"></h2><button type="button" class="figure-close">Close</button></div><img class="figure-dialog-image" alt=""><p class="figure-error" hidden>The image could not be loaded. Open the paper to view the original figure.</p><div class="figure-dialog-footer"><a class="figure-source" target="_blank" rel="noopener noreferrer">View in paper ↗</a><a class="figure-original" target="_blank" rel="noopener noreferrer">Open original image ↗</a></div>';
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const image = dialog.querySelector('img');
  const error = dialog.querySelector('.figure-error');
  const source = dialog.querySelector('.figure-source');
  const original = dialog.querySelector('.figure-original');
  let opener = null;
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { image.hidden = true; error.hidden = false; });
  image.addEventListener('load', () => { image.hidden = false; error.hidden = true; });
  for (const link of links) link.addEventListener('click', (event) => {
    // Preserve modified-click behavior and the no-JS direct-image link.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    opener = link;
    title.textContent = link.getAttribute('aria-label').replace(/^Enlarge /, '');
    image.alt = link.querySelector('img').alt;
    image.hidden = false;
    error.hidden = true;
    image.src = link.href;
    source.href = link.dataset.source;
    source.textContent = link.dataset.sourceLabel === 'Project' ? 'View project ↗' : 'View in paper ↗';
    original.href = link.href;
    dialog.showModal();
  });
  dialog.querySelector('.figure-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));
})();
