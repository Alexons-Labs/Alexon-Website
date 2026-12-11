import { OG_SIZE, OG_TYPE, renderCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Have an idea? Let’s build it. · Alexons";

export default function Image() {
  return renderCard({ eyebrow: "Contact", title: "Have an idea? Let’s build it.", subtitle: "Tell us about your project." });
}
