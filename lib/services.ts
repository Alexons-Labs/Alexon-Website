/**
 * The five services, one source for the Solutions story, the plain list,
 * the home Capabilities cards and each service's own page (/solutions/[slug]).
 *
 * Copy rule: describe what we do and how; no invented numbers, clients or
 * guarantees. Related work only points at real projects in lib/projects.ts.
 */

export type Service = {
  slug: string;
  n: string;
  title: string;
  /** Short label for cards and nav */
  short: string;
  lead: string;
  points: readonly string[];
  /** Search title and description for the service page */
  seoTitle: string;
  seoDescription: string;
  image: string;
  alt: string;
  /** Problems this service answers */
  problems: { title: string; body: string }[];
  /** What a client walks away with */
  deliverables: string[];
  /** Tools we reach for; left out where it would be guesswork */
  tools?: string[];
  /** Slugs from lib/projects.ts */
  related: string[];
  faq: { q: string; a: string }[];
};

/** The four steps every engagement follows, whatever the service. */
export const PROCESS = [
  {
    title: "Understand",
    body: "A first conversation about the problem, the people it affects and what success looks like. You get a written scope and estimate.",
    detail: [
      "A call to understand the goal, the users and any constraints",
      "A look at what already exists: tools, data, designs, code",
      "Honest advice, including when something is not worth building",
    ],
    outcome: "A written scope, plan and estimate",
  },
  {
    title: "Shape",
    body: "We design the approach and show it early: flows, prototypes or a first cut, so decisions are made on something real.",
    detail: [
      "User flows, screens or a working prototype, depending on the project",
      "Technical approach chosen for your situation, not by habit",
      "Feedback rounds before the full build begins",
    ],
    outcome: "An agreed design and approach",
  },
  {
    title: "Build",
    body: "Short cycles with regular check-ins. You see progress as it happens, not at the end.",
    detail: [
      "Work delivered in short cycles you can see and try",
      "Regular updates in plain language",
      "Testing on real devices, phones first",
    ],
    outcome: "A working product, tested and ready",
  },
  {
    title: "Launch & support",
    body: "We ship it properly, hand over what you need to run it, and stay available as it grows.",
    detail: [
      "Launch, monitoring and fixes in the first weeks",
      "Handover of access, documentation and know-how",
      "Ongoing improvements if and when you need them",
    ],
    outcome: "A live product and a team that knows it",
  },
] as const;

/** Ways to work together; no prices here, those come with the written scope. */
export const ENGAGEMENTS = [
  {
    title: "Pilot",
    body: "A short, focused build that tests one idea or technology before you commit to more.",
    fit: "Good for: new ideas, AI experiments",
  },
  {
    title: "Project",
    body: "A defined scope, from first conversation to launch, with a plan and estimate agreed up front.",
    fit: "Good for: websites, apps, automations",
  },
  {
    title: "Ongoing",
    body: "Continued improvements, new features and support for something already running.",
    fit: "Good for: growing products, regular video work",
  },
] as const;

export const PRINCIPLES = [
  { title: "Scope in writing", body: "You know what is being built, and the plan, before work starts." },
  { title: "Progress you can see", body: "Short cycles and regular updates instead of a big reveal at the end." },
  { title: "Plain language", body: "Decisions explained clearly, without jargon." },
  { title: "Phones first", body: "Everything is designed and tested for small screens and slow networks." },
] as const;

