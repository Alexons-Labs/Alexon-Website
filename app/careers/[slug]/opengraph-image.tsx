import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";
import { ROLES, roleBySlug } from "@/lib/careers";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Careers at Alexons";

export function generateStaticParams() {
  return ROLES.map((r) => ({ slug: r.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const r = roleBySlug((await params).slug);
  if (!r) return renderCard({ eyebrow: "Careers", title: "Build the future with us" });
  return renderCard({ eyebrow: "We're hiring", title: r.title, subtitle: r.body, image: "/images/careers.jpg" });
}
