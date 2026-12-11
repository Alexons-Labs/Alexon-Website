import type { MetadataRoute } from "next";
import { PROJECTS, projectHref } from "@/lib/projects";
import { POSTS, postHref } from "@/lib/insights";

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
  ...PROJECTS.map(projectHref),
  ...POSTS.map(postHref),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `https://alexon.in${route}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
