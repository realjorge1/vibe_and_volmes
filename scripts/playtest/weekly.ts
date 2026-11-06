/**
 * Weekly challenges against real play: the playtest bot, with the weekly
 * windows hooked in, then a table of how long each challenge takes.
 *
 *   node --import tsx scripts/playtest/weekly.ts --careers 12 --weeks 300 > scripts/playtest/out/weekly.md
 *
 * Same flags as playtest.ts. The usual report prints first, the weekly
 * table after it.
 */
import '../../systems/__testing__/nativeMocks';
import { weeklyReport } from './weeklyHooks';
import './playtest';

console.log('');
console.log(weeklyReport());
