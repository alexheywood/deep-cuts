import { readDailyResult, saveDailyResult } from './daily-result.js';
import { getLineup, getPuzzleDay, normaliseTitle, ROUND_TIME, scoreGuess } from './lineups.js';
import { createShop } from './shop.js';
import { getScoreCurve, getStandings } from './standings.js';

const byId = (id) => document.getElementById(id);
const audio = byId('preview');
const MAX_VOLUME = 0.9;
const BETWEEN_ROUNDS = 3000;
const ANSWER_REVEAL_TIME = 450;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
audio.volume = MAX_VOLUME;
audio.addEventListener('volumechange', () => {
  if (audio.volume > MAX_VOLUME) audio.volume = MAX_VOLUME;
});

const score = byId('score');
const scoreboard = byId('scoreboard');
const stage = byId('stage');
const consolePanel = byId('console');
const trackCounter = byId('record-count');
const pointsPop = byId('points-pop');
const promptTitle = byId('prompt-title');
const message = byId('prompt-message');
const trackReveal = byId('track-reveal');
const trackFeedback = byId('track-feedback');
const advance = byId('advance');
const advanceLabel = byId('advance-label');
const dailyLock = byId('daily-lock');
const roundActions = byId('round-actions');
const skipUnavailable = byId('skip-unavailable');
const guessForm = byId('guess-form');
const guess = byId('guess');
const submitGuess = guessForm.querySelector('[type="submit"]');
const skipTrack = byId('skip-track');
const countdown = byId('round-countdown');
const countdownLabel = byId('countdown-label');
const countdownSeconds = byId('countdown-seconds');
const ranking = byId('player-ranking');
const resultsPanel = byId('results');
const summary = byId('summary');
const roundLabel = byId('round-label');
const markers = byId('round-markers');
const seconds = byId('seconds');
const timerFill = byId('timer-fill');
const consoleTop = timerFill.closest('.console-top');

const trackCache = new Map();
const requests = new Map();
function showRecordCount(count) {
  trackCounter.textContent = `${String(count).padStart(3, '0')} VINYL FLICKED`;
}
const shop = createShop(byId('shop'), showRecordCount);

let runDay;
let lineup;
let results;
let completedRun;
let round;
let phase;
let total;
let records;
let deadline;
let timerFrame;
let roundTimeout;
let transitionTimeout;
let gainContext;
let requestCount = 0;

function searchTrack(song) {
  const callback = `deepCutsPreview${++requestCount}`;
  const query = new URLSearchParams({
    term: song.search ?? `${song.title} ${song.artist}`,
    entity: 'song', country: 'GB', limit: '1', callback,
  });
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => finish(), 10_000);

    function finish(track) {
      clearTimeout(timeout);
      script.remove();
      delete window[callback];
      if (track) resolve(track);
      else reject(new Error('Preview unavailable'));
    }

    window[callback] = (data) => {
      const track = data?.results?.[0];
      const title = track?.trackName ?? '';
      const expectedTitle = normaliseTitle(song.title);
      const artist = normaliseTitle(track?.artistName ?? '');
      const expectedArtist = normaliseTitle(song.artist);
      const titleMatches = normaliseTitle(title) === expectedTitle || normaliseTitle(title.split(/\s+[\[(]/, 1)[0]) === expectedTitle;
      const artistMatches = ` ${artist} `.includes(` ${expectedArtist} `);
      finish(track?.previewUrl?.startsWith('https://') && artistMatches && titleMatches ? track : null);
    };
    script.onerror = () => finish();
    script.src = `https://itunes.apple.com/search?${query}`;
    document.head.append(script);
  });
}

function getTrack(song) {
  if (trackCache.has(song)) return Promise.resolve(trackCache.get(song));
  if (!requests.has(song)) {
    requests.set(song, searchTrack(song).then((track) => {
      trackCache.set(song, track);
      return track;
    }).finally(() => requests.delete(song)));
  }
  return requests.get(song);
}

function prefetch(song) {
  if (song) getTrack(song).catch(() => {});
}

