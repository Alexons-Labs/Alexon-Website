import { PROJECTS, projectHref } from "@/lib/projects";
import { SERVICES, serviceHref } from "@/lib/services";
import { POSTS, postHref } from "@/lib/insights";
import { ROLES, roleHref } from "@/lib/careers";

export type SearchItem = {
  kind: "Page" | "Service" | "Project" | "Insight" | "Role";
  title: string;
  href: string;
  /** One line shown under the title */
  hint: string;
  /** Extra words that should match but are not shown */
  terms?: string;
};

/**
 * Built on the server and handed to the search dialog as a small list:
 * titles, one-line hints and links only, never full article text, so every
 * page carries a few kilobytes at most.
 */
export function buildSearchIndex(): SearchItem[] {
  const pages: SearchItem[] = [
    { kind: "Page", title: "Home", href: "/", hint: "Alexons, technology for what comes next" },
    { kind: "Page", title: "Work", href: "/work", hint: "Projects and case studies", terms: "portfolio case studies clients" },
    { kind: "Page", title: "Solutions", href: "/solutions", hint: "The five services", terms: "services capabilities" },
    { kind: "Page", title: "How we work", href: "/process", hint: "From first call to launch", terms: "process steps pricing engagement pilot project" },
    { kind: "Page", title: "About", href: "/about", hint: "The company, founders and values", terms: "team founders story" },
    { kind: "Page", title: "Careers", href: "/careers", hint: "Open roles and how to apply", terms: "jobs hiring internship apply" },
    { kind: "Page", title: "Insights", href: "/insights", hint: "Notes from the studio", terms: "blog articles posts" },
    { kind: "Page", title: "Contact", href: "/contact", hint: "Start a project or ask a question", terms: "email phone whatsapp enquiry quote" },
  ];

  return [
    ...pages,
    ...SERVICES.map<SearchItem>((s) => ({
      kind: "Service",
      title: s.title,
      href: serviceHref(s),
      hint: s.lead,
      terms: [s.short, s.seoTitle, ...(s.tools ?? [])].join(" "),
    })),
    ...PROJECTS.map<SearchItem>((p) => ({
      kind: "Project",
      title: p.title,
      href: projectHref(p),
      hint: p.category,
      terms: [p.tagline ?? "", ...p.technologies].join(" "),
    })),
    ...POSTS.map<SearchItem>((p) => ({
      kind: "Insight",
      title: p.title,
      href: postHref(p),
      hint: p.tag,
      terms: p.excerpt,
    })),
    ...ROLES.map<SearchItem>((r) => ({
      kind: "Role",
      title: r.title,
      href: roleHref(r),
      hint: r.tag,
      terms: `job career hiring apply ${r.body}`,
    })),
  ];
}
