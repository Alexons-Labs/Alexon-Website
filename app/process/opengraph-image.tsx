import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "From first call to launch · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "How we work", title: "From first call to launch", subtitle: "Four steps, the same for every project." });
}