function updateProgress() {
  const shownRound = Math.min(round + 1, lineup.length);
  roundLabel.textContent = `TRACK ${String(shownRound).padStart(2, '0')} / ${String(lineup.length).padStart(2, '0')}`;
  markers.replaceChildren(...lineup.map((_, index) => {
    const marker = document.createElement('li');
    const status = results[index]?.status ?? (index === round ? 'current' : 'upcoming');
    marker.className = status;
    marker.setAttribute('aria-label', `Track ${index + 1}, ${status}`);
    if (status === 'current') marker.setAttribute('aria-current', 'step');
    return marker;
  }));
}

function updateClock(remaining) {
  const time = Math.max(0, remaining);
  seconds.textContent = (Math.ceil(time / 100) / 10).toFixed(1);
  timerFill.style.transform = `scaleX(${time / ROUND_TIME})`;
  consoleTop.classList.toggle('low', time <= 3000);
}

function showButton(label, allowSkip = false) {
  guessForm.hidden = true;
  roundActions.hidden = false;
  advanceLabel.textContent = label;
  skipUnavailable.hidden = !allowSkip;
}

function showGuessForm(playing) {
  roundActions.hidden = true;
  guessForm.hidden = false;
  submitGuess.disabled = skipTrack.disabled = !playing;
  guess.focus({ preventScroll: true });
}

function loadDay(now = new Date()) {
  runDay = getPuzzleDay(now);
  lineup = getLineup(now);
  completedRun = readDailyResult(runDay);
  results = [];
  round = total = records = 0;
  phase = 'ready';
  audio.pause();
  cancelAnimationFrame(timerFrame);
  clearTimeout(roundTimeout);
  clearTimeout(transitionTimeout);
  shop.reset();
  stage.classList.remove('is-between', 'is-complete');
  scoreboard.classList.remove('is-scoring');
  pointsPop.textContent = '';
  score.textContent = '0000';
  promptTitle.textContent = 'Ready to dig?';
  countdown.hidden = true;
  trackReveal.hidden = true;
  message.textContent = 'Listen to the clip and type the song title.';
  dailyLock.hidden = true;
  resultsPanel.hidden = true;
  guess.value = '';
  guess.tabIndex = 0;
  showButton('Start digging');
  updateClock(ROUND_TIME);
  updateProgress();
  if (completedRun) showResults(completedRun, false);
  else prefetch(lineup[0]);
}

function tick(now) {
  if (phase !== 'playing') return;
  const remaining = deadline - now;
  if (remaining <= 0) {
    finishRound('missed', 0, 'Time’s up.');
    return;
  }
  updateClock(remaining);
  timerFrame = requestAnimationFrame(tick);
}

function enablePreviewGain() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (audio.volume <= MAX_VOLUME || gainContext || !AudioContext) return;

  // Some mobile browsers leave media volume at 1 and let the device set its level.
  // The preview CDN permits cross-origin audio processing through Web Audio.
  audio.crossOrigin = 'anonymous';
  gainContext = new AudioContext();
  const gain = gainContext.createGain();
  gain.gain.value = MAX_VOLUME;
  gainContext.createMediaElementSource(audio).connect(gain);
  gain.connect(gainContext.destination);
  gainContext.resume().catch(() => {});
}

function playPreview(url) {
  if (audio.getAttribute('src') !== url) audio.src = url;
  else audio.currentTime = 0;
  let timeout;
  const stalled = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(new Error('Preview stalled')), 12_000);
  });
  const resumeGain = gainContext?.resume();
  return Promise.race([Promise.all([audio.play(), resumeGain]), stalled])
    .finally(() => clearTimeout(timeout));
}

function previewFailed(needsGesture = false) {
  phase = 'unavailable';
  if (!needsGesture) trackCache.delete(lineup[round]);
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  cancelAnimationFrame(timerFrame);
  clearTimeout(roundTimeout);
  updateClock(ROUND_TIME);
  promptTitle.textContent = needsGesture ? 'Ready to listen?' : 'Preview unavailable';
  message.textContent = needsGesture ? 'Press play to start the ten-second clock.' : 'Try the preview again or skip this track.';
  showButton(needsGesture ? 'Play preview' : 'Retry preview', true);
  advance.focus();
}

