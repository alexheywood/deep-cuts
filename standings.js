// Representative outcomes for 500 fictional players. Each row is [songs, points, players].
const sample = [
  [0, 0, 4], [1, 420, 10], [1, 790, 23], [2, 1100, 36], [2, 1650, 53],
  [3, 1900, 75], [3, 2350, 80], [4, 2500, 74], [4, 3050, 59], [5, 3300, 38],
  [5, 4050, 24], [6, 4600, 14], [7, 5250, 7], [7, 6050, 3],
];

const playerCount = sample.reduce((sum, [, , players]) => sum + players, 0);
const mean = sample.reduce((sum, [, points, players]) => sum + points * players, 0) / playerCount;
const deviation = Math.sqrt(sample.reduce((sum, [, points, players]) => (
  sum + players * (points - mean) ** 2
), 0) / playerCount);
const chartLeft = 24;
const chartRight = 456;
const chartBase = 100;
const maxScore = 7000;

export function getStandings(songs, points) {
  const fewerSongs = sample.reduce((sum, [correct, , players]) => sum + (correct < songs ? players : 0), 0);
  const lowerScore = sample.reduce((sum, [, score, players]) => sum + (score < points ? players : 0), 0);
  return {
    playerCount,
    songPercentile: 100 * fewerSongs / playerCount,
    scorePercentile: 100 * lowerScore / playerCount,
    mean,
    deviation,
  };
}

export function getScoreCurve(points, standings) {
  function chartY(score) {
    const zScore = (score - standings.mean) / standings.deviation;
    return chartBase - 82 * Math.exp(-0.5 * zScore ** 2);
  }

  const curveLine = Array.from({ length: 109 }, (_, step) => {
    const offset = step / 108;
    const x = chartLeft + offset * (chartRight - chartLeft);
    return `${step === 0 ? 'M' : 'L'}${x} ${chartY(offset * maxScore).toFixed(2)}`;
  }).join(' ');

  return {
    curveLine,
    curveArea: `${curveLine} V${chartBase} H${chartLeft} Z`,
    markerX: chartLeft + points / maxScore * (chartRight - chartLeft),
    markerY: chartY(points),
  };
}
