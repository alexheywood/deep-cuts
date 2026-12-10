export const lineups = {
  // Add a YYYY-MM-DD key for a UK calendar date to schedule a new crate.
  default: [
    { title: 'Billie Jean', artist: 'Michael Jackson', decade: '1980s' },
    { title: 'Superstition', artist: 'Stevie Wonder', decade: '1970s' },
    { title: 'Valerie', artist: 'Mark Ronson', search: 'Valerie Mark Ronson Amy Winehouse', decade: '2000s' },
    { title: 'Time of the Season', artist: 'The Zombies', decade: '1960s' },
    { title: 'Retrograde', artist: 'James Blake', decade: '2010s' },
    { title: 'Windowlicker', artist: 'Aphex Twin', decade: '1990s' },
    { title: 'Be Sweet', artist: 'Japanese Breakfast', decade: '2020s' },
  ],
};

const ukDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function getPuzzleDay(date = new Date()) {
  const parts = ukDate.formatToParts(date);
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function getLineup(date = new Date()) {
  return lineups[getPuzzleDay(date)] ?? lineups.default;
}

export const ROUND_TIME = 10_000;

export function normaliseTitle(title) {
  return title.normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu, '')
    .replace(/[’']/g, '').replace(/&/g, ' and ')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

export function scoreGuess(remaining) {
  if (remaining <= 0) return { points: 0, records: 0 };
  const speed = Math.min(remaining / ROUND_TIME, 1);
  return { points: 100 + Math.round(900 * speed), records: Math.ceil(12 * speed) };
}