async function startRound() {
  const song = lineup[round];
  phase = 'loading';
  updateClock(ROUND_TIME);
  guess.tabIndex = 0;
  promptTitle.textContent = 'Cueing the record…';
  message.textContent = 'The clock starts when the preview plays.';
  showGuessForm(false);

  try {
    enablePreviewGain();
    const track = trackCache.get(song) ?? await getTrack(song);
    await playPreview(track.previewUrl);
  } catch (error) {
    previewFailed(error.name === 'NotAllowedError');
    return;
  }

  deadline = performance.now() + ROUND_TIME;
  phase = 'playing';
  promptTitle.textContent = 'Name that track.';
  message.textContent = 'Enter the song title before time runs out.';
  showGuessForm(true);
  timerFrame = requestAnimationFrame(tick);
  roundTimeout = setTimeout(() => {
    if (phase === 'playing') finishRound('missed', 0, 'Time’s up.');
  }, ROUND_TIME);
  prefetch(lineup[round + 1]);
}

async function finishRound(status, remaining, feedback) {
  phase = 'between';
  cancelAnimationFrame(timerFrame);
  clearTimeout(roundTimeout);
  audio.pause();
  updateClock(remaining);
  const song = lineup[round];
  const reward = status === 'correct' ? scoreGuess(remaining) : { points: 0, records: 0 };
  const previousTotal = total;
  total += reward.points;
  records += reward.records;
  const { title, artist, decade } = song;
  results.push({ song: { title, artist, decade }, status, points: reward.points });
  const nextRound = round + 1;
  const lastTrack = nextRound === lineup.length;
  if (lastTrack) {
    const correct = results.filter(({ status: outcome }) => outcome === 'correct').length;
    completedRun = readDailyResult(runDay);
    if (!completedRun) {
      completedRun = { total, records, results, standings: getStandings(correct, total) };
      saveDailyResult(runDay, completedRun);
    }
  }
  stage.classList.add('is-between');
  trackReveal.hidden = false;
  const earned = reward.points ? ` +${reward.points} points.` : '';
  trackFeedback.textContent = `${feedback} ${song.title} · ${song.artist}${earned}`;
  updateProgress();
  guess.value = '';
  guess.tabIndex = -1;
  if (lastTrack) {
    guessForm.hidden = roundActions.hidden = true;
  } else {
    showGuessForm(false);
    prefetch(lineup[nextRound]);
  }

  const minimumReveal = new Promise((resolve) => setTimeout(resolve, ANSWER_REVEAL_TIME));
  await Promise.all([minimumReveal, shop.flick(reward.records), animateScore(previousTotal, total, reward.records)]);
  scoreboard.classList.remove('is-scoring');
  pointsPop.textContent = '';
  startCountdown(nextRound, lastTrack);
}

function animateScore(from, to, records) {
  if (from === to) return Promise.resolve();
  scoreboard.classList.add('is-scoring');
  pointsPop.textContent = `+${to - from} PTS`;
  if (reduceMotion.matches) {
    score.textContent = String(to).padStart(4, '0');
    return Promise.resolve();
  }

  const started = performance.now();
  const duration = Math.max(300, records * 85);
  return new Promise((resolve) => {
    function update(now) {
      const progress = Math.max(0, Math.min((now - started) / duration, 1));
      const current = from + Math.floor((to - from) * (1 - (1 - progress) ** 2));
      score.textContent = String(current).padStart(4, '0');
      if (progress < 1) requestAnimationFrame(update);
      else resolve();
    }
    requestAnimationFrame(update);
  });
}

function startCountdown(nextRound, lastTrack) {
  const transitionEnd = performance.now() + BETWEEN_ROUNDS;
  countdownLabel.textContent = lastTrack ? 'Results in' : 'Next track in';
  countdown.hidden = false;

  function updateCountdown() {
    if (phase !== 'between') return;
    const remaining = transitionEnd - performance.now();
    if (remaining > 0) {
      const secondsLeft = Math.ceil(remaining / 1000);
      countdownSeconds.textContent = secondsLeft;
      transitionTimeout = setTimeout(updateCountdown, remaining - (secondsLeft - 1) * 1000);
      return;
    }
    countdown.hidden = true;
    trackReveal.hidden = true;
    stage.classList.remove('is-between');
    round = nextRound;
    if (lastTrack) {
      showResults(completedRun);
    } else {
      updateProgress();
      startRound();
    }
  }

  updateCountdown();
}

