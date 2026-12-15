// Mobile/grid WebPs. The directory serves these via srcset so a phone
// does not download the 1200px capture for every card.
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const WIDTH = 800;
const root = path.resolve("public/screenshots");

async function files(dir) {
  const out = [];
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...(await files(p)));
    else if (ent.name.endsWith(".webp") && !ent.name.endsWith(".800.webp")) out.push(p);
  }
  return out;
}

const list = await files(root);
let made = 0;

async function one(src) {
  const dest = src.replace(/\.webp$/, ".800.webp");
  const srcStat = await stat(src);
  try {
    const destStat = await stat(dest);
    if (destStat.mtimeMs >= srcStat.mtimeMs && destStat.size > 0) return;
  } catch {
    /* missing */
  }
  await sharp(src)
    .resize({ width: WIDTH, withoutEnlargement: true })
    .webp({ quality: 76, effort: 4 })
    .toFile(dest);
  made++;
}

const queue = list.slice();
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (;;) {
      const src = queue.pop();
      if (!src) return;
      await one(src);
    }
  }),
);

console.log(`thumbs: ${made} written, ${list.length - made} already current`);
