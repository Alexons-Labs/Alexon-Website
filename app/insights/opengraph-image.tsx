import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Notes from the studio · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "Insights", title: "Notes from the studio", subtitle: "Performance, motion, 3D on the web and how we build." });
}
