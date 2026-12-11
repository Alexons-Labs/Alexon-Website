import Image from "next/image";
import Link from "next/link";
import { formatDate, postHref, readMinutes, sortedPosts } from "@/lib/insights";

/**
 * The three newest notes on the home page. A swipeable row on phones (with
 * the next card peeking, so it reads as scrollable), a three-up grid from
 * tablet up. Pictures are morph links into the article header.
 */
export default function LatestInsights() {
  const posts = sortedPosts().slice(0, 3);
  if (posts.length === 0) return null;

  return (
    <section className="band border-t border-line" aria-labelledby="latest-insights">
      <div className="shell">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow reveal text-mid">Insights</p>
            <h2 id="latest-insights" className="display mt-4 text-[clamp(2rem,5vw,3.75rem)] leading-[1.02]">
              Notes from the studio
            </h2>
          </div>
          <Link href="/insights" className="eyebrow link-sweep group hidden shrink-0 items-center gap-2 sm:inline-flex">
            All notes <span className="arrow arrow-x">&#8594;</span>
          </Link>
        </div>

        <ul
          className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 md:mt-14 [&::-webkit-scrollbar]:hidden"
          data-lenis-prevent-horizontal
        >
          {posts.map((p, i) => (
            <li
              key={p.slug}
              className="reveal w-[82%] shrink-0 snap-start sm:w-auto"
              style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
            >
              <Link href={postHref(p)} data-morph data-cursor="Read" className="group block">
                <div data-morph-box className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] border border-line bg-off">
                  <Image
                    src={p.image}
                    alt={p.alt}
                    fill
                    sizes="(max-width: 640px) 82vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <p className="eyebrow mt-5 flex flex-wrap gap-x-3 text-[10px] text-mid sm:text-xs">
                  <span className="text-accent">{p.tag}</span>
                  <span aria-hidden>&middot;</span>
                  <span>{readMinutes(p)} min read</span>
                </p>
                <h3 data-no-split className="display mt-3 text-[clamp(1.2rem,2vw,1.6rem)] leading-tight transition-colors duration-300 group-hover:text-accent">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm text-mid">
                  <time dateTime={p.date}>{formatDate(p.date)}</time>
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <Link href="/insights" className="eyebrow link-sweep group mt-8 inline-flex items-center gap-2 sm:hidden">
          All notes <span className="arrow arrow-x">&#8594;</span>
        </Link>
      </div>
    </section>
  );
}
