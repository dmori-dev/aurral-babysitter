// Download Babysitter — auto-handles blocked/failed playlist download jobs.
//
// Settings:
//   autoApprove (bool)         — approve blocked "no comparable length" jobs
//   autoRetry (bool)           — retry failed jobs
//   retryCooldownHours (num)   — don't retry same job within this many hours
//   dryRun (bool)              — log but don't act

const APPROVE_ERRORS = [
  "no comparable length",
];

export default {
  async test({ api }) {
    const res = await aurral(api, "GET", "/playlists/status");
    const n = (res.staticPlaylists || []).length;
    return { message: `Connected. Sees ${n} static playlists.` };
  },

  async scheduled({ api, settings, dataFolder }) {
    const summary = await runBabysitter({ api, settings, dataFolder });
    console.log(`[babysitter] ${summary}`);
    return summary;
  },
};

async function runBabysitter({ api, settings, dataFolder }) {
  const autoApprove = settings.autoApprove !== false;
  const autoRetry = settings.autoRetry !== false;
  const dry = settings.dryRun === true;
  const cooldownMs = Math.max(1, Number(settings.retryCooldownHours ?? 24)) * 3_600_000;

  const { readFile, writeFile, mkdir } = await import("node:fs/promises");
  await mkdir(dataFolder, { recursive: true }).catch(() => {});
  const retryLogPath = `${dataFolder}/retried.json`;

  let retriedAt = {};
  try {
    retriedAt = JSON.parse(await readFile(retryLogPath, "utf8"));
  } catch {}
  const now = Date.now();
  for (const id of Object.keys(retriedAt)) {
    if (now - retriedAt[id] > cooldownMs) delete retriedAt[id];
  }

  const status = await aurral(api, "GET", "/playlists/status");
  const playlists = status.staticPlaylists || [];

  let approved = 0;
  let retried = 0;
  let skippedBlocked = 0;
  let skippedFailed = 0;

  for (const p of playlists) {
    let jobs;
    try {
      jobs = await aurral(api, "GET", `/playlists/jobs/${p.id}`);
    } catch (err) {
      console.log(`[babysitter] jobs fetch failed for ${p.name}: ${err.message}`);
      continue;
    }
    if (!Array.isArray(jobs)) continue;

    for (const j of jobs) {
      if (j.status === "blocked") {
        if (!autoApprove) continue;
        const err = String(j.error || "").toLowerCase();
        const approvable = APPROVE_ERRORS.some((needle) => err.includes(needle));
        if (!approvable) {
          skippedBlocked++;
          console.log(`[babysitter] skip blocked ${j.artistName} - ${j.trackName}: ${j.error}`);
          continue;
        }
        if (dry) {
          console.log(`[babysitter] dry-approve ${j.artistName} - ${j.trackName}`);
          approved++;
          continue;
        }
        try {
          await aurral(api, "POST", `/playlists/jobs/${j.id}/approve`, {});
          approved++;
          console.log(`[babysitter] approved ${j.artistName} - ${j.trackName}`);
        } catch (err) {
          console.log(`[babysitter] approve failed ${j.artistName} - ${j.trackName}: ${err.message}`);
        }
      } else if (j.status === "failed") {
        if (!autoRetry) continue;
        if (retriedAt[j.id]) {
          skippedFailed++;
          continue;
        }
        if (dry) {
          console.log(`[babysitter] dry-retry ${j.artistName} - ${j.trackName}`);
          retried++;
          retriedAt[j.id] = now;
          continue;
        }
        try {
          await aurral(api, "POST", `/playlists/jobs/${j.id}/retry`, {});
          retriedAt[j.id] = now;
          retried++;
          console.log(`[babysitter] retried ${j.artistName} - ${j.trackName}`);
        } catch (err) {
          console.log(`[babysitter] retry failed ${j.artistName} - ${j.trackName}: ${err.message}`);
        }
      }
    }
  }

  await writeFile(retryLogPath, JSON.stringify(retriedAt));

  const parts = [];
  parts.push(dry ? "dry-run" : "live");
  parts.push(`approved=${approved}`);
  parts.push(`retried=${retried}`);
  if (skippedBlocked) parts.push(`skipped-blocked=${skippedBlocked}`);
  if (skippedFailed) parts.push(`skipped-cooldown=${skippedFailed}`);
  return parts.join(" ");
}

async function aurral(api, method, path, body) {
  const headers = { "X-Api-Key": api.key };
  const init = { method, headers };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${api.url}${path}`, init);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 120)}`);
  }
  return res.json();
}
