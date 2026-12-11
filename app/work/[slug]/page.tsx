import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECTS, nextProject, projectBySlug, projectHref } from "@/lib/projects";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = projectBySlug((await params).slug);
  if (!p) return {};
  return {
    title: `${p.title} · Case Study`,
    description: p.tagline ?? p.summary,
    alternates: { canonical: projectHref(p) },
    openGraph: { title: `${p.title} · Alexons`, description: p.tagline ?? p.summary, images: [p.image] },
  };
}

/**
 * One project, told as a page: the hero image (which the clicked picture grows
 * into), what it is, what was built, the walkthrough where there is one, and
 * the way on to the next project. Laid out for phones first.
 */
export default async function CaseStudyPage({ params }: Params) {
  const p = projectBySlug((await params).slug);
  if (!p) notFound();
  const next = nextProject(p);
  const total = String(PROJECTS.length).padStart(2, "0");
  const live = p.status === "Live Production";

  return (
    <article>
      {/* ---- Hero ------------------------------------------------------------------------ */}
      <section
        data-theme="dark"
        className="relative h-[64svh] min-h-[24rem] overflow-hidden bg-ink text-paper md:h-[86svh]"
      >
        <div data-morph-target className="absolute inset-0">
          <Image src={p.image} alt={p.alt} fill priority sizes="100vw" className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
        <div className="shell relative flex h-full flex-col justify-end pb-8 md:pb-14">
          <p className="eyebrow text-paper/70">
            Case study &middot; {p.n} / {total}
          </p>
          <h1 className="display mt-4 text-[clamp(2.6rem,9vw,7.5rem)] leading-[0.95]">{p.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-paper/75">{p.category}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs ${
                live ? "bg-accent text-paper" : "border border-white/25 text-paper/80"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-paper" : "bg-paper/60"}`} />
              {live ? "Live" : "In development"}
            </span>
          </div>
        </div>
      </section>

      {/* ---- Overview -------------------------------------------------------------------- */}
      <section className="band">
        <div className="shell grid gap-y-12 md:grid-cols-12 md:gap-x-12">
          <div className="md:col-span-7">
            <p className="eyebrow reveal text-mid">Overview</p>
            <p className="reveal mt-6 text-xl leading-relaxed text-ink md:text-2xl md:leading-relaxed">{p.summary}</p>
          </div>

          <dl className="reveal grid grid-cols-2 gap-x-6 gap-y-7 self-start rounded-2xl border border-line p-6 text-sm md:col-span-4 md:col-start-9 md:p-7">
            <div>
              <dt className="eyebrow text-mid">Type</dt>
              <dd className="mt-2">{p.type === "client" ? "Client project" : "Alexons Labs"}</dd>
            </div>
            <div>
              <dt className="eyebrow text-mid">Status</dt>
              <dd className="mt-2">{live ? "Live" : "In development"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="eyebrow text-mid">Field</dt>
              <dd className="mt-2">{p.category}</dd>
            </div>
            <div className="col-span-2">
              <dt className="eyebrow text-mid">Built with</dt>
              <dd className="mt-3 flex flex-wrap gap-2">
                {p.technologies.map((t) => (
                  <span key={t} className="rounded-full border border-line px-3 py-1 text-xs text-dark">
                    {t}
                  </span>
                ))}
              </dd>
            </div>
            {(p.url || p.github || p.videoUrl) && (
              <div className="col-span-2">
                <dt className="sr-only">Links</dt>
                <dd className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {p.url && (
                  <a href={p.url} target="_blank" rel="noreferrer" className="btn btn-solid group justify-center">
                    Visit the site <span className="arrow arrow-ne">&#8599;</span>
                  </a>
                )}
                {p.github && (
                  <a href={p.github} target="_blank" rel="noreferrer" className="btn btn-ghost group justify-center">
                    Source code <span className="arrow arrow-ne">&#8599;</span>
                  </a>
                )}
                {p.videoUrl && (
                  <a href="#walkthrough" className="btn btn-ghost group justify-center">
                    Watch the walkthrough <span className="arrow">&#8595;</span>
                  </a>
                )}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {/* ---- What we built --------------------------------------------------------------- */}
      <section className="band border-t border-line">
        <div className="shell">
          <p className="eyebrow reveal text-mid">What we built</p>
          <ol className="mt-10 md:mt-14">
            {p.highlights.map((h, i) => (
              <li
                key={h}
                className="reveal grid grid-cols-[3rem_1fr] items-baseline gap-x-4 border-t border-line py-7 md:grid-cols-12 md:py-10"
                style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
              >
                <span className="numeral text-sm text-accent md:col-span-1">0{i + 1}</span>
                <p className="display text-[clamp(1.35rem,3.4vw,2.5rem)] leading-tight md:col-span-10">{h}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---- Walkthrough, or the interface ---------------------------------------------------- */}
      <section
        id="walkthrough"
        data-theme="dark"
        className="on-dark band scroll-mt-20 bg-ink text-paper"
      >
        <div className="shell">
          <p className="eyebrow reveal text-paper/60">{p.videoUrl ? "Walkthrough" : "The interface"}</p>
          <div className="reveal mt-8 overflow-hidden rounded-xl border border-white/10 md:mt-12 md:rounded-2xl">
            <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/5 px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-white/25" />
              <span className="h-2 w-2 rounded-full bg-white/25" />
              <span className="h-2 w-2 rounded-full bg-white/25" />
              <span className="ml-3 truncate font-mono text-[10px] text-paper/50">
                {p.url ? p.url.replace(/^https?:\/\//, "").replace(/\/$/, "") : "alexons.internal"}
              </span>
            </div>
            {p.videoUrl ? (
              // Nothing downloads until the visitor presses play.
              <video
                src={p.videoUrl}
                poster={`/_next/image?url=${encodeURIComponent(p.image)}&w=1200&q=70`}
                controls
                playsInline
                preload="none"
                className="block aspect-video w-full bg-black object-contain"
              />
            ) : (
              <div className="relative aspect-video w-full">
                <Image src={p.image} alt={p.alt} fill sizes="(max-width: 1280px) 100vw, 1200px" className="object-cover object-top" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---- Next project ------------------------------------------------------------------ */}
      <section className="band border-t border-line">
        <div className="shell">
          <div className="flex items-baseline justify-between gap-6">
            <p className="eyebrow text-mid">Next project</p>
            <Link href="/work" className="eyebrow link-sweep text-mid">
              All work
            </Link>
          </div>
          <Link href={projectHref(next)} data-morph data-cursor="View" className="group mt-8 block">
            <div
              data-morph-box
              className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-off sm:aspect-[16/8]"
            >
              <Image
                src={next.image}
                alt={next.alt}
                fill
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-6 flex items-end justify-between gap-6">
              <div>
                <p className="numeral text-sm text-accent">
                  {next.n} / {total}
                </p>
                <p className="display mt-2 text-[clamp(2rem,6vw,4.5rem)] leading-none transition-colors duration-300 group-hover:text-accent">
                  {next.title}
                </p>
                <p className="mt-3 text-mid">{next.category}</p>
              </div>
              <span aria-hidden className="display text-3xl transition-transform duration-300 group-hover:translate-x-1 md:text-5xl">
                &#8594;
              </span>
            </div>
          </Link>
        </div>
      </section>
    </article>
  );
}
