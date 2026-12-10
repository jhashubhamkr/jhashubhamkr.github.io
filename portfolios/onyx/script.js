(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const themeButton = document.querySelector('.theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = document.querySelector('.primary-nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const sections = navLinks.map(link => document.querySelector(link.hash));
  let activeId = '';
  let scrollFrame = 0;

  function updateThemeControls() {
    const light = root.dataset.theme === 'light';
    const action = `Switch to ${light ? 'dark' : 'light'} theme`;
    themeButton.setAttribute('aria-label', action);
    themeButton.title = action;
    themeMeta.content = light ? '#f7f7f3' : '#111315';
  }

  themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('onyx-theme', root.dataset.theme); } catch {}
    updateThemeControls();
  });
  updateThemeControls();

  function revealActiveNav(instant = false) {
    const link = navLinks.find(item => item.hash === `#${activeId}`);
    if (!link || nav.scrollWidth <= nav.clientWidth + 1) return;
    const viewport = nav.getBoundingClientRect();
    const rect = link.getBoundingClientRect();
    let delta = 0;
    if (rect.left < viewport.left + 2) delta = rect.left - viewport.left - 2;
    else if (rect.right > viewport.right - 2) delta = rect.right - viewport.right + 2;
    if (Math.abs(delta) < 1) return;
    nav.scrollTo({ left: nav.scrollLeft + delta, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function updateScroll() {
    scrollFrame = 0;
    const marker = scrollY + header.offsetHeight + 80;
    let current = '';
    sections.forEach(section => {
      if (section.offsetTop <= marker) current = section.id;
    });
    const maximum = root.scrollHeight - innerHeight;
    if (maximum > 0 && scrollY >= maximum - 2) current = 'contact';
    header.classList.toggle('scrolled', scrollY > 12);
    root.style.setProperty('--reading-progress', maximum > 0 ? String(Math.min(1, Math.max(0, scrollY / maximum))) : '0');
    if (current === activeId) return;
    activeId = current;
    navLinks.forEach(link => {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    revealActiveNav();
  }

  addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }, { passive: true });
  const resizeObserver = new ResizeObserver(() => {
    updateScroll();
    revealActiveNav(true);
  });
  resizeObserver.observe(nav);
  resizeObserver.observe(document.body);
  updateScroll();

  if ('IntersectionObserver' in window) {
    document.body.classList.add('enhanced');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .08, rootMargin: '0px 0px -20px 0px' });
    document.querySelectorAll('[data-reveal]').forEach(element => revealObserver.observe(element));
  }

  const preview = document.querySelector('.project-preview');
  const previewImage = preview.querySelector('.preview-image');
  const previewTitle = document.getElementById('preview-title');
  const closePreview = preview.querySelector('.close-preview');
  let previewOpener = null;

  document.querySelectorAll('[data-preview]').forEach(button => {
    button.addEventListener('click', () => {
      const card = button.closest('.project-card');
      const image = button.querySelector('img');
      previewOpener = button;
      previewTitle.textContent = card.querySelector('h3').textContent;
      previewImage.src = image.src;
      previewImage.alt = image.alt;
      document.body.classList.add('preview-open');
      preview.showModal();
      closePreview.focus({ preventScroll: true });
    });
  });
  closePreview.addEventListener('click', () => preview.close());
  preview.addEventListener('close', () => {
    document.body.classList.remove('preview-open');
    previewOpener?.focus({ preventScroll: true });
  });
  preview.addEventListener('click', event => {
    if (event.target !== preview) return;
    const rect = preview.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) preview.close();
  });

  const copyButton = document.querySelector('.copy-email');
  const copyStatus = document.querySelector('.copy-status');
  let copyTimer = 0;
  copyButton.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText('sj.html@gmail.com');
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = 'You can select and copy the email address above.';
    }
    copyTimer = setTimeout(() => { copyStatus.textContent = ''; }, 4000);
  });

  document.getElementById('year').textContent = String(new Date().getFullYear());
  document.fonts.ready.then(() => {
    updateScroll();
    revealActiveNav(true);
  });
})();
