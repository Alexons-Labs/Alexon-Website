import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReadingProgress from "@/components/ReadingProgress";
import {
  POSTS,
  formatDate,
  nextPost,
  postBySlug,
  postHref,
  readMinutes,
  type Block,
} from "@/lib/insights";

type Params = { params: Promise<{ slug: string }> };

const SITE = SITE_URL;

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = postBySlug((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.excerpt,
    alternates: { canonical: postHref(p), types: { "application/rss+xml": [{ url: "/insights/rss.xml", title: "Alexons Insights" }] } },
    openGraph: {
      type: "article",
      title: p.title,
      description: p.excerpt,
      publishedTime: p.date,
    },
  };
}

/**
 * One post: an image header (which the tapped picture grows into), a narrow
 * reading column, and the way on to the next note. Body paragraphs do not
 * animate in: text someone is reading should simply be there.
 */
export default async function InsightPage({ params }: Params) {
  const p = postBySlug((await params).slug);
  if (!p) notFound();
  const next = nextPost(p);
  const minutes = readMinutes(p);
  const url = `${SITE}${postHref(p)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.excerpt,
    image: `${SITE}${p.image}`,
    datePublished: p.date,
    author: { "@type": "Organization", name: "Alexons" },
    publisher: { "@type": "Organization", name: "Alexons", url: SITE },
    mainEntityOfPage: url,
  };

  return (
    <article>
      <ReadingProgress targetId="post-body" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ---- Header ---------------------------------------------------------------------- */}
      <section
        data-theme="dark"
        className="relative h-[64svh] min-h-[24rem] overflow-hidden bg-ink text-paper md:h-[86svh]"
      >
        <div data-morph-target className="absolute inset-0">
          <Image src={p.image} alt={p.alt} fill priority sizes="100vw" className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/30" />
        <div className="shell relative flex h-full flex-col justify-end pb-8 md:pb-14">
          <p className="eyebrow text-paper/70">
            <Link href="/insights" className="link-sweep">
              Insights
            </Link>{" "}
            &middot; <span className="text-paper">{p.tag}</span>
          </p>
          <h1 className="display mt-4 max-w-[20ch] text-[clamp(2.1rem,6.5vw,5.5rem)] leading-[1]">{p.title}</h1>
          <p className="eyebrow mt-5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-paper/70 sm:text-xs">
            <time dateTime={p.date}>{formatDate(p.date)}</time>
            <span aria-hidden>&middot;</span>
            <span>{minutes} min read</span>
            <span aria-hidden>&middot;</span>
            <span>{p.author}</span>
          </p>
        </div>
      </section>

      {/* ---- Body ------------------------------------------------------------------------ */}
      <section className="band">
        <div className="shell grid gap-y-10 md:grid-cols-12 md:gap-x-12">
          <aside className="order-last md:order-first md:col-span-3">
            <div className="md:sticky md:top-28">
              <p className="eyebrow text-mid">Share</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost group text-xs"
                >
                  LinkedIn <span className="arrow arrow-ne">&#8599;</span>
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.title)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost group text-xs"
                >
                  X <span className="arrow arrow-ne">&#8599;</span>
                </a>
              </div>
            </div>
          </aside>

          <div id="post-body" className="min-w-0 md:col-span-8 md:col-start-5 lg:col-span-7 lg:col-start-5">
            <p className="text-xl leading-relaxed text-ink md:text-2xl md:leading-relaxed">{p.excerpt}</p>
            <div className="mt-10 border-t border-line pt-10 md:mt-14 md:pt-14">
              {p.body.map((b, i) => (
                <PostBlock key={i} block={b} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---- Talk ------------------------------------------------------------------------ */}
      <section data-theme="dark" className="on-dark band bg-ink text-paper">
        <div className="shell flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <h2 className="display max-w-[16ch] text-[clamp(2rem,5vw,4rem)] leading-[1.02]">
            Want this kind of care in your product?
          </h2>
          <Link href="/contact" className="btn btn-solid group shrink-0">
            Let&rsquo;s talk <span className="arrow arrow-ne">&#8599;</span>
          </Link>
        </div>
      </section>

      {/* ---- Next note ------------------------------------------------------------------- */}
      {next && next.slug !== p.slug && (
        <section className="band border-t border-line">
          <div className="shell">
            <div className="flex items-baseline justify-between gap-6">
              <p className="eyebrow text-mid">Keep reading</p>
              <Link href="/insights" className="eyebrow link-sweep text-mid">
                All notes
              </Link>
            </div>
            <Link href={postHref(next)} data-morph data-cursor="Read" className="group mt-8 grid gap-6 md:grid-cols-12 md:items-end md:gap-x-12">
              <div
                data-morph-box
                className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-off sm:aspect-[16/9] md:col-span-7"
              >
                <Image
                  src={next.image}
                  alt={next.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 60vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="md:col-span-5">
                <p className="eyebrow text-[10px] text-accent sm:text-xs">{next.tag}</p>
                <p className="display mt-3 text-[clamp(1.6rem,4vw,3rem)] leading-[1.05] transition-colors duration-300 group-hover:text-accent">
                  {next.title}
                </p>
                <span aria-hidden className="display mt-5 block text-3xl transition-transform duration-300 group-hover:translate-x-1 md:text-5xl">
                  &#8594;
                </span>
              </div>
            </Link>
          </div>
        </section>
      )}
    </article>
  );
}

function PostBlock({ block: b }: { block: Block }) {
  switch (b.type) {
    case "h2":
      return (
        <h2 data-no-split className="display mt-14 mb-5 text-[clamp(1.5rem,3.2vw,2.25rem)] leading-tight first:mt-0">
          {b.text}
        </h2>
      );
    case "p":
      return <p className="mt-5 text-[1.0625rem] leading-[1.75] text-dark md:text-lg md:leading-[1.8]">{b.text}</p>;
    case "list":
      return (
        <ul className="mt-6 space-y-4">
          {b.items.map((item) => (
            <li key={item} className="grid grid-cols-[1.25rem_1fr] gap-x-3 text-[1.0625rem] leading-[1.7] text-dark md:text-lg">
              <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 rounded-full bg-accent" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote className="reveal my-12 border-l-2 border-accent pl-6 md:my-16 md:pl-8">
          <p className="display text-[clamp(1.5rem,3.6vw,2.6rem)] leading-[1.15]">{b.text}</p>
        </blockquote>
      );
    case "stats":
      return (
        <div className="reveal my-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {b.items.map((s) => (
            <div key={s.label} className="bg-paper p-5 md:p-6">
              <p className="eyebrow text-mid">{s.label}</p>
              <p className="mt-4 flex items-baseline gap-3">
                <span className="text-mid line-through decoration-1">{s.before}</span>
                <span aria-hidden className="text-mid">&#8594;</span>
                <span className="display text-3xl text-accent md:text-4xl">{s.after}</span>
              </p>
            </div>
          ))}
        </div>
      );
  }
}
