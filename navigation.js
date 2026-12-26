(() => {
  const printButton = document.querySelector('.print-cv');
  if (printButton && typeof window.print === 'function') {
    printButton.addEventListener('click', () => window.print());
    printButton.hidden = false;
  }

  const root = document.documentElement;
  const canObserveSections = 'IntersectionObserver' in window;
  const links = [...document.querySelectorAll('.top-nav a, .index nav a')];
  const sections = [...document.querySelectorAll('.resume-section, .contact-section')];
  const header = document.querySelector('.site-header');
  const menuToggle = header?.querySelector('.menu-toggle');
  const index = document.querySelector('.index');
  const footer = document.querySelector('footer');
  // A reduced template can keep its native links without this enhancement.
  if (!header || !index || !footer || sections.length === 0) return;
  let observer;
  let readingLine = 0;
  let observedHeight = 0;
  let currentSection;
  let requestedSection = location.hash.slice(1);
  let atBottom = false;
  let updatePending = false;
  let layoutPending = false;

  // Keep the original in-page index when the native popover is unavailable.
  const canToggleMenu = menuToggle?.popoverTargetElement === index;
  if (canToggleMenu) {
    const closeMenu = () => {
      if (index.matches(':popover-open')) index.hidePopover();
    };
    index.addEventListener('toggle', () => {
      const open = index.matches(':popover-open');
      menuToggle.setAttribute('aria-expanded', String(open));
      if (open) {
        const current = index.querySelector('[aria-current]');
        index.scrollTop = current
          ? current.offsetTop - (index.clientHeight - current.offsetHeight) / 2
          : 0;
      }
    });
    index.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('focusin', (event) => {
      if (event.target !== menuToggle && !index.contains(event.target)) closeMenu();
    });
    window.addEventListener('hashchange', closeMenu);
    window.addEventListener('pagehide', closeMenu);
  }

  function syncMenu() {
    if (!canToggleMenu) return;
    const compact = getComputedStyle(menuToggle).getPropertyValue('--compact-nav').trim() === '1';
    if (compact === index.hasAttribute('popover')) return;
    if (compact) {
      const hadFocus = index.contains(document.activeElement);
      index.popover = 'auto';
      menuToggle.hidden = false;
      if (hadFocus) menuToggle.focus({ preventScroll: true });
    } else {
      const hadFocus =
        document.activeElement === menuToggle || index.contains(document.activeElement);
      index.removeAttribute('popover');
      menuToggle.hidden = true;
      if (hadFocus) header.querySelector('.contact-link')?.focus({ preventScroll: true });
    }
  }

  function scheduleUpdate(measureLayout = false) {
    layoutPending = layoutPending || measureLayout;
    if (updatePending) return;
    updatePending = true;
    requestAnimationFrame(() => {
      updatePending = false;
      const needsLayout = layoutPending;
      layoutPending = false;
      if (needsLayout) syncHeaderOffset();
      else updateCurrentSection();
    });
  }
  const requestLayoutUpdate = () => scheduleUpdate(true);
  const requestSectionUpdate = () => scheduleUpdate();

  function updateCurrentSection() {
    const reachedBottom = footer.getBoundingClientRect().bottom <= window.innerHeight + 1;
    // Leaving the bottom releases the selection, even if the URL keeps its fragment.
    if (atBottom && !reachedBottom) requestedSection = null;
    atBottom = reachedBottom;
    let current = null;
    let targetAtLimit = null;
    for (const section of sections) {
      const top = section.getBoundingClientRect().top;
      if (top <= readingLine + 1) current = section.id;
      // Several anchors can share the last scroll position on a tall screen.
      if (section.id === requestedSection && top >= readingLine - 1) targetAtLimit = section.id;
    }
    if (atBottom) current = targetAtLimit || sections[sections.length - 1].id;
    if (current === currentSection) return;
    currentSection = current;
    for (const link of links) {
      if (link.hash === `#${current}`) {
        if (link.getAttribute('aria-current') !== 'location')
          link.setAttribute('aria-current', 'location');
      } else if (link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    }
  }

  function syncHeaderOffset() {
    syncMenu();
    const fontSize = parseFloat(getComputedStyle(root).fontSize);
    const gap = (Number.isFinite(fontSize) ? fontSize : 16) * 1.25;
    // The measured height already includes the safe-area padding.
    const offset = header.getBoundingClientRect().height + gap;
    const cssOffset = `${offset}px`;
    if (root.style.getPropertyValue('--header-offset') !== cssOffset) {
      root.style.setProperty('--header-offset', cssOffset);
    }
    const indexPosition =
      index.getBoundingClientRect().height + offset <= window.innerHeight ? 'sticky' : 'static';
    if (index.style.getPropertyValue('--index-position') !== indexPosition) {
      index.style.setProperty('--index-position', indexPosition);
    }
    if (!canObserveSections) return;

    const viewportHeight = Math.max(1, window.innerHeight);
    const nextReadingLine = Math.max(0, Math.min(offset, viewportHeight - 1));
    if (observer && readingLine === nextReadingLine && observedHeight === viewportHeight) {
      updateCurrentSection();
      return;
    }
    const nextObserver = new IntersectionObserver(requestSectionUpdate, {
      rootMargin: `-${nextReadingLine}px 0px -${viewportHeight - nextReadingLine - 1}px 0px`,
      threshold: 0
    });
    sections.forEach((section) => nextObserver.observe(section));
    observer?.disconnect();
    observer = nextObserver;
    readingLine = nextReadingLine;
    observedHeight = viewportHeight;
    updateCurrentSection();
  }

  if (canObserveSections) {
    // Match the 1px rounding tolerance used by the bottom-of-page check.
    new IntersectionObserver(requestSectionUpdate, {
      rootMargin: '0px 0px 1px 0px',
      threshold: 1
    }).observe(footer);
    const onFragmentNavigation = () => {
      requestedSection = location.hash.slice(1);
      requestSectionUpdate();
    };
    window.addEventListener('hashchange', onFragmentNavigation);
    // Re-activating the same fragment can dispatch popstate without hashchange.
    window.addEventListener('popstate', onFragmentNavigation);
  }
  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(requestLayoutUpdate);
    resizeObserver.observe(header);
    resizeObserver.observe(index);
    resizeObserver.observe(root);
  }
  if ('fonts' in document) {
    document.fonts.ready.then(requestLayoutUpdate);
    document.fonts.addEventListener('loadingdone', requestLayoutUpdate);
  }
  window.addEventListener('resize', requestLayoutUpdate);
  window.addEventListener('pageshow', requestLayoutUpdate);
  syncHeaderOffset();
})();
