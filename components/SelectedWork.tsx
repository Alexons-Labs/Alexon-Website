import Link from "next/link";
import Image from "next/image";
import { FEATURED, PROJECTS, projectHref } from "@/lib/projects";
import ProjectRing from "./three/ProjectRing";

const RING_ITEMS = PROJECTS.map((p) => ({
  title: p.title,
  href: projectHref(p),
  image: `/_next/image?url=${encodeURIComponent(p.image)}&w=1080&q=75`,
}));

export default function SelectedWork() {
  return (
    <section className="band border-t border-line">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow reveal text-mid">Selected Work</p>
            <h2 className="display display-md mt-5">
              <span className="reveal-line">
                <span>Things We&rsquo;ve Built.</span>
              </span>
            </h2>
          </div>
          <Link href="/work" className="eyebrow link-sweep group reveal inline-flex items-center gap-2">
            All {PROJECTS.length} projects
            <span className="arrow arrow-x">&#8594;</span>
          </Link>
        </div>

        <ProjectRing items={RING_ITEMS} />

        <ul className="mt-12 grid gap-x-7 gap-y-14 md:mt-16 md:grid-cols-2 lg:grid-cols-3">
          {FEATURED.map((p, i) => (
            <li
              key={p.title}
              className="reveal"
              style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}
            >
              <Link href={projectHref(p)} data-morph data-cursor="View" className="group block">
                <div data-morph-box className="reveal-mask relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-line bg-off">
                  <Image
                    src={p.image}
                    alt={p.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  {p.videoUrl && (
                    <span
                      aria-hidden
                      className="absolute right-4 bottom-4 flex h-12 w-12 items-center justify-center rounded-full bg-paper text-sm text-ink shadow-sm transition-colors duration-300 group-hover:bg-accent group-hover:text-paper"
                    >
                      &#9654;
                    </span>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <span className="eyebrow text-mid">{p.category}</span>
                  {p.status === "Live Production" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs text-ink">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      Live
                    </span>
                  ) : (
                    <span className="rounded-full border border-line bg-off px-2.5 py-0.5 text-xs text-dark">
                      In development
                    </span>
                  )}
                </div>
                <h3 className="display mt-3 text-[1.75rem] transition-colors duration-300 group-hover:text-accent">
                  {p.title}
                </h3>
                <p className="mt-2 max-w-[42ch] text-dark">{p.tagline ?? p.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
