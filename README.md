# DevPulse website

Public product website for DevPulse, an Azure DevOps client for macOS, iOS and
iPadOS. The application source is maintained separately in a private repository.

Hosted at https://devpulse.chrominsky.dev/ using GitHub Pages.

This site uses plain HTML, CSS and a few lines of optional JavaScript, with local
assets and no build step, analytics, tracking, cookies or third-party font services.

Preview locally:

```sh
python3 -m http.server 8765
```

Then open <http://localhost:8765/>. Check the site before pushing (CI runs the same check):

```sh
python3 scripts/check_site.py
```

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Product page |
| `support.html` | Setup guide, connection profiles, permissions and troubleshooting |
| `privacy.html` | Privacy policy |
| `assets/site.css` | All styling, including light/dark, responsive and reduced-motion rules |
| `assets/site.js` | Cards/ASCII switch on the hero illustration. Every page works without it. |
| `assets/try.js` | Interactive Mac app preview (`#try`): pipelines and logs, work items editor, widgets, profiles. Sample data only; the screenshot stays when JavaScript is off. |
| `assets/fonts/` | Self-hosted Bricolage Grotesque and JetBrains Mono (SIL Open Font License) |
| `assets/*.webp`, `assets/*.jpg` | Product screenshots and widget renders |
| `assets/og-image.png` | Social preview image (1200×630) |
| `scripts/check_site.py` | Static checker: metadata, links, anchors, headings, forbidden claims, `_old` noindex |
| `docs/design.md` | Design system notes |
| `_old/` | Backup of the previous site, `noindex` |

Images are served as WebP with a JPEG fallback through `<picture>`. The hero run
graph and the profile menu are HTML illustrations with sample data, labelled as
such; they are not screenshots.

## Screenshots and widget renders

The application screenshots are the real interface, captured from the app with
synthetic data. Organizations, projects, runs, task names, work item titles and
people are fictional. The captured mouse pointer was removed from the images.

The desktop widget images are renders of the production WidgetKit views, using
the app's own sample data.

## Publishing

The `Deploy site to GitHub Pages` workflow publishes `main` to GitHub Pages.
It requires Pages to be set to build from the GitHub Actions source in the
repository settings.

## Support and community

Use [Issues](https://github.com/Chrominskyy/devpulse-site/issues/new/choose) for
bugs, feature requests and questions. Pull requests require approval from @Chrominskyy before merging to the protected
main branch. Discussions, Wiki, Projects and commit comments are disabled.
The repository owner can bypass the branch rules for direct maintenance.

- [Contribution and support guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security policy and private vulnerability reporting](SECURITY.md)
- [Copyright and licensing](LICENSE)

Issues and attachments are public. Never post PATs, tokens, authorization headers,
private organization/project details, pipeline logs or work-item content.

## iPhone Duo

The iOS app includes an unfolded iPhone Duo layout. Work Items browsing and item
details were verified on the iOS 27.1 simulator with PAT authentication. This is
simulator verification, not physical-device validation.

## Availability

DevPulse for Mac is available on the [Mac App Store](https://apps.apple.com/app/id6825093469?mt=12) worldwide. The iOS and
iPadOS version has not passed App Review yet; update the availability copy
once it is released.

## Third-party materials

Original website materials are all rights reserved; this repository does not
license the application source. Fonts and icons keep their own licenses.
