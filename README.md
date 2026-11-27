<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lklynet/aurral/main/docs/src/assets/readme.svg" />
    <img src="https://raw.githubusercontent.com/lklynet/aurral/main/docs/src/assets/readme-dark.svg" width="400" alt="Aurral" />
  </picture>

  <h1>Download Babysitter</h1>
  <p>An <a href="https://github.com/lklynet/aurral">Aurral</a> plugin that resolves blocked and failed downloads automatically, so you never need to click <strong>Search</strong> or <strong>Accept</strong>.</p>

  <p>
    <img src="https://img.shields.io/badge/aurral-plugin-6ee7b7" alt="Aurral plugin" />
    <img src="https://img.shields.io/github/v/release/dmori-dev/aurral-babysitter?display_name=tag&label=version" alt="Version" />
    <img src="https://img.shields.io/github/license/dmori-dev/aurral-babysitter" alt="License" />
  </p>
</div>

---

## What it does

Every 15 minutes, the babysitter scans every static playlist's download jobs and:

- **Blocked** jobs whose only reason is `downloaded file has no comparable length` — usually a live, radio-edit, or remaster version that's fine for a playlist — are **auto-approved**.
- **Failed** jobs are **auto-retried**, with a cooldown so the same track isn't hammered.

Anything else (wrong artist, bad checksum, unknown block reason) is left alone for you to review.

## Install

In Aurral: **Settings → Plugins → Install from a link**, paste:

```
https://github.com/dmori-dev/aurral-babysitter
```

Then **Settings → Plugins → Download Babysitter** → flip **On** and configure.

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

- Only `no comparable length` is auto-approved. Anything else (wrong artist, bad checksum, etc.) stays in review.
- Retries respect the cooldown — a permanently unobtainable track is attempted at most once per cooldown period.
- Dry-run mode lets you watch it decide before letting it act.
- Uses Aurral's own plugin API key, which the admin can revoke at any time by turning the plugin off.

## Support

If this saved you a bunch of manual clicks and you want to send a thanks:

<p>
  <a href="https://buymeacoffee.com/dmori.dev"><img src="https://img.shields.io/badge/buy%20me%20a-coffee-ffdd00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee" /></a>
  <a href="https://venmo.com/u/dillanmori1"><img src="https://img.shields.io/badge/venmo-%40dillanmori1-3d95ce?style=for-the-badge&logo=venmo&logoColor=white" alt="Venmo" /></a>
</p>

Everything I build is free and open source — no pressure, ever.

## License

[MIT](LICENSE)