export const SERVICES: Service[] = [
  {
    slug: "artificial-intelligence",
    n: "01",
    title: "Artificial Intelligence",
    short: "AI",
    lead: "Intelligent systems designed to automate, analyse and accelerate real-world workflows.",
    points: [
      "Turn raw data into decisions",
      "Automate repetitive work into done",
      "Personalise products at scale",
    ],
    seoTitle: "AI Development & AI Agents",
    seoDescription:
      "Alexons builds practical AI systems: AI agents, assistants and data tools that automate and accelerate real business workflows.",
    image: "/images/work_nexus.jpg",
    alt: "AI agent workflow system on a desktop screen",
    problems: [
      {
        title: "Work that needs judgement, done by hand",
        body: "Reading, sorting, replying and summarising take hours because they need some understanding, not just rules.",
      },
      {
        title: "Data you collect but never use",
        body: "Enquiries, documents and records pile up without turning into decisions or follow-ups.",
      },
      {
        title: "AI that stays a demo",
        body: "A promising prototype never becomes something your team can rely on every day.",
      },
    ],
    deliverables: [
      "AI agents and assistants built around a specific workflow",
      "Integrations with the tools and data you already use",
      "Guardrails, review steps and logging so results can be trusted",
      "A simple interface your team can actually use",
    ],
    tools: ["Python", "AI Agents", "LLM APIs", "Node.js", "React", "Automation Workflows"],
    related: ["ai-sale", "edushield"],
    faq: [
      {
        q: "Do we need a lot of data to start?",
        a: "Usually not. Many useful AI tools work on the documents, messages and records you already have. We look at what exists in the first conversation and tell you honestly what is possible.",
      },
      {
        q: "Can it connect to our existing systems?",
        a: "Yes. Most of our AI work is about fitting into existing tools, such as your CRM, email, spreadsheets or website, rather than replacing them.",
      },
      {
        q: "How do you keep the results reliable?",
        a: "We scope each system to a clear task, add review steps where a person should confirm the output, and log what it does so it can be checked and improved.",
      },
    ],
  },
  {
    slug: "software-digital-products",
    n: "02",
    title: "Software & Digital Products",
    short: "Websites & Apps",
    lead: "Scalable digital experiences and products built around users and business outcomes.",
    points: [
      "Web, mobile and internal products",
      "Platforms that grow with the business",
      "Design-led, outcome-first delivery",
    ],
    seoTitle: "Website & Web App Development",
    seoDescription:
      "Alexons designs and builds fast, modern websites, web apps and digital products with React and Next.js, built around your users and your business.",
    image: "/images/work_hero.jpg",
    alt: "Engineer working at a desk with large monitors in a studio",
    problems: [
      {
        title: "A site that does not reflect the business",
        body: "It looks dated, loads slowly on phones, and does not turn visitors into enquiries or orders.",
      },
      {
        title: "Processes held together by spreadsheets",
        body: "Orders, bookings or internal work live in scattered files instead of one tool built for the job.",
      },
      {
        title: "An idea with no product yet",
        body: "You know what you want to offer but need a team to design and build it properly.",
      },
    ],
    deliverables: [
      "Marketing sites, e-commerce and booking experiences",
      "Web applications, dashboards and internal tools",
      "Responsive design that works first on phones",
      "Performance, SEO foundations and analytics from day one",
    ],
    tools: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "Express"],
    related: ["foodhub-cakes", "aurelia-villas", "bs-smart-solution", "resource-hub"],
    faq: [
      {
        q: "Do you design as well as build?",
        a: "Yes. We handle the design and the engineering together, so what is designed is what gets built.",
      },
      {
        q: "Will we be able to update the site ourselves?",
        a: "If you need to, yes. We agree up front which content you want to manage and set it up so you can.",
      },
      {
        q: "How long does a project take?",
        a: "It depends on scope. After the first conversation we send a written plan with milestones, so you know the timeline before anything starts.",
      },
    ],
  },
  {
    slug: "automation",
    n: "03",
    title: "Automation",
    short: "Automation",
    lead: "Connecting technology, data and processes to eliminate repetitive work.",
    points: [
      "Workflow automation across teams",
      "Data pipelines that run themselves",
      "Systems that talk to each other",
    ],
    seoTitle: "Business Process & Workflow Automation",
    seoDescription:
      "Alexons automates repetitive business work: connecting your tools, moving data between systems and building workflows that run on their own.",
    image: "/images/work_vanguard.jpg",
    alt: "Data monitoring dashboard on a desktop screen",
    problems: [
      {
        title: "Copying the same data between tools",
        body: "Someone retypes details from forms into sheets, from sheets into invoices, from invoices into reports.",
      },
      {
        title: "Follow-ups that slip",
        body: "Leads, reminders and handoffs depend on someone remembering to do them.",
      },
      {
        title: "Reports built by hand every week",
        body: "Numbers are gathered manually from several places before anyone can act on them.",
      },
    ],
    deliverables: [
      "Mapped workflows showing where time is lost",
      "Automations that connect your forms, CRM, sheets, email and messaging",
      "Scheduled data pipelines and automatic reports",
      "Alerts and logs so you know everything ran",
    ],
    tools: ["Python", "Node.js", "APIs & Webhooks", "Automation Workflows", "AI Agents"],
    related: ["ai-sale", "edushield"],
    faq: [
      {
        q: "Which tools can you connect?",
        a: "Most tools with an API or export can be connected, including forms, CRMs, spreadsheets, email, messaging and payment systems. We confirm the specifics in the first conversation.",
      },
      {
        q: "What happens when something fails?",
        a: "Every automation we build logs what it does and raises an alert when a step fails, so nothing breaks silently.",
      },
      {
        q: "Should we automate or use AI?",
        a: "Rules-based automation is best when the steps are predictable; AI helps when a step needs reading or judgement. Many workflows use both, and we recommend the simplest option that works.",
      },
    ],
  },
  {
    slug: "experimentation",
    n: "04",
    title: "Experimentation",
    short: "Experimentation",
    lead: "Turning emerging technologies into practical products and opportunities.",
    points: [
      "Rapid prototyping and pilots",
      "Measured adoption of new technology",
      "Ideas pressure-tested before investment",
    ],
    seoTitle: "Rapid Prototyping & Technology Pilots",
    seoDescription:
      "Alexons builds rapid prototypes and pilots that test new technology and product ideas before you commit to a full build.",
    image: "/images/about.jpg",
    alt: "Hands assembling electronics on a workbench",
    problems: [
      {
        title: "Big bets on untested ideas",
        body: "A full build gets funded before anyone knows whether people want it or the technology can deliver.",
      },
      {
        title: "Not sure where new technology fits",
        body: "AI and other new tools are everywhere, but it is unclear which ones help your business.",
      },
      {
        title: "Decisions made on slides",
        body: "Teams debate ideas in documents when a working prototype would settle the question.",
      },
    ],
    deliverables: [
      "A working prototype or pilot focused on one key question",
      "A clear recommendation: build, change course, or stop",
      "A plan and estimate for the full build, if it is worth doing",
    ],
    tools: ["Next.js", "React", "Python", "AI Agents", "Rapid Prototyping"],
    related: ["resource-hub", "ai-sale"],
    faq: [
      {
        q: "What is the difference between a prototype and a product?",
        a: "A prototype answers a question quickly, such as will people use this or can the technology do it. A product is built to run reliably at scale. We are clear about which one you are getting.",
      },
      {
        q: "Can a prototype become the real product?",
        a: "Sometimes parts of it can. If the pilot proves the idea, we plan the full build and reuse what holds up.",
      },
    ],
  },
  {
    slug: "video-editing",
    n: "05",
    title: "Video Editing",
    short: "Video Editing",
    lead: "Cutting raw footage into finished, watchable stories — shaping pacing, captions, motion and sound so every second earns attention.",
    points: [
      "High-retention storytelling and pacing",
      "Dynamic captions, sound design and motion",
      "Multi-platform video assets tailored for engagement",
    ],
    seoTitle: "Video Editing for Brands & Creators",
    seoDescription:
      "Alexons edits raw footage into finished videos with strong pacing, captions, motion and sound, formatted for every platform.",
    image: "/images/work_omnipulse.jpg",
    alt: "Video editing timeline on a desktop screen",
    problems: [
      {
        title: "Footage that never gets finished",
        body: "Hours of recordings sit unused because editing takes time and skill your team does not have.",
      },
      {
        title: "Videos people scroll past",
        body: "Slow openings and flat pacing lose viewers in the first few seconds.",
      },
      {
        title: "One video, many formats",
        body: "Every platform wants a different length, ratio and caption style.",
      },
    ],
    deliverables: [
      "Edited videos with pacing built for attention",
      "Captions, titles, motion graphics and sound design",
      "Versions sized for each platform, from vertical shorts to widescreen",
    ],
    related: [],
    faq: [
      {
        q: "What do you need from us?",
        a: "Your raw footage and any brand assets such as logos, fonts and colours, plus a short brief on the audience and where the video will be published.",
      },
      {
        q: "Can you make short clips from long videos?",
        a: "Yes. We can cut long recordings such as talks, podcasts or walkthroughs into short clips for each platform.",
      },
    ],
  },
];

export const serviceHref = (s: Service) => `/solutions/${s.slug}`;
export const serviceBySlug = (slug: string) => SERVICES.find((s) => s.slug === slug);
