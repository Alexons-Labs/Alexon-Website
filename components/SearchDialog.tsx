"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SearchItem } from "@/lib/searchIndex";

/** Other components open the dialog by dispatching this event. */
export const OPEN_SEARCH = "alexons:search";
export const openSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH));

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");

/** Every word typed must appear; title hits rank above hint and term hits. */
function score(item: SearchItem, words: string[]) {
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

/**
 * Site search on Ctrl/⌘ + K (or "/"), and from the search button in the nav.
 * A modal combobox: type to filter, arrows to move, Enter to open, Esc to
 * close. Focus returns to where it was.
 */
export default function SearchDialog({ items }: { items: SearchItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  const results = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return items.filter((i) => i.kind === "Page" || i.kind === "Service");
    }
    return items
      .map((item) => ({ item, s: score(item, words) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((r) => r.item);
  }, [items, query]);

  useEffect(() => setActive(0), [query]);

  // open / close
  useEffect(() => {
    const show = () => {
      returnTo.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        show();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener(OPEN_SEARCH, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.classList.remove("no-scroll");
      returnTo.current?.focus?.();
    };
  }, [open]);

  // keep the active option in view
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const go = (item?: SearchItem) => {
    if (!item) return;
    close();
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === "Tab") {
      // the input is the only stop; keep focus inside the dialog
      e.preventDefault();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12svh] sm:pt-[16svh]" onKeyDown={onKeyDown}>
      <div aria-hidden className="absolute inset-0 bg-ink/55 backdrop-blur-sm [animation:fade-in_0.25s_ease-out_both]" onClick={close} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the site"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-paper text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)] [animation:fade-up_0.35s_var(--ease-out-quint)_both]"
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-mid" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, services, insights…"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `search-opt-${active}` : undefined}
            aria-autocomplete="list"
            className="min-h-[60px] w-full bg-transparent text-base outline-none placeholder:text-mid [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" onClick={close} className="eyebrow shrink-0 rounded-md border border-line px-2 py-1 text-[10px] text-mid">
            Esc
          </button>
        </div>

        <ul id="search-results" ref={listRef} role="listbox" aria-label="Results" className="max-h-[56svh] overflow-y-auto p-2" data-lenis-prevent>
          {results.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-mid">
              Nothing found for &ldquo;{query}&rdquo;. Try a service, a project or a topic.
            </li>
          )}
          {results.map((item, i) => (
            <li
              key={item.href}
              id={`search-opt-${i}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => go(item)}
              className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-4 py-3 ${
                i === active ? "bg-off" : ""
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{item.title}</span>
                <span className="block truncate text-sm text-mid">{item.hint}</span>
              </span>
              <span className={`eyebrow shrink-0 text-[10px] ${i === active ? "text-accent" : "text-mid"}`}>{item.kind}</span>
            </li>
          ))}
        </ul>

        <p className="hidden border-t border-line px-5 py-3 text-xs text-mid sm:block">
          <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> to move &middot; <kbd className="font-sans">Enter</kbd> to open
          &middot; <kbd className="font-sans">Esc</kbd> to close
        </p>
      </div>
    </div>
  );
}
