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

## Release checklist

1. **Match the version and tag.** Set `version` in `package.json` to an unpublished npm version. Commit and push the change, then tag that commit with `v` followed by the exact version. For example, tag `0.1.4` as `v0.1.4`.
2. **Check trusted publishing.** Confirm that npm requires 2FA and disallows bypass tokens. The trusted publisher should show **Valid** for `debasishbihari/spillnav` and `publish.yml`, with permission to run `npm publish`. GitHub Actions authenticates with short-lived OIDC credentials under this policy. [Spillnav npm settings](https://www.npmjs.com/package/spillnav/access) · [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/#how-to-configure-maximum-security)
3. **Publish the GitHub release.** Use the GitHub UI or a user-authenticated `gh release create` to publish the release for that tag. Check that **Publish to npm** succeeds for the tagged commit. The workflow puts stable releases on `latest` and prereleases on `next`. [Publish to npm runs](https://github.com/debasishbihari/spillnav/actions/workflows/publish.yml)
4. **Verify npm and the package signature.** Once npm serves the release, use the commands below with the released version. Check the exact version and expected dist-tag, then confirm that the audit reports a verified registry signature and a verified attestation.

   ```sh
   (
     set -e
     version=0.1.4
     registry=https://registry.npmjs.org/
     cd "$(mktemp -d)"
     npm view "spillnav@$version" version dist-tags dist.attestations --json --registry "$registry"
     npm install "spillnav@$version" --ignore-scripts --registry "$registry"
     npm audit signatures --registry "$registry"
   )
   ```

5. **Match the provenance to the release.** Open the provenance details on npm for the exact version. Match **Build Summary** to the successful GitHub Actions run, **Source Commit** to the release tag's commit, and **Build File** to `.github/workflows/publish.yml`. [npm provenance guide](https://docs.npmjs.com/viewing-package-provenance/)

A new trusted publisher must complete its first successful publish within two days. [npm trusted publisher expiry](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry)
