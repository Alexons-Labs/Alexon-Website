import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import { PROJECTS, projectHref } from "@/lib/projects";
import { PROCESS, SERVICES, serviceBySlug, serviceHref } from "@/lib/services";

type Params = { params: Promise<{ slug: string }> };

const SITE = SITE_URL;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = serviceBySlug((await params).slug);
  if (!s) return {};
  return {
    title: s.seoTitle,
    description: s.seoDescription,
    alternates: { canonical: serviceHref(s) },
    openGraph: { title: `${s.seoTitle} · Alexons`, description: s.seoDescription },
  };
}

/**
 * One service as a page: what it answers, what you get, how we work, the
 * real projects behind it, common questions, and the way to start. Built so
 * someone arriving from search understands the offer without the rest of
 * the site, and laid out for phones first.
 */
export default async function ServicePage({ params }: Params) {
  const s = serviceBySlug((await params).slug);
  if (!s) notFound();
  const related = s.related
    .map((slug) => PROJECTS.find((p) => p.slug === slug))
    .filter((p): p is (typeof PROJECTS)[number] => !!p);
  const others = SERVICES.filter((x) => x.slug !== s.slug);
  const total = String(SERVICES.length).padStart(2, "0");

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.title,
      serviceType: s.seoTitle,
      description: s.seoDescription,
      url: `${SITE}${serviceHref(s)}`,
      provider: { "@type": "Organization", name: "Alexons", url: SITE },
      areaServed: "Worldwide",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: s.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <PageHero
        eyebrow={`Solutions · ${s.n} / ${total}`}
        title={<>{s.title}.</>}
        lede={s.lead}
        image={{ src: s.image, alt: s.alt }}
      />

      {/* ---- What it answers ---------------------------------------------------------- */}
      <section data-theme="dark" className="on-dark band bg-ink text-paper">
        <div className="shell">
          <p className="eyebrow reveal text-paper/60">Sound familiar?</p>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:mt-14 md:grid-cols-3">
            {s.problems.map((p, i) => (
              <li
                key={p.title}
                className="reveal bg-ink p-6 md:p-8"
                style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
              >
                <span className="numeral text-sm text-accent">0{i + 1}</span>
                <h2 data-no-split className="display mt-4 text-[clamp(1.3rem,2.4vw,1.75rem)] leading-tight">
                  {p.title}
                </h2>
                <p className="mt-4 leading-relaxed text-paper/70">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- What you get --------------------------------------------------------------- */}
      <section className="band">
        <div className="shell grid gap-y-10 md:grid-cols-12 md:gap-x-12">
          <div className="md:col-span-4">
            <p className="eyebrow reveal text-mid">What you get</p>
            <ul className="reveal mt-6 space-y-3">
              {s.points.map((pt) => (
                <li key={pt} className="flex items-baseline gap-3 text-dark">
                  <span aria-hidden className="text-sm text-accent">
                    &#8594;
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            {s.tools && (
              <div className="reveal mt-10">
                <p className="eyebrow text-mid">Built with</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {s.tools.map((t) => (
                    <span key={t} className="rounded-full border border-line px-3 py-1 text-xs text-dark">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <ol className="md:col-span-7 md:col-start-6">
            {s.deliverables.map((d, i) => (
              <li
                key={d}
                className="reveal grid grid-cols-[2.75rem_1fr] items-baseline gap-x-3 border-t border-line py-6 last:border-b md:py-8"
                style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
              >
                <span className="numeral text-sm text-accent">0{i + 1}</span>
                <p className="display text-[clamp(1.2rem,2.6vw,1.9rem)] leading-tight">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---- How we work ---------------------------------------------------------------- */}
      <section className="band border-t border-line bg-off">
        <div className="shell">
          <div className="flex items-baseline justify-between gap-6">
            <p className="eyebrow reveal text-mid">How we work</p>
            <Link href="/process" className="eyebrow link-sweep text-mid">
              In detail
            </Link>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
            {PROCESS.map((step, i) => (
              <li
                key={step.title}
                className="reveal flex flex-col rounded-2xl border border-line bg-paper p-6"
                style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
              >
                <span className="numeral text-sm text-accent">Step {i + 1}</span>
                <h3 data-no-split className="display mt-4 text-xl">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-dark">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---- Related work --------------------------------------------------------------- */}
      {related.length > 0 && (
        <section className="band border-t border-line">
          <div className="shell">
            <div className="flex items-baseline justify-between gap-6">
              <p className="eyebrow reveal text-mid">Related work</p>
              <Link href="/work" className="eyebrow link-sweep text-mid">
                All work
              </Link>
            </div>
            <ul className={`mt-8 grid gap-x-6 gap-y-10 md:mt-12 ${related.length > 2 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
              {related.map((p, i) => (
                <li
                  key={p.slug}
                  className="reveal"
                  style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
                >
                  <Link href={projectHref(p)} data-morph data-cursor="View" className="group block">
                    <div
                      data-morph-box
                      className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-line bg-off"
                    >
                      <Image
                        src={p.image}
                        alt={p.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="display mt-5 text-xl transition-colors duration-300 group-hover:text-accent">
                      {p.title}
                    </p>
                    <p className="mt-1 text-sm text-mid">{p.category}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---- Questions ------------------------------------------------------------------ */}
      <section className="band border-t border-line">
        <div className="shell grid gap-y-8 md:grid-cols-12 md:gap-x-12">
          <p className="eyebrow reveal text-mid md:col-span-4">Questions</p>
          <div className="md:col-span-8">
            {s.faq.map((f) => (
              <details key={f.q} className="group reveal border-t border-line last:border-b">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                  <span className="display text-[clamp(1.1rem,2.2vw,1.5rem)] leading-snug">{f.q}</span>
                  <span
                    aria-hidden
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-lg transition-transform duration-300 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[62ch] pb-7 leading-relaxed text-dark">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Start ---------------------------------------------------------------------- */}
      <section data-theme="dark" className="on-dark band bg-ink text-paper">
        <div className="shell">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-paper/60">{s.title}</p>
              <h2 className="display mt-4 max-w-[18ch] text-[clamp(2rem,5vw,4rem)] leading-[1.02]">
                Have a project in mind?
              </h2>
            </div>
            <Link href={`/contact?service=${s.slug}`} className="btn btn-solid group shrink-0">
              Start a conversation <span className="arrow arrow-ne">&#8599;</span>
            </Link>
          </div>

          <nav aria-label="Other services" className="mt-16 border-t border-white/10 pt-8 md:mt-24">
            <p className="eyebrow text-paper/50">Other services</p>
            <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((o) => (
                <li key={o.slug} className="border-b border-white/10">
                  <Link
                    href={serviceHref(o)}
                    className="group flex min-h-[44px] items-center justify-between gap-4 py-4 text-paper/80 transition-colors hover:text-paper"
                  >
                    <span>
                      <span className="numeral mr-3 text-xs text-accent">{o.n}</span>
                      {o.title}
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
      </section>
    </>
  );
}
