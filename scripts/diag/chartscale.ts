import { streamScore, supportGate, computeChartScore, chartPositionFromScore } from '../../systems/charts/chartEngine';
import { debutScore } from '../../systems/charts/chartBoard';

console.log('=== What score does a player reach? (full support = 100 on every factor) ===');
for (const s of [5e3, 2.5e4, 1e5, 5e5, 2e6, 8e6, 3e7, 1e8]) {
  const lo = computeChartScore({ weeklyStreams: s, socialBuzz: 0, playlistSupport: 0, trendAlignment: 0, labelBacking: 0, reputation: 0 }).score;
  const hi = computeChartScore({ weeklyStreams: s, socialBuzz: 100, playlistSupport: 100, trendAlignment: 100, labelBacking: 100, reputation: 100 }).score;
  const mid = computeChartScore({ weeklyStreams: s, socialBuzz: 50, playlistSupport: 55, trendAlignment: 50, labelBacking: 40, reputation: 60 }).score;
  console.log(`${(s/1e6).toFixed(3)}M streams: streamScore ${streamScore(s).toFixed(1)} gate ${supportGate(s).toFixed(2)} | no support ${lo.toFixed(1)} | realistic ${mid.toFixed(1)} | max ${hi.toFixed(1)} -> pos(curve) ${chartPositionFromScore(hi)}`);
}

console.log('\n=== What does the WORLD field look like? (debutScore by followers) ===');
const rng = () => 0.5;
for (const f of [1e4, 1e5, 1e6, 5e6, 2e7, 1e8]) {
  console.log(`${(f/1e6).toFixed(3)}M followers: momentum 0 -> ${debutScore(f,0,rng).toFixed(1)} | momentum 50 -> ${debutScore(f,50,rng).toFixed(1)} | momentum 100 -> ${debutScore(f,100,rng).toFixed(1)}`);
}
