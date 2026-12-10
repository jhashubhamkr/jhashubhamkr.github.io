(() => {
  'use strict';

  const main = document.getElementById('mainContainer');
  const sections = [...main.querySelectorAll('.page-section')];
  const menu = [...document.querySelectorAll('[data-section]')];
  const menuViewport = document.querySelector('.menu-container');
  const previous = document.querySelector('.up-arrow');
  const next = document.querySelector('.down-arrow');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => reducedMotion.matches ? 'instant' : 'smooth';
  let activeIndex = -1;
  let scrollFrame = 0;

  // Reuse the desktop social links as a compact, non-modal drawer below 1100px.
  const sidebar = document.querySelector('aside.right');
  const socialToggle = document.querySelector('.social-toggle');
  const socialLinks = document.getElementById('social-links');
  const compactNavigation = window.matchMedia('(max-width: 1100px)');

  function setSocialOpen(open, restoreFocus = false) {
    const expanded = compactNavigation.matches && open;
    sidebar.classList.toggle('social-open', expanded);
    socialToggle.setAttribute('aria-expanded', String(expanded));
    socialToggle.setAttribute('aria-label', expanded ? 'Close social links' : 'Open social links');
    socialLinks.inert = compactNavigation.matches && !expanded;
    if (socialLinks.inert) socialLinks.setAttribute('aria-hidden', 'true');
    else socialLinks.removeAttribute('aria-hidden');
    if (restoreFocus && compactNavigation.matches) socialToggle.focus({ preventScroll: true });
  }

  socialToggle.addEventListener('click', event => {
    const open = socialToggle.getAttribute('aria-expanded') !== 'true';
    setSocialOpen(open);
    if (open && event.detail === 0) socialLinks.querySelector('a').focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('social-open')) {
      event.preventDefault();
      setSocialOpen(false, true);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!socialLinks.contains(event.target) && !socialToggle.contains(event.target)) setSocialOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!socialLinks.contains(event.target) && !socialToggle.contains(event.target)) setSocialOpen(false);
  });
  socialLinks.addEventListener('click', event => {
    if (event.target.closest('a')) setSocialOpen(false, true);
  });
  compactNavigation.addEventListener('change', () => {
    const focusedLink = socialLinks.contains(document.activeElement);
    const focusedToggle = document.activeElement === socialToggle;
    setSocialOpen(false);
    if (compactNavigation.matches && focusedLink) socialToggle.focus({ preventScroll: true });
    else if (!compactNavigation.matches && focusedToggle) socialLinks.querySelector('a').focus({ preventScroll: true });
  });
  setSocialOpen(false);

  function revealActiveNav({ instant = false } = {}) {
    if (!compactNavigation.matches || activeIndex < 0) return;
    const link = menu.find(item => item.dataset.section === sections[activeIndex].id);
    const viewport = menuViewport.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    const inset = 12;
    let adjustment = 0;
    if (item.left < viewport.left + inset) adjustment = item.left - viewport.left - inset;
    else if (item.right > viewport.right - inset) adjustment = item.right - viewport.right + inset;
    if (Math.abs(adjustment) < 1) return;
    // Scroll only the menu, so revealing its active item cannot move the page.
    const maximum = menuViewport.scrollWidth - menuViewport.clientWidth;
    const left = Math.max(0, Math.min(maximum, menuViewport.scrollLeft + adjustment));
    menuViewport.scrollTo({ left, behavior: instant ? 'instant' : behavior() });
  }

  function setActive(index) {
    const changed = activeIndex !== index;
    activeIndex = index;
    menu.forEach(link => {
      const active = link.dataset.section === sections[index].id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    previous.disabled = index === 0;
    next.disabled = index === sections.length - 1;
    if (changed) revealActiveNav();
  }

  function updateActive() {
    scrollFrame = 0;
    const viewport = main.getBoundingClientRect();
    const marker = viewport.top + Math.min(viewport.height * .3, 180);
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= marker) index = i;
    });
    // At the bottom, even a short final section becomes the active destination.
    if (main.scrollTop + main.clientHeight >= main.scrollHeight - 2) {
      index = sections.length - 1;
    }
    setActive(index);
  }

  function navigate(id, { record = true, focus = false, instant = false } = {}) {
    const section = sections.find(item => item.id === id);
    if (!section) return;
    if (record && location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    if (focus) {
      const heading = section.querySelector('h1, h2');
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    // A scroll event only updates the menu. It never starts another scroll.
    main.scrollTo({ top: section.offsetTop, behavior: instant ? 'instant' : behavior() });
    setActive(sections.indexOf(section));
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const id = link.hash.slice(1);
      if (!sections.some(section => section.id === id)) return;
      event.preventDefault();
      navigate(id, { focus: event.detail === 0 });
    });
  });
  previous.addEventListener('click', () => {
    if (activeIndex > 0) navigate(sections[activeIndex - 1].id);
  });
  next.addEventListener('click', () => {
    if (activeIndex < sections.length - 1) navigate(sections[activeIndex + 1].id);
  });
  main.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateActive);
  }, { passive: true });
  window.addEventListener('popstate', () => navigate(location.hash.slice(1) || 'home', { record: false }));
  window.addEventListener('hashchange', () => navigate(location.hash.slice(1) || 'home', { record: false }));

  // Keep the original entrance and skill-bar animations without hiding content
  // from people whose browser cannot run the enhancement.
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('scroll-in');
      else entry.target.classList.remove('scroll-in');
    });
  }, { root: main, rootMargin: '0px 0px -8% 0px', threshold: 0 });
  document.body.classList.add('motion-ready');
  sections.forEach(section => observer.observe(section));

  const galleries = [...document.querySelectorAll('.image-cards-container')].map(gallery => {
    const section = gallery.closest('section');
    const cards = [...gallery.querySelectorAll('.image-card')];
    const back = section.querySelector('.previous-btn');
    const forward = section.querySelector('.next-btn');
    back.setAttribute('aria-label', `Previous ${section.id} card`);
    forward.setAttribute('aria-label', `Next ${section.id} card`);

    const positions = () => cards.map(card => card.offsetLeft - cards[0].offsetLeft);
    const update = () => {
      const end = gallery.scrollWidth - gallery.clientWidth;
      back.disabled = gallery.scrollLeft <= 2;
      forward.disabled = gallery.scrollLeft >= end - 2;
    };
    const move = direction => {
      const left = gallery.scrollLeft;
      const stops = positions();
      const destination = direction > 0
        ? stops.find(stop => stop > left + 3) ?? gallery.scrollWidth
        : stops.findLast(stop => stop < left - 3) ?? 0;
      gallery.scrollTo({ left: destination, behavior: behavior() });
    };
    back.addEventListener('click', () => move(-1));
    forward.addEventListener('click', () => move(1));
    gallery.addEventListener('scroll', update, { passive: true });
    gallery.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') move(-1);
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'Home') gallery.scrollTo({ left: 0, behavior: behavior() });
      if (event.key === 'End') gallery.scrollTo({ left: gallery.scrollWidth, behavior: behavior() });
    });
    return { update };
  });

  const dialog = document.getElementById('skills-modal');
  const titlebar = dialog.querySelector('.retro-modal-titlebar');
  const opener = document.querySelector('[data-target="skills-modal"]');
  let drag = null;
  let returnFocus = null;
  const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

  function placeDialog(center = false) {
    if (!dialog.open) return;
    const width = dialog.offsetWidth;
    const height = dialog.offsetHeight;
    const x = center ? (innerWidth - width) / 2 : parseFloat(dialog.style.left);
    const y = center ? Math.min(160, (innerHeight - height) / 2) : parseFloat(dialog.style.top);
    dialog.style.left = `${clamp(x || 0, 12, innerWidth - width - 12)}px`;
    dialog.style.top = `${clamp(y || 0, 12, innerHeight - height - 12)}px`;
  }

  opener.addEventListener('click', () => {
    returnFocus = opener;
    dialog.showModal();
    placeDialog(true);
    dialog.querySelector('.retro-modal-content').scrollTop = 0;
    dialog.querySelector('.retro-modal-close').focus({ preventScroll: true });
  });
  const closeButton = dialog.querySelector('.retro-modal-close');
  closeButton.addEventListener('click', () => dialog.close());
  // A touch drag can suppress the following compatibility click. Handle a
  // completed tap directly as well, while keeping click/keyboard activation.
  closeButton.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const rect = closeButton.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) return;
    event.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    drag = null;
    returnFocus?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  titlebar.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || event.button !== 0) return;
    const rect = dialog.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    titlebar.setPointerCapture(event.pointerId);
  });
  titlebar.addEventListener('pointermove', event => {
    if (!drag) return;
    dialog.style.left = `${clamp(event.clientX - drag.x, 12, innerWidth - dialog.offsetWidth - 12)}px`;
    dialog.style.top = `${clamp(event.clientY - drag.y, 12, innerHeight - dialog.offsetHeight - 12)}px`;
  });
  titlebar.addEventListener('lostpointercapture', () => { drag = null; });
  titlebar.addEventListener('pointerup', () => { drag = null; });
  titlebar.addEventListener('pointercancel', () => { drag = null; });

  // Real offsets and ResizeObserver support content that grows past one screen,
  // resized windows, rotation, and fonts that finish loading after first paint.
  const resize = new ResizeObserver(() => {
    galleries.forEach(gallery => gallery.update());
    placeDialog();
    updateActive();
    revealActiveNav({ instant: true });
  });
  resize.observe(main);
  resize.observe(menuViewport);
  sections.forEach(section => resize.observe(section));
  galleries.forEach(gallery => gallery.update());
  navigate(location.hash.slice(1) || 'home', { record: false, instant: true });
  document.fonts.ready.then(() => {
    if (location.hash) navigate(location.hash.slice(1), { record: false, instant: true });
    revealActiveNav({ instant: true });
  });
})();
