import Link from "next/link";

const STEPS = [
  {
    n: "01",
    title: "Explore",
    body: "Understand the problem, the people and the constraints before anything is built.",
  },
  {
    n: "02",
    title: "Build",
    body: "Prototype fast, test with real users, iterate until it holds up.",
  },
  {
    n: "03",
    title: "Launch",
    body: "Ship it, measure it, and keep improving with real-world feedback.",
  },
] as const;

export default function Approach({ heading = false }: { heading?: boolean }) {
  return (
    <section data-theme="dark" className="on-dark bg-ink text-paper">
      <div className="shell band">
        <p className="eyebrow reveal text-white/50">How We Work</p>
        {heading && (
          <h2 className="display display-lg mt-6">
            <span className="reveal-line">
              <span>Ideas Need</span>
            </span>
            <span className="reveal-line" style={{ "--reveal-delay": "110ms" } as React.CSSProperties}>
              <span className="text-accent">Execution.</span>
            </span>
          </h2>
        )}
        <div className="mt-16 grid gap-y-14 md:grid-cols-3 md:gap-x-10">
          {STEPS.map((s, i) => (
            <div
              key={s.n}
              className="reveal border-t border-white/20 pt-7"
              style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}
            >
              <p className="numeral text-5xl text-accent">{s.n}</p>
              <h3 className="display mt-6 text-2xl">{s.title}</h3>
              <p className="mt-4 max-w-[30ch] text-white/70">{s.body}</p>
            </div>
          ))}
        </div>
        <Link href="/process" className="eyebrow link-sweep group reveal mt-14 inline-flex items-center gap-2 text-paper">
          See how we work <span className="arrow arrow-x">&#8594;</span>
        </Link>
      </div>
    </section>
  );
}