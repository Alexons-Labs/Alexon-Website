import Link from "next/link";
import { CAPABILITIES } from "@/lib/capabilities";
import { SERVICES, serviceHref } from "@/lib/services";


export default function Capabilities() {
  return (
    <section id="capabilities" className="band border-t border-line bg-off">
      <div className="shell">
        <p className="eyebrow reveal text-mid">What We Do</p>
        <h2 className="display display-md mt-5 max-w-[16ch]">
          <span className="reveal-line">
            <span>Five ways we help</span>
          </span>
          <span className="reveal-line" style={{ "--reveal-delay": "100ms" } as React.CSSProperties}>
            <span>you build.</span>
          </span>
        </h2>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-5">
          {CAPABILITIES.map((item, i) => (
            <li
              key={item.n}
              className="reveal"
              style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
            >
              <Link
                href={(() => { const s = SERVICES.find((x) => x.n === item.n); return s ? serviceHref(s) : "/solutions"; })()}
                data-tilt
                className="group flex h-full flex-col gap-3 rounded-2xl border border-line bg-paper p-6 hover:border-accent"
              >
                <span className="numeral text-sm font-bold text-accent">{item.n}</span>
                <h3 className="display text-[1.375rem]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-dark">{item.body}</p>
                <span aria-hidden className="arrow arrow-x mt-auto pt-3 text-lg">
                  &#8594;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
