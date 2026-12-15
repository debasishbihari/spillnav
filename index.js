const controllers = new WeakMap();
const focusable = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function countFitting(primary, items, rtl) {
  const bounds = primary.getBoundingClientRect();
  let count = 0;

  for (const item of items) {
    const rect = item.getBoundingClientRect();
    if (rtl ? rect.left < bounds.left : rect.right > bounds.right) break;
    count += 1;
  }

  return count;
}

export function createSpillNav(root) {
  const existing = controllers.get(root);
  if (existing) return existing;

  if (!root?.matches?.('[data-spillnav]')) {
    throw new TypeError('Spillnav requires a root element with data-spillnav.');
  }

  const primary = root.querySelector(':scope > ul[data-spillnav-primary]');
  const more = root.querySelector(':scope > details[data-spillnav-more]');
  const summary = more?.querySelector(':scope > summary:first-child');
  const overflow = more?.querySelector(':scope > ul[data-spillnav-overflow]');
  if (!primary || !summary || !overflow || overflow.children.length > 0) {
    throw new TypeError('Spillnav requires a primary list and a More details element with a summary and an empty overflow list.');
  }

  const document = root.ownerDocument;
  const view = document.defaultView;
  if (typeof view?.ResizeObserver !== 'function') {
    throw new TypeError('Spillnav requires a browser with ResizeObserver.');
  }

  const initialHidden = more.getAttribute('hidden');
  const initialOpen = more.open;
  let destroyed = false;
  let lastWidth;
  let frame = null;

  function restoreFocus(focused, firstOverflow) {
    if (!root.contains(focused)) return;

    let target = focused;
    if (more.hidden && more.contains(focused)) {
      target = firstOverflow?.querySelector(focusable) ?? primary.querySelector(focusable);
    } else if (overflow.contains(focused)) {
      more.open = true;
    }

    if (target !== document.activeElement) target?.focus({ preventScroll: true });
  }

  function refresh() {
    if (destroyed || root.getBoundingClientRect().width === 0) return;

    const focused = document.activeElement;
    const firstOverflow = overflow.firstElementChild;
    if (firstOverflow) primary.append(...overflow.children);
    const items = [...primary.children];
    const rtl = view.getComputedStyle(primary).direction === 'rtl';

    more.hidden = true;
    if (countFitting(primary, items, rtl) < items.length) {
      more.hidden = false;
      const count = countFitting(primary, items, rtl);
      overflow.append(...items.slice(count));
    } else {
      more.open = false;
    }

    restoreFocus(focused, firstOverflow);
  }

  function scheduleRefresh() {
    if (frame !== null) return;
    frame = view.requestAnimationFrame(() => {
      frame = null;
      refresh();
    });
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !more.open) return;
    event.preventDefault();
    more.open = false;
    summary.focus({ preventScroll: true });
  }

  function onPointerDown(event) {
    if (more.open && !event.composedPath().includes(more)) more.open = false;
  }

  const observer = new view.ResizeObserver(([entry]) => {
    const { width } = entry.contentRect;
    if (width === lastWidth) return;
    lastWidth = width;
    scheduleRefresh();
  });

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    observer.disconnect();
    if (frame !== null) view.cancelAnimationFrame(frame);
    document.fonts?.removeEventListener('loadingdone', scheduleRefresh);
    document.removeEventListener('pointerdown', onPointerDown);
    more.removeEventListener('keydown', onKeyDown);

    const focused = document.activeElement;
    const firstOverflow = overflow.firstElementChild;
    if (firstOverflow) primary.append(...overflow.children);
    if (initialHidden === null) more.removeAttribute('hidden');
    else more.setAttribute('hidden', initialHidden);
    more.open = initialOpen;
    root.removeAttribute('data-spillnav-ready');
    restoreFocus(focused, firstOverflow);
    controllers.delete(root);
  }

  root.setAttribute('data-spillnav-ready', '');
  refresh();
  observer.observe(root);
  document.fonts?.addEventListener('loadingdone', scheduleRefresh);
  document.addEventListener('pointerdown', onPointerDown);
  more.addEventListener('keydown', onKeyDown);

  const controller = { refresh, destroy };
  controllers.set(root, controller);
  return controller;
}
