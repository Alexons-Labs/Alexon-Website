import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "What we do · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "Solutions", title: "What we do", subtitle: "AI, software, automation, experimentation and video.", image: "/images/solutions.jpg" });
}