function showRanking({ total, standings }) {
  const curve = getScoreCurve(total, standings);
  const formatPercentile = (percentile) => percentile.toLocaleString('en-GB', { maximumFractionDigits: 1 });
  byId('ranking-title').textContent = `You knew more songs than ${formatPercentile(standings.songPercentile)}% of players.`;
  byId('ranking-percentile').textContent = `Your score beat ${formatPercentile(standings.scorePercentile)}% of players.`;
  byId('curve-title').textContent = `Illustrative score distribution. Your score was ${total.toLocaleString('en-GB')} points out of 7,000.`;
  byId('curve-line').setAttribute('d', curve.curveLine);
  byId('curve-area').setAttribute('d', curve.curveArea);
  const marker = byId('curve-marker');
  marker.setAttribute('x1', curve.markerX);
  marker.setAttribute('x2', curve.markerX);
  const dot = byId('curve-dot');
  dot.setAttribute('cx', curve.markerX);
  dot.setAttribute('cy', curve.markerY);
}

function updateDailyAvailability() {
  const playedToday = runDay === getPuzzleDay();
  dailyLock.hidden = !playedToday;
  if (playedToday) roundActions.hidden = true;
  else showButton('Play today’s crate');
}

function showResults(run, focus = true) {
  phase = 'complete';
  stage.classList.add('is-complete');
  const { results, total, records } = run;
  const correct = results.filter(({ status }) => status === 'correct').length;
  promptTitle.textContent = 'Crate complete.';
  message.textContent = `${correct} of ${results.length} tracks guessed · ${total.toLocaleString('en-GB')} points`;
  score.textContent = String(total).padStart(4, '0');
  showRecordCount(records);
  summary.replaceChildren(...results.map(({ song, status, points }) => {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    item.dataset.result = status;
    title.textContent = song.title;
    detail.textContent = `${song.artist} · ${song.decade} · ${status === 'unavailable' ? 'Preview unavailable' : `${points} pts`}`;
    item.append(title, detail);
    return item;
  }));
  showRanking(run);
  resultsPanel.hidden = false;
  guessForm.hidden = true;
  updateDailyAvailability();
  consolePanel.scrollTop = 0;
  if (focus) ranking.focus({ preventScroll: true });
}

function syncDay() {
  if (phase === 'complete') updateDailyAvailability();
  if (phase !== 'ready') return;

  const now = new Date();
  if (runDay !== getPuzzleDay(now)) {
    loadDay(now);
    return;
  }
  const saved = readDailyResult(runDay);
  if (saved) showResults(saved, false);
}

advance.addEventListener('click', () => {
  if (phase === 'complete') {
    const now = new Date();
    if (runDay === getPuzzleDay(now)) return;
    loadDay(now);
  }
  syncDay();
  if (phase === 'ready' || phase === 'unavailable') startRound();
});

guessForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (phase !== 'playing') return;
  const remaining = deadline - performance.now();
  if (remaining <= 0) {
    finishRound('missed', 0, 'Time’s up.');
    return;
  }
  const song = lineup[round];
  const answer = normaliseTitle(guess.value);
  if ([song.title, ...(song.aliases ?? [])].some((title) => normaliseTitle(title) === answer)) {
    finishRound('correct', remaining, 'Good pull!');
  } else {
    message.textContent = answer ? 'Try another title.' : 'Type a song title to guess.';
    guess.focus();
    guess.select();
  }
});

skipTrack.addEventListener('click', () => {
  if (phase === 'playing') finishRound('missed', deadline - performance.now(), 'Track skipped.');
});
skipUnavailable.addEventListener('click', () => {
  if (phase === 'unavailable') finishRound('unavailable', 0, 'Track unavailable.');
});
audio.addEventListener('error', () => {
  if (phase === 'playing') previewFailed();
});
byId('open-help').addEventListener('click', () => byId('help-dialog').showModal());

loadDay();
window.addEventListener('pageshow', syncDay);
window.addEventListener('focus', syncDay);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncDay();
});
