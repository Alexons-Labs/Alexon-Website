"use client";

import { usePathname } from "next/navigation";
import Contact from "./Contact";

/** Pages that already end with the contact section themselves. */
const HAS_OWN = new Set(["/", "/contact"]);

/**
 * The home page's contact section, repeated above the footer on every other
 * page, so each page ends with the same way to start a project. On a service
 * page the form starts with that service chosen.
 */
export default function SiteContact() {
  const pathname = usePathname() ?? "/";
  if (HAS_OWN.has(pathname)) return null;
  const service = pathname.match(/^\/solutions\/([^/]+)/)?.[1];
  return <Contact key={pathname} service={service} />;
}
