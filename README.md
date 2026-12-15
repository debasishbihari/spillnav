# Spillnav

Spillnav keeps the first links in a horizontal navigation bar visible and moves the remaining links into a More menu when space runs out. Link order, event listeners, and keyboard focus survive the move. It works with plain HTML and has zero runtime dependencies.

[Live demo](https://debasishbihari.github.io/spillnav/) · [Source on GitHub](https://github.com/debasishbihari/spillnav)

## Install

Run this from your frontend project.

```sh
npm install spillnav
```

## Use

Put links in priority order and leave the overflow list empty. Use your own label for the More button.

```html
<nav aria-label="Documentation" data-spillnav>
  <ul data-spillnav-primary>
    <li><a href="/docs">Overview</a></li>
    <li><a href="/docs/guides">Guides</a></li>
    <li><a href="/docs/api">API Reference</a></li>
    <li><a href="/docs/examples">Examples</a></li>
  </ul>
  <details data-spillnav-more hidden>
    <summary>More</summary>
    <ul data-spillnav-overflow></ul>
  </details>
</nav>
```

```js
import { createSpillNav } from 'spillnav';
import 'spillnav/style.css';

const nav = createSpillNav(document.querySelector('[data-spillnav]'));
```

With native browser modules, load `style.css` via a stylesheet link and import `index.js` by URL. Spillnav requires a browser with `ResizeObserver`.

- Width changes and font loads refresh the layout automatically. Call `nav.refresh()` after changing link text, markup, or CSS that changes link sizes.
- Call `nav.destroy()` during teardown to return every link to the primary list and disconnect observers and events.
- Set `--spillnav-gap` on the navigation element to adjust spacing. Style the links and More button as needed. Keep the supplied flex layout on the navigation and primary list so Spillnav can measure available space.
- With JavaScript disabled, links wrap in the primary list. With Spillnav mounted, the native More disclosure can be operated with the keyboard. Escape closes it and puts focus on the More button.

## Try it from the source checkout

From the `spillnav` directory, start a local server and open the [interactive demo](http://127.0.0.1:8000/demo/) or the [browser checks](http://127.0.0.1:8000/checks/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Publishing

Update the version in `package.json`, then publish a GitHub release tagged `v` followed by that version. For example, tag version `0.1.2` as `v0.1.2`.

GitHub Actions checks the tag and publishes to npm using trusted publishing. Stable releases go to `latest`, and prereleases go to `next`. A new trusted publisher must complete its first successful publish within two days. [npm trusted publishing documentation](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry)
