import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import SolutionsStory from "@/components/SolutionsStory";
import Approach from "@/components/Approach";

export const metadata: Metadata = {
  title: "Solutions",
  description:
    "Artificial intelligence, software & digital products, automation, experimentation and video editing — the capabilities Alexons builds around.",
  alternates: {
    canonical: "/solutions",
  },
};

export default function SolutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title={<>What We Do.</>}
        lede="Five capabilities, one way of working: understand the problem, build the right thing, and ship it properly."
        image={{
          src: "/images/solutions.jpg",
          alt: "Alexons Intelligent AI Systems & Digital Solutions",
        }}
      />
      <SolutionsStory />
      <Approach />
    </>
  );
}