"use client";

import { usePathname } from "next/navigation";
import { continuesJourney } from "@/lib/journey";

/** Leaves the footer out on journey pages, which hand on to the next page instead. */
export default function FooterGate({ children }: { children: React.ReactNode }) {
  return continuesJourney(usePathname()) ? null : <>{children}</>;
}
