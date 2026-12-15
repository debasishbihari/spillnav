const fixtures = document.querySelector('#fixtures');
const labels = ['One', 'Two', 'Three', 'Four', 'Five'];

function makeFixture({ width = 420, direction = 'ltr', hidden = false } = {}) {
  const wrapper = document.createElement('div');
  wrapper.className = 'fixture';
  wrapper.style.inlineSize = `${width}px`;
  wrapper.dir = direction;
  wrapper.hidden = hidden;
  wrapper.innerHTML = `
    <nav aria-label="Fixture links" data-spillnav>
      <ul data-spillnav-primary>${labels.map((label) => `
        <li><a href="#${label.toLowerCase()}">${label}</a></li>`).join('')}
      </ul>
      <details data-spillnav-more hidden>
        <summary>More</summary>
        <ul data-spillnav-overflow></ul>
      </details>
    </nav>`;
  fixtures.append(wrapper);

  const nav = wrapper.querySelector('nav');
  const primary = nav.querySelector('[data-spillnav-primary]');
  const more = nav.querySelector('[data-spillnav-more]');
  const overflow = nav.querySelector('[data-spillnav-overflow]');
  const summary = more.querySelector('summary');
  const items = [...primary.children];

  return { wrapper, nav, primary, more, overflow, summary, items };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertOrder({ primary, overflow, items, more }, visible) {
  const visibleItems = [...primary.children];
  const overflowItems = [...overflow.children];
  assert(visibleItems.length === visible, `Expected ${visible} primary links, found ${visibleItems.length}`);
  assert(overflowItems.length === items.length - visible, 'Unexpected number of overflow links');
  assert([...visibleItems, ...overflowItems].every((item, index) => item === items[index]),
    'Links changed order or were replaced');
  assert(more.hidden === (visible === items.length), 'More visibility disagrees with the number of overflow links');
}

async function waitFor(condition, message) {
  const deadline = performance.now() + 2000;
  while (!condition()) {
    assert(performance.now() < deadline, message);
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
}

const checks = [
  ['Fits every link at the exact full width', { width: 390 }, (fixture, controller) => {
    assertOrder(fixture, 5);
    fixture.wrapper.style.inlineSize = '389px';
    controller.refresh();
    assertOrder(fixture, 4);
  }],
  ['Observes a resize in both directions', {}, async (fixture) => {
    assertOrder(fixture, 5);
    fixture.wrapper.style.inlineSize = '210px';
    await waitFor(() => fixture.primary.children.length === 2, 'Shrinking did not move links to More');
    assertOrder(fixture, 2);

    fixture.wrapper.style.inlineSize = '85px';
    await waitFor(() => fixture.primary.children.length === 0, 'A narrow navigation should move every link');
    assertOrder(fixture, 0);

    fixture.wrapper.style.inlineSize = '420px';
    await waitFor(() => fixture.primary.children.length === 5, 'Growing did not restore links');
    assertOrder(fixture, 5);
  }],
  ['Preserves link listeners and closes More with Escape', {}, (fixture, controller) => {
    const overflowLink = fixture.items[2].firstElementChild;
    let activations = 0;
    overflowLink.addEventListener('click', (event) => {
      event.preventDefault();
      activations += 1;
    });

    fixture.wrapper.style.inlineSize = '210px';
    controller.refresh();
    assertOrder(fixture, 2);

    fixture.summary.click();
    assert(fixture.more.open, 'Activating the summary did not open More');
    overflowLink.focus();
    overflowLink.click();
    assert(activations === 1, 'The overflow link did not receive its click listener');
    overflowLink.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert(!fixture.more.open, 'Escape did not close More');
    assert(document.activeElement === fixture.summary, 'Escape did not return focus to More');
  }],
  ['Keeps focus usable while links move', {}, (fixture, controller) => {
    const link = fixture.items[2].firstElementChild;
    link.focus();
    fixture.wrapper.style.inlineSize = '210px';
    controller.refresh();
    assert(fixture.more.open && document.activeElement === link, 'A link lost focus when moved into More');

    fixture.wrapper.style.inlineSize = '420px';
    controller.refresh();
    assert(fixture.more.hidden && document.activeElement === link, 'A link lost focus when moved back');

    fixture.wrapper.style.inlineSize = '210px';
    controller.refresh();
    fixture.summary.focus();
    fixture.wrapper.style.inlineSize = '420px';
    controller.refresh();
    assert(document.activeElement === link, 'Focus stayed on the More button when it was hidden');
  }],
  ['Refreshes when item dimensions change at the same width', { width: 389 }, (fixture, controller) => {
    assertOrder(fixture, 4);
    fixture.items[1].style.inlineSize = '105px';
    controller.refresh();
    assertOrder(fixture, 3);
  }],
  ['Preserves priority order in right-to-left navigation', { width: 210, direction: 'rtl' }, (fixture) => {
    assertOrder(fixture, 2);
    const [first, second] = fixture.items;
    assert(first.getBoundingClientRect().left > second.getBoundingClientRect().left, 'Primary links are not laid out right to left');
  }],
  ['Fits links when initially hidden navigation is revealed', { width: 210, hidden: true }, async (fixture) => {
    assertOrder(fixture, 5);
    fixture.wrapper.hidden = false;
    await waitFor(() => fixture.primary.children.length === 2, 'A revealed navigation did not fit its links');
    assertOrder(fixture, 2);
  }],
  ['Can be initialized again after teardown', { width: 210 }, (fixture, controller, createSpillNav) => {
    assertOrder(fixture, 2);
    assert(createSpillNav(fixture.nav) === controller, 'Repeated initialization returned a second controller');
    fixture.summary.click();
    assert(fixture.more.open, 'Activating the summary did not open More');
    controller.destroy();
    controller.destroy();
    assertOrder(fixture, 5);
    assert(!fixture.more.open, 'Teardown did not restore the original details state');

    const nextController = createSpillNav(fixture.nav);
    try {
      assertOrder(fixture, 2);
    } finally {
      nextController.destroy();
    }
  }],
];

async function run() {
  const results = [];
  const list = document.querySelector('#results');

  function report(name, error) {
    const result = { name, passed: !error, error: error?.message };
    results.push(result);

    const row = document.createElement('li');
    row.textContent = error ? `${name} — ${error.message}` : `${name} — passed`;
    list.append(row);
  }

  try {
    const { createSpillNav } = await import('../index.js');
    for (const [name, options, check] of checks) {
      const fixture = makeFixture(options);
      let controller;
      try {
        controller = createSpillNav(fixture.nav);
        await check(fixture, controller, createSpillNav);
        report(name);
      } catch (error) {
        report(name, error);
      } finally {
        controller?.destroy();
        fixture.wrapper.remove();
      }
    }
  } catch (error) {
    report('Run browser checks', error);
  }

  const passed = results.filter((result) => result.passed).length;
  window.spillNavChecks = { passed, total: results.length, results };
  document.querySelector('#summary').textContent = `${passed} of ${results.length} checks passed.`;
  document.documentElement.dataset.status = passed === results.length ? 'passed' : 'failed';
}

run();
