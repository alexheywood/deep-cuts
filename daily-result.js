const cookieName = (day) => `deep-cuts-result-v1-${day}`;
const TWO_DAYS = 172800;

function isIntegerIn(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isTrackResult(result) {
  return ['correct', 'missed', 'unavailable'].includes(result?.status)
    && isIntegerIn(result.points, 0, 1000)
    && ['title', 'artist', 'decade'].every((key) => typeof result.song?.[key] === 'string');
}

export function readDailyResult(day) {
  try {
    const prefix = `${cookieName(day)}=`;
    const entry = document.cookie.split(';').map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix));
    if (!entry) return null;

    const run = JSON.parse(decodeURIComponent(entry.slice(prefix.length)));
    const { total, records, results, standings } = run;
    if (!Array.isArray(results) || results.length !== 7 || !results.every(isTrackResult)
      || !isIntegerIn(total, 0, 7000) || !isIntegerIn(records, 0, 84)
      || total !== results.reduce((sum, { points }) => sum + points, 0)
      || !isIntegerIn(standings?.playerCount, 1, Number.MAX_SAFE_INTEGER)
      || ![standings.songPercentile, standings.scorePercentile].every((value) => (
        Number.isFinite(value) && value >= 0 && value <= 100
      )) || !Number.isFinite(standings.mean)
      || !Number.isFinite(standings.deviation) || standings.deviation <= 0) return null;
    return run;
  } catch {
    return null;
  }
}

export function saveDailyResult(day, run) {
  try {
    const value = encodeURIComponent(JSON.stringify(run));
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieName(day)}=${value}; Max-Age=${TWO_DAYS}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // The current tab can still show results when the browser blocks cookies.
  }
}
