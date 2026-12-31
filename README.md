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

GitHub Actions tests and builds pull requests to `develop` and `main`, and every push to `main`.

To publish, bump `version` in `public/manifest.json` and merge to `main`. Then open Actions → Publish → Run workflow, **select the `main` branch**, and run it. It uploads the package to the Chrome Web Store and submits it for review. The store listing and privacy tab are still edited in the Developer Dashboard. If the upload succeeds but the submission fails, submit the draft from the dashboard.

#### One-time setup

The workflow signs in as a Google Cloud service account through Workload Identity Federation, so no key is stored in GitHub.

```sh
PROJECT_ID=your-project-id
SA=cws-publisher@$PROJECT_ID.iam.gserviceaccount.com

gcloud services enable chromewebstore.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project=$PROJECT_ID
gcloud iam service-accounts create cws-publisher --project=$PROJECT_ID
gcloud iam workload-identity-pools create github --project=$PROJECT_ID --location=global
gcloud iam workload-identity-pools providers create-oidc blog-link-clipper \
  --project=$PROJECT_ID --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository == 'wnoguchi/blog-link-clipper' && assertion.ref == 'refs/heads/main'"

POOL=$(gcloud iam workload-identity-pools describe github --project=$PROJECT_ID --location=global --format="value(name)")
gcloud iam service-accounts add-iam-policy-binding $SA --project=$PROJECT_ID \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository/wnoguchi/blog-link-clipper"

gh variable set GCP_SERVICE_ACCOUNT --body "$SA"
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --body "$POOL/providers/blog-link-clipper"
gh variable set CWS_EXTENSION_ID --body jcbdhcdpoagflgclgidimolohhmofnma
```

Then, in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole), add the service account email under Account, and save the publisher ID shown there:

```sh
gh variable set CWS_PUBLISHER_ID --body your-publisher-id
```

Without a local Node.js, use Docker. The named volume keeps Linux binaries out of your working tree.

```sh
docker run --rm -v "$PWD":/work -v blc_node_modules:/work/node_modules -w /work node:24-alpine sh -c "npm ci && npm test && npm run build"
```

