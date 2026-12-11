import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";
import { POSTS, postBySlug } from "@/lib/insights";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Alexons";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = postBySlug((await params).slug);
  if (!p) return renderCard({ eyebrow: "Alexons", title: "Alexons" });
  return renderCard({ eyebrow: `Insights · ${p.tag}`, title: p.title, subtitle: p.excerpt, image: p.image });
}
