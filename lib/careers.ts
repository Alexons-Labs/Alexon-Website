/**
 * Open roles, shared by the roles list, the role pages, the team
 * constellation, search and the sitemap.
 *
 * DRAFT COPY: "doing" and "bring" are a starting point written for the site.
 * Review them before relying on them, and keep `posted` honest: it is the
 * date the role went up, and Google shows it.
 */
export type Role = {
  slug: string;
  title: string;
  tag: string;
  /** One line for the roles list */
  body: string;
  /** A short paragraph for the top of the role page */
  summary: string;
  doing: string[];
  bring: string[];
  /** ISO date the role was posted */
  posted: string;
  /** schema.org employmentType values, e.g. FULL_TIME, INTERN. Leave out if undecided. */
  employmentType?: ("FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "INTERN")[];
};

/**
 * Where the roles are based. Google only lists a job when it knows where it
 * is, so the JobPosting data is left off every role page until this is set.
 *   - an office: { kind: "office", locality: "City", region: "State", country: "IN" }
 *   - remote:    { kind: "remote", country: "IN" }  (who may apply)
 */
export type HiringLocation =
  | { kind: "office"; locality: string; region: string; country: string; street?: string; postalCode?: string }
  | { kind: "remote"; country: string };

export const HIRING_LOCATION: HiringLocation | null = null;

export const ROLES: Role[] = [
  {
    slug: "ai-engineer",
    title: "AI Engineer",
    tag: "Engineering / AI",
    body: "Build intelligent systems that automate, analyse and accelerate real workflows.",
    summary:
      "You will design and ship the AI parts of client products: assistants, document and data pipelines, and the evaluation that proves they work before anyone relies on them.",
    doing: [
      "Turn a vague request into a working prototype within days, then into something dependable",
      "Build retrieval, extraction and agent workflows on top of language models",
      "Write the tests and evaluations that show when a model is good enough, and when it is not",
      "Explain trade-offs in cost, speed and accuracy to clients in plain words",
    ],
    bring: [
      "Strong Python or TypeScript, and things you have built that we can look at",
      "Hands-on work with language model APIs, embeddings or vector search",
      "The habit of measuring results instead of trusting a good demo",
      "Clear written communication",
    ],
    posted: "2026-12-11",
  },
  {
    slug: "product-engineer",
    title: "Product Engineer",
    tag: "Engineering / Product",
    body: "Own products end to end — from the first sketch to the shipped feature.",
    summary:
      "You will take features from a first conversation to production: shaping the idea, building the interface and the backend, and staying with it after launch.",
    doing: [
      "Build web and mobile products with React, Next.js and a typed backend",
      "Work directly with clients to decide what to build first",
      "Care about the details people notice: speed, motion, accessibility and copy",
      "Ship in small steps and keep production healthy",
    ],
    bring: [
      "Solid TypeScript and React, with shipped work to show",
      "Comfort across the stack: APIs, databases and deployment",
      "An eye for design and a reason behind your choices",
      "Ownership: you finish what you start",
    ],
    posted: "2026-12-11",
  },
  {
    slug: "automation-specialist",
    title: "Automation Specialist",
    tag: "Engineering / Automation",
    body: "Connect technology, data and processes so the repetitive work disappears.",
    summary:
      "You will find the manual, repeated work inside a business and replace it with reliable automations that connect the tools teams already use.",
    doing: [
      "Map how work actually flows through a team, step by step",
      "Build integrations and workflows between apps, spreadsheets, CRMs and APIs",
      "Add monitoring so failures are noticed and fixed, not discovered weeks later",
      "Document what you build so the client can run it",
    ],
    bring: [
      "Experience with workflow tools, scripting or APIs",
      "A methodical way of breaking down a messy process",
      "Comfort talking to non-technical teams",
      "Attention to the edge cases that break automations",
    ],
    posted: "2026-12-11",
  },
];

export const roleHref = (r: Pick<Role, "slug">) => `/careers/${r.slug}`;
export const roleBySlug = (slug: string) => ROLES.find((r) => r.slug === slug);
