import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Things we have built · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "Work", title: "Things we have built", subtitle: "Client platforms, web apps and in-house products.", image: "/images/work_hero.jpg" });
}
