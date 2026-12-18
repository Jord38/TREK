# Jord's TREK fork

Runs trek.jord.cloud. Upstream: https://github.com/liketrek/TREK

## Branches

- `main`: mirror of upstream `main`, never committed to.
- `jord`: the upstream release we run (a `vX.Y.Z` tag) plus our changes. Every
  push builds `ghcr.io/jord38/trek:<version>-jord.<run>` (.github/workflows/jord-image.yml).
- `feat/*`: one change each, based on the release tag; merged into `jord`, and
  rebased onto upstream `dev` when it goes upstream as a PR (pitch it in their
  Discord `#github-pr` first).

## Taking a new upstream release

    git fetch upstream --tags
    git switch jord && git merge vX.Y.Z
    # run the client and shared tests, then push; the workflow builds the image

WUD on the instance picks up each new `<version>-jord.<run>` tag and redeploys.

## Our changes

- Atlas: "Show place names" switch (desktop and mobile), off by default,
  remembered per browser.
- Welcome: new users get a pop-up with the intro video on their first login.
  The video is not in git or the image: the instance mounts a folder at
  `/app/server/public/media` (read-only) holding `trek-intro.mp4`.
- Build name: images carry `APP_BUILD` (`<version>-jord.<run>`) beside the
  upstream `APP_VERSION`; the update notice compares builds, About shows it.
- Changelog: `server/assets/fork-changelog.json`, shown as a dialog to accounts
  created before the entry went live, and on `/whats-new`.
- Google list import: a preview before importing a shared Google Maps list,
  filtered by the countries you tick, with places already in the trip
  recognised (Already / To check / New) and an option to move your pin to
  Google's location.
- Extra categories: a place has one main category (sets the pin) plus extra
  ones that count in the category filter, also in collections, trip copies and
  the public share. The filter shows, hides or resets a category; the selection
  bar adds or removes an extra category on many places at once.

## Changelog entries

Add an entry to `server/assets/fork-changelog.json` with every change friends
will notice, in the same push:

- `id` is a date plus a slug and never changes: a renamed id shows the entry to
  everyone again (that is also the way to re-announce something).
- An entry goes live at the first server start that carries it; accounts
  created before that moment get the dialog, newer ones only the page.
- Entries on the same date show newest first by their place in the file: add
  new ones at the end.
- The image build fails on a file that breaks the schema
  (`server/scripts/check-fork-changelog.mjs`).
