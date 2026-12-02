# Codelabs

A small React site that lists the codelabs in [theprogrammersingh/codelabs](https://github.com/theprogrammersingh/codelabs) and walks you through each one step by step, the way Google's codelabs site does. It is hosted on GitHub Pages at <https://codelabs.programmersingh.dev>.

The look and the rules behind it are in [DESIGN.md](DESIGN.md). Read it before touching any styles.

## Run it

```bash
npm install
npm run dev
```

`npm run dev` and `npm run build` both run `npm run sync` first, which clones the codelabs repo into `.cache/codelabs` (or pulls it if it's already there). To work against a local checkout instead:

```bash
CODELABS_DIR=../codelabs npm run dev
```

## How content gets in

The codelabs repo only holds claat markdown (`<id>/<id>.md`). `scripts/sync-codelabs.ts` turns each one into JSON at build time:

- the metadata header becomes `id`, `summary`, `categories`, `status` and so on
- each `##` heading becomes a step, and its `Duration:` line becomes the step's minutes
- markdown is rendered to HTML with code already highlighted, so the browser never ships a markdown parser
- `<aside class="positive|negative">` become tip and warning callouts, `<button>[label](url)</button>` becomes a download button
- `img/` is copied next to the JSON
- `starter/` and `solution/` are zipped to `data/<id>/starter.zip` and `data/<id>/solution.zip` with `git archive`, so only committed files go in. Link to them with a relative path, for example `<button>[Download starter code](starter.zip)</button>`. The codelab header also links to whichever zips exist
- a codelab with `status: Hidden` is skipped

Output lands in `public/data/` (gitignored). `scripts/postbuild.ts` then writes `dist/<id>/index.html` for each codelab so deep links return 200 on Pages, plus a `404.html` fallback.

Step URLs look like `/<id>/#4`. Progress is kept in `localStorage`, so returning to a codelab resumes where you left off.

## Deploy

`.github/workflows/deploy.yml` builds and deploys on every push to `main`, on a manual run, once a day, and whenever the codelabs repo sends a `codelabs-updated` dispatch.

One-time setup in this repo: **Settings**, **Pages**, set **Source** to **GitHub Actions**, then enter `codelabs.programmersingh.dev` under **Custom domain** and tick **Enforce HTTPS** once the certificate is issued. At your DNS provider, add a `CNAME` record for `codelabs` pointing to `theprogrammersingh.github.io`. With Actions deploys, GitHub reads the domain from the settings, so the repo doesn't need a `CNAME` file.

To redeploy as soon as a codelab changes instead of waiting for the daily run, add a fine-grained token with **Contents: read and write** on this repo as the `SITE_DISPATCH_TOKEN` secret in the codelabs repo, plus this workflow there:

```yaml
# .github/workflows/notify-site.yml in theprogrammersingh/codelabs
name: Notify site
on:
  push:
    branches: [main]
jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST \
            -H "Authorization: Bearer ${{ secrets.SITE_DISPATCH_TOKEN }}" \
            -H "Accept: application/vnd.github+json" \
            https://api.github.com/repos/theprogrammersingh/programmersingh-codelabs/dispatches \
            -d '{"event_type":"codelabs-updated"}'
```

The site is built for the domain root. To serve it from a subpath instead (for example `theprogrammersingh.github.io/programmersingh-codelabs/` without the custom domain), set `BASE_PATH=/programmersingh-codelabs/` in the build step. The default lives in `site.config.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Sync content, start Vite |
| `npm run build` | Sync, typecheck, build, write per-codelab shells |
| `npm run preview` | Serve `dist/` |
| `npm run lint` | oxlint |
| `npm run sync` | Only regenerate `public/data/` |
| `npm run icons` | Re-render the PNG icons from `public/favicon.svg` |
