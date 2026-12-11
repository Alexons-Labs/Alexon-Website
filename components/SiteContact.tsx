"use client";

import { usePathname } from "next/navigation";
import Contact from "./Contact";
import { continuesJourney } from "@/lib/journey";

/**
 * The home page's contact section, repeated above the footer on pages outside
 * the scroll journey, so each ends with the same way to start a project. Home
 * and Contact have it already, and the other journey pages lead on to Contact.
 * On a service page the form starts with that service chosen.
 */
export default function SiteContact() {
  const pathname = usePathname() ?? "/";
  if (pathname === "/contact" || continuesJourney(pathname)) return null;
  const service = pathname.match(/^\/solutions\/([^/]+)/)?.[1];
  return <Contact key={pathname} service={service} />;
}
