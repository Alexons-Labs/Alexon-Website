import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import ProcessTimeline from "@/components/ProcessTimeline";
import { ENGAGEMENTS, PRINCIPLES, PROCESS, SERVICES, serviceHref } from "@/lib/services";

export const metadata: Metadata = {
  title: "How We Work",
  description:
    "How Alexons runs a project: understand, shape, build, launch and support. Ways to work together and the principles behind every engagement.",
  alternates: {
    canonical: "/process",
  },
};

export default function ProcessPage() {
  return (
    <>
      <PageHero
        eyebrow="How we work"
        title={<>From First Call To Launch.</>}
        lede="Four steps, the same for every project, so you always know what is happening, what comes next and what you will have at the end."
      />

      {/* ---- The four steps -------------------------------------------------------------- */}
      <section className="band border-t border-line">
        <div className="shell">
          <ProcessTimeline steps={PROCESS} />
        </div>
      </section>

      {/* ---- Ways to work together ------------------------------------------------------- */}
      <section data-theme="dark" className="on-dark band bg-ink text-paper">
        <div className="shell">
          <p className="eyebrow reveal text-paper/60">Ways to work together</p>
          <ul className="mt-10 grid gap-4 md:mt-14 md:grid-cols-3">
            {ENGAGEMENTS.map((e, i) => (
              <li
                key={e.title}
                className="reveal flex flex-col rounded-2xl border border-white/10 p-6 md:p-8"
                style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
              >
                <h2 data-no-split className="display text-[clamp(1.6rem,3vw,2.25rem)]">
                  {e.title}
                </h2>
                <p className="mt-4 leading-relaxed text-paper/75">{e.body}</p>
                <p className="mt-auto pt-6 text-sm text-accent">{e.fit}</p>
              </li>
            ))}
          </ul>
          <p className="reveal mt-8 max-w-[60ch] text-sm text-paper/60">
            Every engagement starts the same way: a conversation, then a written scope and estimate before any work
            begins.
          </p>
        </div>
      </section>

      {/* ---- Principles ------------------------------------------------------------------ */}
      <section className="band">
        <div className="shell grid gap-y-10 md:grid-cols-12 md:gap-x-12">
          <p className="eyebrow reveal text-mid md:col-span-4">What you can count on</p>
          <ul className="grid gap-x-10 sm:grid-cols-2 md:col-span-8">
            {PRINCIPLES.map((p, i) => (
              <li
                key={p.title}
                className="reveal border-t border-line py-7"
                style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
              >
                <h3 data-no-split className="display text-xl">
                  {p.title}
                </h3>
                <p className="mt-3 leading-relaxed text-dark">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- Start ----------------------------------------------------------------------- */}
      <section className="band border-t border-line">
        <div className="shell">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <h2 className="display max-w-[16ch] text-[clamp(2rem,5vw,4rem)] leading-[1.02]">
              Ready for step one?
            </h2>
            <Link href="/contact" className="btn btn-solid group shrink-0">
              Start a conversation <span className="arrow arrow-ne">&#8599;</span>
            </Link>
          </div>
          <nav aria-label="Services" className="mt-14 flex flex-wrap gap-2">
            {SERVICES.map((s) => (
              <Link
                key={s.slug}
                href={serviceHref(s)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm transition-colors hover:border-accent hover:text-accent"
              >
                {s.title}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </>
  );
}
