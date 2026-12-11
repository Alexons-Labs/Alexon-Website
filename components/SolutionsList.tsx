import Link from "next/link";
import { SERVICES, serviceHref } from "@/lib/services";

export const SOLUTIONS = SERVICES;

export default function SolutionsList() {
  return (
    <section className="band border-t border-line">
      <div className="shell">
        <p className="eyebrow reveal text-mid">What We Do</p>

        <ul className="mt-14 md:mt-20">
          {SOLUTIONS.map((s, i) => (
            <li
              key={s.n}
              className="reveal"
              style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
            >
              <div className="grid items-start gap-x-10 gap-y-6 border-t border-line py-12 md:grid-cols-12 md:py-14">
                <span className="numeral text-sm text-mid md:col-span-1">
                  {s.n}
                </span>

                <div className="md:col-span-5">
                  <h2 className="display text-2xl md:text-[2rem]">{s.title}</h2>
                  <p className="mt-5 max-w-[44ch] text-dark">{s.lead}</p>
                  <Link href={serviceHref(s)} className="eyebrow link-sweep group mt-6 inline-flex items-center gap-2 text-accent">
                    Explore {s.short} <span className="arrow arrow-x">&#8594;</span>
                  </Link>
                </div>

                <ul className="space-y-3 md:col-span-5 md:col-start-8">
                  {s.points.map((point) => (
                    <li key={point} className="flex items-baseline gap-3 text-dark">
                      <span aria-hidden className="arrow text-sm text-mid">
                        &#8594;
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
        <div className="rule" />
      </div>
    </section>
  );
}