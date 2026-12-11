import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";
import { PROJECTS, projectHref } from "@/lib/projects";
import { POSTS, postHref } from "@/lib/insights";
import { SERVICES, serviceHref } from "@/lib/services";
import { ROLES, roleHref } from "@/lib/careers";

const ROUTES = [
  "",
  "/about",
  "/solutions",
  "/work",
  "/careers",
  "/contact",
  "/terms-and-conditions",
  "/privacy-policy",
  "/insights",
  "/process",
  ...PROJECTS.map(projectHref),
  ...POSTS.map(postHref),
  ...SERVICES.map(serviceHref),
  ...ROLES.map(roleHref),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
