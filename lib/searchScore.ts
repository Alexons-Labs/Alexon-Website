import type { SearchItem } from "@/lib/searchIndex";

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");

/** Every word typed must appear; title hits rank above hint and term hits. */
export function score(item: SearchItem, words: string[]) {
  const title = norm(item.title);
  const rest = norm(`${item.hint} ${item.terms ?? ""} ${item.kind}`);
  let total = 0;
  for (const w of words) {
    if (title.startsWith(w)) total += 6;
    else if (title.includes(` ${w}`)) total += 4;
    else if (title.includes(w)) total += 3;
    else if (rest.includes(w)) total += 1;
    else return 0;
  }
  return total;
}

/** Looser: counts how many words match at all, for guessing from a broken URL. */
export function looseScore(item: SearchItem, words: string[]) {
  const title = norm(item.title);
  const rest = norm(`${item.hint} ${item.terms ?? ""} ${item.href}`);
  let total = 0;
  for (const w of words) {
    if (title.includes(w)) total += 3;
    else if (rest.includes(w)) total += 1;
  }
  return total;
}
