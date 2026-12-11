import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";
import { PROJECTS, projectBySlug } from "@/lib/projects";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Alexons";

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = projectBySlug((await params).slug);
  if (!p) return renderCard({ eyebrow: "Alexons", title: "Alexons" });
  return renderCard({ eyebrow: p.category, title: p.title, subtitle: p.tagline ?? p.summary, image: p.image });
}
