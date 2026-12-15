/** 800px sibling of a 1200px screenshot, used by srcset. */
export function thumbSrc(src: string) {
  return src.replace(/\.webp$/, ".800.webp");
}
