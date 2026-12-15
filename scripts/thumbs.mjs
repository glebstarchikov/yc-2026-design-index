// Mobile/grid WebPs. The directory serves these via srcset so a phone
// does not download the 1200px capture for every card.
import { open, readdir, rename, stat, unlink } from "node:fs/promises";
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

async function isCompleteWebp(file) {
  let fh;
  try {
    fh = await open(file, "r");
    const buf = Buffer.alloc(12);
    const { bytesRead } = await fh.read(buf, 0, 12, 0);
    if (bytesRead < 12) return false;
    if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return false;
    const size = (await fh.stat()).size;
    return size > 32 && size === buf.readUInt32LE(4) + 8;
  } catch {
    return false;
  } finally {
    await fh?.close();
  }
}

async function one(src) {
  const dest = src.replace(/\.webp$/, ".800.webp");
  const srcStat = await stat(src);
  try {
    const destStat = await stat(dest);
    if (destStat.mtimeMs >= srcStat.mtimeMs && (await isCompleteWebp(dest))) return;
  } catch {
    /* missing */
  }
  const tmp = `${dest}.${process.pid}.${Math.random().toString(16).slice(2)}.tmp`;
  try {
    await sharp(src)
      .resize({ width: WIDTH, withoutEnlargement: true })
      .webp({ quality: 76, effort: 4 })
      .toFile(tmp);
    if (!(await isCompleteWebp(tmp))) throw new Error(`incomplete thumbnail for ${path.basename(src)}`);
    await rename(tmp, dest);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    throw err;
  }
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
