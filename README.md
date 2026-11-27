# Download Babysitter — an Aurral plugin

Automatically resolves the two states that otherwise require you to open Aurral and click something:

- **Blocked** downloads where the only reason is `downloaded file has no comparable length` (usually a live, radio-edit, or remaster version that's fine for playlists) — auto-approved
- **Failed** downloads — auto-retried, with a cooldown so the same track isn't hammered

Runs on Aurral's 15-minute schedule once you turn it on.

## Install

In Aurral: **Settings → Plugins → Install from a link** → paste `https://github.com/dmori-dev/aurral-babysitter`

Then **Settings → Plugins → Download Babysitter** and flip it on.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Auto-approve length-mismatch blocks | on | Approves jobs blocked with `no comparable length`. Other block reasons are left alone. |
| Auto-retry failed downloads | on | Calls Aurral's retry endpoint for any `failed` job. |
| Retry cooldown (hours) | 24 | Don't retry the same failed track more than once per this many hours. |
| Dry run (log only, don't act) | off | Logs what it *would* do without acting. Useful for a confidence check. |

## How it works

On every 15-minute tick (and when you click **Test**):

1. Lists all static playlists via `GET /api/playlists/status`
2. For each, fetches its jobs via `GET /api/playlists/jobs/:playlistId`
3. For each `blocked` job whose error matches the safe-list → `POST /api/playlists/jobs/:id/approve`
4. For each `failed` job outside the cooldown window → `POST /api/playlists/jobs/:id/retry`
5. Persists retry timestamps to `dataFolder/retried.json` so cooldowns survive restarts

Everything the plugin does is logged under `plugin:babysitter` in Aurral's log.

## Safety

- The only block reason that gets auto-approved is `no comparable length`. Anything else (wrong artist, bad checksum, etc.) is left for you to review.
- Retries respect the cooldown. A permanently unobtainable track is attempted at most once per cooldown period, not every 15 minutes.
- Dry-run mode lets you watch it decide before letting it act.

## License

MIT
