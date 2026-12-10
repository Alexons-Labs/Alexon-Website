import EstYear from "./EstYear";

const FOUNDERS = [
  {
    n: "01",
    name: "M S Arul",
    role: "Founder & CEO",
    body: "Founded Alexons and leads the company's direction, choosing the problems worth solving and the vision behind them.",
  },
  {
    n: "02",
    name: "Kishore Kumar R",
    role: "Co-Founder & CTO",
    body: "Co-founded Alexons and leads engineering, turning ambitious ideas into shipped, working technology.",
  },
] as const;

export default function Founders() {
  return (
    <>
      <EstYear />
      <section data-theme="dark" className="band bg-ink pt-16 text-paper md:pt-24">
      <div className="shell">
        <p className="eyebrow reveal text-paper/60">The Founders</p>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:mt-12 md:grid-cols-2">
          {FOUNDERS.map((f, i) => (
            <li
              key={f.n}
              className="reveal bg-ink p-8 md:p-12"
              style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}
            >
              <span className="numeral text-sm text-accent">{f.n}</span>
              <h3 className="display mt-6 text-3xl md:text-4xl">{f.name}</h3>
              <p className="eyebrow mt-3 text-paper/60">{f.role}</p>
              <p className="mt-6 max-w-[42ch] text-paper/80">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
      </section>
    </>
  );
}
