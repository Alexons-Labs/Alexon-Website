/**
 * Single source of truth for case studies, used by the homepage
 * "Selected Work" section and the /work page.
 */
export interface CaseStudy {
  n: string;
  /** URL segment of the case-study page, /work/<slug>. */
  slug: string;
  type: "client" | "internal";
  title: string;
  category: string;
  status: "Live Production" | "In Development";
  summary: string;
  /** One line for compact cards (homepage). */
  tagline?: string;
  technologies: string[];
  image: string;
  alt: string;
  url?: string;
  github?: string;
  videoUrl?: string;
  highlights: string[];
}

export const PROJECTS: CaseStudy[] = [
  {
    n: "01",
    slug: "foodhub-cakes",
    type: "client",
    title: "FoodHub Cakes",
    tagline: "An online cake shop with a visual menu and a quick mobile checkout.",
    category: "E-commerce / Food",
    status: "Live Production",
    summary:
      "A bespoke culinary e-commerce platform engineered to showcase artisanal cakes and bakery products online. Built with a high-conversion visual menu, customer ordering flow, and an appetizing food-first shopping experience.",
    technologies: ["React", "Node.js", "Express", "Database", "Tailwind CSS"],
    image: "/images/foodhub.jpg",
    alt: "FoodHub Cakes artisanal bakery e-commerce showcase",
    url: "https://foodhubcakes.in/",
    videoUrl: "/videos/foodhub-website-full.mp4",
    highlights: [
      "Custom product catalog with high-fidelity food imagery",
      "Streamlined mobile checkout & order submission",
      "Real-time customer interaction and enquiry flows",
    ],
  },
  {
    n: "02",
    slug: "aurelia-villas",
    type: "client",
    title: "Aurelia Villas",
    tagline: "A luxury villa booking site presenting several estates in one place.",
    category: "Real Estate / Hospitality",
    status: "In Development",
    summary:
      "A luxury hospitality and villa reservation platform designed to present multiple premier estates in a single unified system. Features bespoke architectural photography, villa amenities, location mapping, and booking inquiry workflows.",
    technologies: ["React", "Next.js", "Tailwind CSS", "TypeScript", "Database"],
    image: "/images/aurelia.jpg",
    alt: "Aurelia Villas luxury private villa showcase interface",
    url: "https://aurelia-villas-nu.vercel.app/",
    videoUrl: "/videos/aurelia-walkthrough-1080p.mp4",
    highlights: [
      "Multi-property architecture showcase with day/night modes",
      "Interactive villa specification and facility breakdown",
      "Integrated booking and enquiry pipeline for guests",
    ],
  },
  {
    n: "03",
    slug: "bs-smart-solution",
    type: "client",
    title: "BS Smart Solution",
    category: "Business / Technology",
    status: "In Development",
    summary:
      "A corporate digital platform built to present smart industrial and enterprise solutions, strengthening corporate brand identity and client acquisition through a modern web presence.",
    technologies: ["React", "Next.js", "Web Technologies", "Responsive Architecture"],
    image: "/images/bs_smart.jpg",
    alt: "BS Smart Solution corporate technology website",
    url: "https://www.bs1solution.site/",
    highlights: [
      "Professional service hierarchy and technology positioning",
      "Fast load times and structured business inquiry pathways",
      "Clean corporate design system tailored for commercial clients",
    ],
  },
  {
    n: "04",
    slug: "edushield",
    type: "internal",
    title: "EduShield",
    tagline: "A secure learning platform with AI-assisted student support.",
    category: "EdTech / AI",
    status: "In Development",
    summary:
      "An intelligent educational ecosystem designed to provide students with a secure, structured digital learning environment. Centralizes academic resources, safeguards learning sessions, and automates student support through AI.",
    technologies: ["Web Technologies", "AI / Automation", "React", "Node.js"],
    image: "/images/edushield.jpg",
    alt: "EduShield secure digital education and AI support platform",
    url: "https://edushield-fawn.vercel.app/",
    github: "https://github.com/Kishore-kumar-17/EduSheild",
    highlights: [
      "Automated educational resource governance and indexing",
      "AI-assisted student query resolution & guidance workflows",
      "Secure student-first interface built for distraction-free learning",
    ],
  },
  {
    n: "05",
    slug: "resource-hub",
    type: "internal",
    title: "Resource Hub",
    category: "Productivity / Developer Tools",
    status: "In Development",
    summary:
      "A centralized developer and designer directory indexing top-tier engineering libraries, UI frameworks, AI tooling, and productivity resources in one searchable, high-utility dashboard.",
    technologies: ["React", "Next.js", "Tailwind CSS", "TypeScript"],
    image: "/images/resource_hub.jpg",
    alt: "Resource Hub developer and designer curated directory",
    url: "https://resource-hub-beta-lake.vercel.app/",
    highlights: [
      "Curated repository of developer, design, and AI tooling",
      "Instant search, category tagging, and direct resource links",
      "Designed for minimal latency and maximum builder utility",
    ],
  },
  {
    n: "06",
    slug: "ai-sale",
    type: "internal",
    title: "AI Sale",
    category: "AI / Sales Automation",
    status: "In Development",
    summary:
      "An autonomous AI sales architecture designed to accelerate commercial revenue pipelines through automated lead scoring, conversational qualification, CRM synchronization, and multi-step deal nurturing.",
    technologies: ["Python", "AI Agents", "Automation Workflows", "Web Technologies"],
    image: "/images/ai_sale.jpg",
    alt: "AI Sale autonomous lead handling and sales pipeline engine",
    github: "https://github.com/Kishore-kumar-17/AI-Sale",
    highlights: [
      "Automated lead qualification and predictive score assignment",
      "Conversational AI handling for real-time customer inquiries",
      "Seamless integration hooks with enterprise sales systems",
    ],
  },
];

/** The projects featured on the homepage, in display order. */
export const FEATURED = ["FoodHub Cakes", "Aurelia Villas", "EduShield"]
  .map((title) => PROJECTS.find((p) => p.title === title))
  .filter((p): p is CaseStudy => Boolean(p));

export const projectHref = (p: CaseStudy) => `/work/${p.slug}`;

export const projectBySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug);

/** The project after this one, wrapping round to the first. */
export const nextProject = (p: CaseStudy) => PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
