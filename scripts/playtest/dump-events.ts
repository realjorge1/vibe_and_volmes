/** Prints events (title, description, choice texts) for writing variants. */
import '../../systems/__testing__/nativeMocks';
import { ALL_EVENTS } from '../../data/events';
const ids = process.argv.slice(2);
for (const id of ids) {
  const e = ALL_EVENTS.find((x) => x.id === id);
  if (!e) { console.log(`?? ${id}`); continue; }
  console.log(`## ${e.id} [${e.category}] variants=${e.variants?.length ?? 0}`);
  console.log(`T: ${e.title}`);
  console.log(`D: ${e.description}`);
  for (const c of e.choices) console.log(`  - ${c.text}`);
}
if (process.env.FLAVOR) {
  for (const id of ids) {
    const e = ALL_EVENTS.find((x) => x.id === id);
    for (const c of e?.choices ?? []) console.log(`${id} > ${c.consequences.flavorText}`);
  }
}
