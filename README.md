BlogLinkClipper
=================

## About

Awesome Copy Extension(Google Chrome) that copies TITLE/URL combination to clipboard with various formats in current tab.  
It useful to share Twitter, Facebook or writing Your blog, and more.

## Features

- Copy TITLE/URL combination to clipboard in various format.
- Get short url with pg1x.link.

## Supported formats

- Simple format: between title and url, be inserted line feeds
- HTML link tag format: `<a href="url">title</a>`. (`_target="blank"` supported.)
- Markdown: `[title](url)`
- Redmine: `"title":url`
- MediaWiki: `[url title]`
- JIRA: `[title|url]`
- PukiWiki: `[[title:url]]`
- DokuWiki: `[[url|title]]`
- Hatena notation (Japanese hacker popular): `[url:title=]`

## Get it NOW!

[Chrome Web Store - BlogLinkClipper](https://chrome.google.com/webstore/detail/bloglinkclipper/jcbdhcdpoagflgclgidimolohhmofnma)

## License

MIT License.

## Contribute

1. Fork this repository.
1. Clone your forked repository.
1. Build (see below).
1. Open Chrome extension setting page.
1. Check Developer mode.
1. Click [Load unpacked extension...] button.
1. Select the `dist` directory.
1. Good luck!

## Development

Written in TypeScript and bundled with [Vite](https://vite.dev/). Requires Node.js 24 (or 22.22.2+).

```sh
npm ci
npm test          # unit tests (Vitest)
npm run build     # type check and build into dist/
npm run watch     # rebuild on change (no type check)
```

### Release

GitHub Actions tests and builds pull requests to `develop` and `master`, and every push to `master`. To publish, bump `version` in `public/manifest.json`, merge, then download the `blog-link-clipper-<version>` artifact from the workflow run and upload the zip to the Chrome Web Store.

Without a local Node.js, use Docker. The named volume keeps Linux binaries out of your working tree.

```sh
docker run --rm -v "$PWD":/work -v blc_node_modules:/work/node_modules -w /work node:24-alpine sh -c "npm ci && npm test && npm run build"
```

