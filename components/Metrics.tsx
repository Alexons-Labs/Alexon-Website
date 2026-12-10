import RollingNumber from "./RollingNumber";

const METRICS = [
  { value: "05", label: "Core Capabilities", detail: "AI, Software, Automation, Experimentation, Video" },
  { value: "06", label: "Projects & Products", detail: "Client platforms and in-house products, from pilot to production" },
  { value: "03", label: "Client Platforms", detail: "Built for businesses across food, hospitality and technology" },
] as const;

export default function Metrics() {
  return (
    <section className="border-t border-line py-20 md:py-28">
      <div className="shell grid gap-y-12 sm:grid-cols-3 sm:gap-x-12">
        {METRICS.map((m, i) => (
          <div
            key={m.label}
            className="reveal"
            style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}
          >
            <p className="numeral text-6xl text-accent md:text-7xl">
              <RollingNumber value={m.value} />
            </p>
            <p className="eyebrow mt-4 text-ink">{m.label}</p>
            <p className="mt-2 text-sm text-mid">{m.detail}</p>
          </div>
        ))}
      </div>
      <div className="shell mt-14">
        <div className="rule" />
      </div>
    </section>
  );
}
