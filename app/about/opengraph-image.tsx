import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Technology for what comes next · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "About", title: "Technology for what comes next", subtitle: "The company, the founders and what we value.", image: "/images/about.jpg" });
}
