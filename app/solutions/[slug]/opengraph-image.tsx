import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";
import { SERVICES, serviceBySlug } from "@/lib/services";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Alexons";

export function generateStaticParams() {
  return SERVICES.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = serviceBySlug((await params).slug);
  if (!p) return renderCard({ eyebrow: "Alexons", title: "Alexons" });
  return renderCard({ eyebrow: `Solutions · ${p.n}`, title: p.title, subtitle: p.lead, image: p.image });
}
