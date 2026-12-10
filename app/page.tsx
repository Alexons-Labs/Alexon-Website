import Hero from "@/components/Hero";
import SelectedWork from "@/components/SelectedWork";
import World from "@/components/World";
import Marquee from "@/components/Marquee";
import Approach from "@/components/Approach";
import Metrics from "@/components/Metrics";
import Contact from "@/components/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <World />
      <SelectedWork />
      <Marquee />
      <Approach heading />
      <Metrics />
      <Contact />
    </>
  );
}
