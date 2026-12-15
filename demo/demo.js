import { createSpillNav } from '../index.js';

const previewArea = document.querySelector('#preview-area');
const preview = document.querySelector('#preview');
const widthControl = document.querySelector('#preview-width');
const widthOutput = document.querySelector('#width-output');
const presets = [...document.querySelectorAll('[data-width]')];
const nav = preview.querySelector('[data-spillnav]');
const primary = nav.querySelector('[data-spillnav-primary]');
const more = nav.querySelector('[data-spillnav-more]');
const overflow = nav.querySelector('[data-spillnav-overflow]');
const layoutStatus = document.querySelector('#layout-status');
const links = [...primary.querySelectorAll('a')];
const pages = [...document.querySelectorAll('[data-preview-page]')];
const presetWidths = { narrow: 264, medium: 440, wide: 740 };
let selectedPreset = 'medium';
let requestedWidth = presetWidths.medium;

function updatePreviewWidth() {
  const maximum = Math.min(presetWidths.wide, previewArea.clientWidth);
  if (!maximum) return;

  const minimum = Math.min(240, maximum);
  const width = Math.max(minimum, Math.min(requestedWidth, maximum));
  preview.style.inlineSize = `${width}px`;
  widthControl.min = String(minimum);
  widthControl.max = String(maximum);
  widthControl.value = String(width);
  widthControl.disabled = minimum === maximum;
  widthControl.setAttribute('aria-valuetext', `${width} pixels`);
  widthOutput.value = `${width} px`;

  for (const button of presets) {
    button.setAttribute('aria-pressed', String(button.dataset.width === selectedPreset));
  }
}

function updateLayoutStatus() {
  const visibleCount = primary.children.length;
  const overflowCount = overflow.children.length;
  const status = overflowCount ? `${visibleCount} visible · ${overflowCount} in More` : `All ${visibleCount} links visible`;
  if (layoutStatus.textContent !== status) layoutStatus.textContent = status;
}

function showPage(hash) {
  const selected = pages.find((page) => `#${page.id}` === hash);
  if (!selected) return;

  for (const page of pages) page.hidden = page !== selected;
  for (const link of links) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

widthControl.addEventListener('input', () => {
  requestedWidth = widthControl.valueAsNumber;
  selectedPreset = null;
  updatePreviewWidth();
});

for (const button of presets) {
  button.addEventListener('click', () => {
    selectedPreset = button.dataset.width;
    requestedWidth = presetWidths[selectedPreset];
    updatePreviewWidth();
  });
}

updatePreviewWidth();
new ResizeObserver(updatePreviewWidth).observe(previewArea);
createSpillNav(nav);
updateLayoutStatus();
new MutationObserver(updateLayoutStatus).observe(nav, { childList: true, subtree: true });

showPage(pages.some((page) => `#${page.id}` === location.hash) ? location.hash : '#overview');
window.addEventListener('hashchange', () => showPage(location.hash));

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!links.includes(link) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  showPage(link.hash);
  history.replaceState(null, '', link.hash);

  if (more.open && more.contains(link)) {
    more.open = false;
    more.querySelector('summary').focus({ preventScroll: true });
  }
});

const copyButton = document.querySelector('#copy-command');
const copyStatus = document.querySelector('#copy-status');
const installCommand = document.querySelector('#install-command');
let copyReset;

copyButton.addEventListener('click', async () => {
  clearTimeout(copyReset);
  try {
    await navigator.clipboard.writeText(installCommand.textContent);
    copyButton.textContent = 'Copied';
    copyStatus.textContent = 'Install command copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(installCommand);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = 'Selected';
    copyStatus.textContent = 'Install command selected. Use your keyboard to copy it.';
  }

  copyReset = setTimeout(() => {
    copyButton.textContent = 'Copy';
    copyStatus.textContent = '';
  }, 2200);
});
