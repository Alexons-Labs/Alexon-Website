/**
 * The scroll journey: reaching the end of one of these pages carries the
 * visitor into the next, with no footer in between. It ends on Contact, the
 * only page of the journey that shows the footer. Every page outside the
 * journey (case studies, services, roles, articles, legal) keeps its footer.
 */
export type Stop = { href: string; label: string; image?: string };

export const JOURNEY: Record<string, Stop> = {
  "/": { href: "/work", label: "Our Work", image: "/images/work_hero.jpg" },
  "/work": { href: "/solutions", label: "Solutions", image: "/images/solutions.jpg" },
  "/solutions": { href: "/about", label: "About Us", image: "/images/about.jpg" },
  "/about": { href: "/careers", label: "Careers", image: "/images/careers.jpg" },
  "/careers": { href: "/insights", label: "Insights", image: "/images/work_horizon.jpg" },
  "/insights": { href: "/contact", label: "Contact" },
};

/** A page that hands on to the next one instead of ending with the footer. */
export const continuesJourney = (pathname: string | null) => !!pathname && pathname in JOURNEY;
