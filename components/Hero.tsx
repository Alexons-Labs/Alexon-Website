import Link from "next/link";
import ParticleLogo from "./three/ParticleLogo";
import GradientCanvas from "./GradientCanvas";

export default function Hero() {
  return (
    <section className="relative flex min-h-[100svh] items-center pt-28 pb-16 md:pt-32 md:pb-20">
      <div className="shell grid w-full items-center gap-y-12 lg:grid-cols-12 lg:gap-x-12">
        <div className="intro-stagger lg:col-span-6">
          <p className="eyebrow text-mid" style={{ "--stagger": "0ms" } as React.CSSProperties}>
            Websites &middot; Apps &middot; AI &middot; Automation &middot; Video
          </p>

          <h1
            className="display mt-7 text-[clamp(2.75rem,6vw,6.25rem)]"
            style={{ "--stagger": "120ms" } as React.CSSProperties}
          >
            We Build
            <br />
            <span className="text-accent">What&rsquo;s Next.</span>
          </h1>

          <p
            className="lede mt-8 text-dark"
            style={{ "--stagger": "260ms" } as React.CSSProperties}
          >
            Websites, apps and AI automation for growing businesses, designed,
            built and launched by one team.
          </p>

          <div
            className="mt-10 flex flex-wrap items-center gap-4"
            style={{ "--stagger": "380ms" } as React.CSSProperties}
          >
            <Link href="/work" className="btn btn-solid group">
              See our work
              <span className="arrow arrow-x">&#8594;</span>
            </Link>
            <Link href="/contact" className="btn btn-ghost group">
              Start a project
              <span className="arrow arrow-ne">&#8599;</span>
            </Link>
          </div>
        </div>

        <div className="intro-stagger lg:col-span-6">
          <GradientCanvas
            fluid
            className="flex aspect-[5/4] w-full items-center justify-center rounded-[1.75rem] text-paper"
            style={{ "--stagger": "200ms" } as React.CSSProperties}
          >
            <ParticleLogo />
            <Link
              href="/work"
              className="absolute bottom-4 left-4 inline-flex items-center gap-2.5 rounded-full bg-paper py-2.5 pr-4 pl-3 text-sm text-ink transition-transform duration-300 hover:-translate-y-0.5 sm:bottom-5 sm:left-5"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              Now live: <strong className="font-semibold">FoodHub Cakes</strong>
            </Link>
          </GradientCanvas>
        </div>
      </div>
    </section>
  );
}
