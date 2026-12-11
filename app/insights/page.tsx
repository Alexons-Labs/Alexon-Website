import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { formatDate, postHref, readMinutes, sortedPosts } from "@/lib/insights";

export const metadata: Metadata = {
  title: "Insights",
  description:
    "Engineering notes from Alexons: performance, motion, 3D on the web and how we build fast, considered digital products.",
  alternates: {
    canonical: "/insights",
    types: { "application/rss+xml": [{ url: "/insights/rss.xml", title: "Alexons Insights" }] },
  },
};

/**
 * The newest post leads as a large card; the rest follow as rows with a
 * thumbnail. Every picture is a morph link, so it grows into the article's
 * header, the same gesture as the work pages.
 */
export default function InsightsPage() {
  const [lead, ...rest] = sortedPosts();

  return (
    <>
      {/* One wrapper, so the lead post counts as part of the first screen and
          animates in from CSS on paint, not after hydration. */}
      <div>
      <PageHero
        eyebrow="Insights"
        title={<>Notes From The Studio.</>}
        lede="What we learn while building: performance, motion, 3D on the web, and the decisions behind the work."
      />

      {lead && (
        <section className="pb-16 md:pb-24">
          <div className="shell">
            <Link href={postHref(lead)} data-morph data-cursor="Read" className="reveal group block">
              <div
                data-morph-box
                className="reveal-mask relative aspect-[4/3] overflow-hidden rounded-2xl bg-off sm:aspect-[16/8]"
              >
                <Image
                  src={lead.image}
                  alt={lead.alt}
                  fill
                  sizes="(max-width: 1280px) 100vw, 1200px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="mt-6 grid gap-y-4 md:mt-8 md:grid-cols-12 md:gap-x-12">
                <div className="md:col-span-8">
                  <PostMeta tag={lead.tag} date={lead.date} minutes={readMinutes(lead)} />
                  <h2 className="display mt-4 text-[clamp(1.9rem,5vw,3.75rem)] leading-[1.02] transition-colors duration-300 group-hover:text-accent">
                    {lead.title}
                  </h2>
                </div>
                <p className="text-base leading-relaxed text-dark md:col-span-4 md:self-end md:text-lg">{lead.excerpt}</p>
              </div>
            </Link>
          </div>
        </section>
      )}
      </div>

      {rest.length > 0 && (
        <section className="band border-t border-line">
          <div className="shell">
            <p className="eyebrow reveal text-mid">More notes</p>
            <ul className="mt-8 md:mt-12">
              {rest.map((p, i) => (
                <li
                  key={p.slug}
                  className="reveal border-t border-line last:border-b"
                  style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
                >
                  <Link
                    href={postHref(p)}
                    data-morph
                    data-cursor="Read"
                    className="group grid grid-cols-[6.5rem_1fr] items-center gap-x-5 py-6 sm:grid-cols-[11rem_1fr] md:grid-cols-12 md:gap-x-10 md:py-9"
                  >
                    <div
                      data-morph-box
                      className="relative aspect-[4/3] overflow-hidden rounded-lg bg-off md:col-span-3 md:rounded-xl"
                    >
                      <Image
                        src={p.image}
                        alt={p.alt}
                        fill
                        sizes="(max-width: 640px) 104px, (max-width: 768px) 176px, 320px"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="min-w-0 md:col-span-8">
                      <PostMeta tag={p.tag} date={p.date} minutes={readMinutes(p)} />
                      <h3 className="display mt-2 text-[clamp(1.15rem,3vw,2.25rem)] leading-tight transition-colors duration-300 group-hover:text-accent md:mt-3">
                        {p.title}
                      </h3>
                      <p className="mt-3 hidden max-w-[60ch] text-dark md:block">{p.excerpt}</p>
                    </div>
                    <span
                      aria-hidden
                      className="display hidden justify-self-end text-3xl transition-transform duration-300 group-hover:translate-x-1 md:col-span-1 md:block"
                    >
                      &#8594;
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="border-t border-line py-10">
        <div className="shell flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-mid">New notes appear here first. Follow along in your feed reader.</p>
          <a href="/insights/rss.xml" className="eyebrow link-sweep inline-flex min-h-[44px] items-center gap-2 text-mid">
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="currentColor">
              <circle cx="5" cy="19" r="2.2" />
              <path d="M3 10.5v3a7.5 7.5 0 0 1 7.5 7.5h3A10.5 10.5 0 0 0 3 10.5Z" />
              <path d="M3 3.5v3A14.5 14.5 0 0 1 17.5 21h3A17.5 17.5 0 0 0 3 3.5Z" />
            </svg>
            RSS feed
          </a>
        </div>
      </section>
    </>
  );
}

function PostMeta({ tag, date, minutes }: { tag: string; date: string; minutes: number }) {
  return (
    <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-mid sm:text-xs">
      <span className="text-accent">{tag}</span>
      <span aria-hidden className="hidden sm:inline">&middot;</span>
      <time dateTime={date} className="hidden sm:inline">{formatDate(date)}</time>
      <span aria-hidden>&middot;</span>
      <span>{minutes} min read</span>
    </p>
  );
}
