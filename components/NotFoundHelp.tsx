"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import type { SearchItem } from "@/lib/searchIndex";
import { looseScore, norm } from "@/lib/searchScore";
import { openSearch } from "./SearchDialog";

const POPULAR = ["/work", "/solutions", "/insights", "/contact"];
const STOP = new Set(["the", "and", "for", "with", "www", "html", "php", "index", "page"]);

/**
 * Under the 404 headline: a guess at what the broken link meant, built from
 * the words in its address, then a search button that opens site search
 * with those words already typed, and the most visited pages.
 */
export default function NotFoundHelp({ items }: { items: SearchItem[] }) {
  const pathname = usePathname() ?? "";

  const words = useMemo(
    () =>
      norm(decodeURIComponent(pathname).replace(/[-_/.]+/g, " "))
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP.has(w)),
    [pathname],
  );

  const guesses = useMemo(() => {
    if (words.length === 0) return [];
    return items
      .map((item) => ({ item, s: looseScore(item, words) }))
      .filter((r) => r.s >= 3)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((r) => r.item);
  }, [items, words]);

  // Only words some page knows about, so the search opens with results.
  const query = useMemo(
    () => words.filter((w) => items.some((item) => looseScore(item, [w]) > 0)).join(" "),
    [items, words],
  );

  const shown = guesses.length > 0 ? guesses : items.filter((i) => POPULAR.includes(i.href));

  return (
    <div className="pointer-events-auto mt-12">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className="btn btn-solid group">
          Back to home
          <span className="arrow arrow-x">&#8594;</span>
        </Link>
        <button type="button" onClick={() => openSearch(query)} className="btn btn-ghost group text-paper">
          Search the site
          <span aria-hidden className="hidden text-paper/50 md:inline">
            Ctrl K
          </span>
        </button>
      </div>

      <nav aria-label={guesses.length > 0 ? "Did you mean" : "Popular pages"} className="mt-12 max-w-xl">
        <p className="eyebrow text-paper/55">{guesses.length > 0 ? "Were you looking for" : "Popular pages"}</p>
        <ul className="mt-4">
          {shown.map((item) => (
            <li key={item.href} className="border-b border-white/10">
              <Link
                href={item.href}
                className="group flex min-h-[44px] items-center justify-between gap-4 py-3 text-paper/80 transition-colors hover:text-paper"
              >
                <span className="min-w-0">
                  <span className="block truncate">{item.title}</span>
                  <span className="block truncate text-sm text-paper/45">{item.hint}</span>
                </span>
                <span aria-hidden className="arrow arrow-x">
                  &#8594;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
