import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Build the future with us · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "Careers", title: "Build the future with us", subtitle: "Open roles and how to apply.", image: "/images/careers.jpg" });
}
