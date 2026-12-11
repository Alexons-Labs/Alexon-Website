/**
 * Insights: short engineering write-ups from the studio. Each post is plain
 * data (no MDX pipeline to maintain): a list of blocks rendered by the
 * article page. Add a post by adding an object to POSTS; the index, the
 * article page, the sitemap and the RSS-free "keep reading" link pick it up.
 *
 * Keep every claim checkable: numbers here come from our own measurements.
 */

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "stats"; items: { label: string; before: string; after: string }[] };

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
  tag: "Performance" | "Motion" | "3D & WebGL" | "Engineering" | "AI";
  image: string;
  alt: string;
  author: string;
  body: Block[];
};

export const POSTS: Post[] = [
  {
    slug: "first-screen-without-javascript",
    title: "Your first screen shouldn’t wait for JavaScript",
    excerpt:
      "Our inner pages took up to 13 seconds to show their headline on a slow phone. Nothing was slow to download: a scroll animation was holding the text back. Here is the fix.",
    date: "2026-12-11",
    tag: "Performance",
    image: "/images/work_horizon.jpg",
    alt: "Monitoring dashboard on a desktop screen",
    author: "Alexons Engineering",
    body: [
      {
        type: "p",
        text: "Scroll reveals are everywhere on modern sites: text fades and rises into place as it enters the screen. They usually work by hiding elements with CSS and letting a script add a class when an IntersectionObserver sees them. That script only runs after the page’s JavaScript has downloaded, parsed and hydrated.",
      },
      {
        type: "p",
        text: "On a fast laptop that gap is invisible. On a mid-range phone it is not. We tested our own site on a phone-sized screen with the processor slowed four times, and the headline and intro text of several pages stayed invisible for seconds, waiting for a script whose only job was to make them visible.",
      },
      { type: "h2", text: "What we measured" },
      {
        type: "p",
        text: "Largest Contentful Paint (LCP) is the moment the biggest piece of content on screen is drawn. Google treats anything over 2.5 seconds as needing work. These are our lab numbers before and after the change:",
      },
      {
        type: "stats",
        items: [
          { label: "Solutions", before: "13.0 s", after: "1.5 s" },
          { label: "Careers", before: "10.3 s", after: "1.75 s" },
          { label: "Contact", before: "9.0 s", after: "0.9 s" },
        ],
      },
      {
        type: "p",
        text: "The JavaScript itself was not heavy: each page loads around 100 to 125 KB compressed up front. The problem was ordering. The most important content on the page depended on the least important code.",
      },
      { type: "h2", text: "The fix: let CSS animate what is already on screen" },
      {
        type: "p",
        text: "The opening block of every page is on screen the moment it loads. There is nothing to observe. So for that block we replaced the script-triggered transition with a plain CSS animation that starts as soon as the HTML paints. When the script does arrive and adds its class, the end state is identical, so nothing jumps.",
      },
      {
        type: "list",
        items: [
          "The first section of each page animates from CSS, with the same easing and stagger as before.",
          "Everything further down still reveals on scroll, because there the observer is doing real work.",
          "On a first visit the animation waits for the intro to finish, so it is never wasted behind it.",
          "Visitors who ask for reduced motion get the content immediately, with no animation at all.",
        ],
      },
      { type: "h2", text: "The second fix: load 3D when it is about to be seen" },
      {
        type: "p",
        text: "Our pages use WebGL scenes built with three.js, about 150 KB compressed. Some of them started loading the moment a page opened, even when they sat far below the fold, competing with the first screen for the phone’s processor. Each scene now waits until it comes within 600 pixels of the viewport. Scroll towards it and it is ready; never scroll there and it never costs anything.",
      },
      {
        type: "quote",
        text: "Make the most important thing on the screen depend on the least code possible.",
      },
      {
        type: "p",
        text: "Neither fix removed a single animation. The site moves exactly as it did; it just stops making people wait for it.",
      },
    ],
  },
  {
    slug: "page-transitions-that-keep-the-thread",
    title: "Page transitions that keep the thread",
    excerpt:
      "When you tap a project on our site, its picture grows into the next page instead of the screen going blank. How the shared-element morph works, and what it took to make it reliable.",
    date: "2026-12-11",
    tag: "Motion",
    image: "/images/work_omnipulse.jpg",
    alt: "Video editing studio interface on a desktop screen",
    author: "Alexons Engineering",
    body: [
      {
        type: "p",
        text: "A normal page change is a cut: one screen disappears, a blank moment, another appears. Your eye has to find its place again. A shared-element transition keeps one thing on screen across the change. You tap a picture and it travels to where it lives on the next page, so you always know where you are.",
      },
      { type: "h2", text: "How it works" },
      {
        type: "list",
        items: [
          "On tap, we measure where the picture is on screen and place an exact copy above the page.",
          "The copy animates to the size and position of the next page’s header image over 850 ms, while a light veil fades in behind it.",
          "Partway through, at 260 ms, the next page is requested, so loading overlaps with the motion instead of following it.",
          "When the new page’s header image has finished decoding, the copy fades away and reveals the real thing underneath.",
        ],
      },
      {
        type: "p",
        text: "The last step matters most. If the copy disappeared on a timer, a slow network would show a gap or a half-loaded image. Waiting for the real image to be ready, with a five-second ceiling so nothing can get stuck, is what makes the hand-off invisible.",
      },
      { type: "h2", text: "One transition, many starting points" },
      {
        type: "p",
        text: "The same morph starts from a flat image in a list, a card on the home page, and from inside two WebGL scenes. For the 3D scenes there is no image element to measure, so we project the corners of the 3D object onto the screen to get its rectangle, then hand that to the same function. To the visitor it is one consistent gesture wherever they tap.",
      },
      { type: "h2", text: "Made for thumbs too" },
      {
        type: "p",
        text: "On phones the destination header is shorter, so the picture travels a shorter distance, and the 3D scenes pick the tapped object at the exact touch point rather than relying on hover. Visitors who ask for reduced motion skip the morph entirely and get an instant page change.",
      },
      {
        type: "quote",
        text: "A transition earns its place when it tells you where you came from and where you are going.",
      },
    ],
  },
  {
    slug: "3d-on-the-web-without-punishing-phones",
    title: "3D on the web without punishing phones",
    excerpt:
      "Rich WebGL scenes and mid-range phones can get along. The handful of rules we follow so the 3D on our site stays smooth, and stays out of the way when it should.",
    date: "2026-12-11",
    tag: "3D & WebGL",
    image: "/images/philosophy.jpg",
    alt: "Angular concrete monument under an open sky",
    author: "Alexons Engineering",
    body: [
      {
        type: "p",
        text: "Our site has several real-time scenes: a world that follows the visitor’s local time of day, a particle field that morphs between our services, a 3D corridor of projects, an orb that reacts as you type. Each one is a delight on a laptop and a risk on a phone. These are the rules that keep them honest.",
      },
      { type: "h2", text: "1. Never render pixels nobody can see" },
      {
        type: "p",
        text: "Modern phones have screens at three times the density of a laptop. Rendering WebGL at full density means nine times the pixels for a difference most people cannot see in motion. We cap the pixel ratio at 1.5 for most scenes, and drop the heaviest one to 1 on small screens.",
      },
      { type: "h2", text: "2. Stop when off screen" },
      {
        type: "p",
        text: "Every scene watches its own visibility. Scroll past it and its render loop stops completely; bring it back and it resumes. A page with five scenes only ever runs the one you are looking at.",
      },
      { type: "h2", text: "3. Load late" },
      {
        type: "p",
        text: "three.js and the scene code are split out of the main bundle and fetched only when a scene comes within 600 pixels of the screen. The first screen of every page renders without any of it.",
      },
      { type: "h2", text: "4. Always have a still version" },
      {
        type: "list",
        items: [
          "If the browser has no WebGL, the scene is simply left out and the page reads as a normal layout.",
          "If the visitor asks for reduced motion, scenes render a single still frame or are replaced by an image.",
          "Anything you can do with a 3D scene, like opening a project, you can also do with a plain link nearby.",
        ],
      },
      { type: "h2", text: "5. Test on the slow device, not the fast one" },
      {
        type: "p",
        text: "We test with a phone-sized screen and a processor slowed four times, because that is closer to what many visitors carry. If a scene is smooth there, it is smooth everywhere.",
      },
      {
        type: "quote",
        text: "3D should feel like part of the page, never like something the page is waiting for.",
      },
    ],
  },
];

export const postHref = (p: Post) => `/insights/${p.slug}`;
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);

/** Newest first; ties keep their order in POSTS. */
export const sortedPosts = () =>
  [...POSTS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

export const nextPost = (p: Post) => {
  const list = sortedPosts();
  return list[(list.indexOf(p) + 1) % list.length];
};

/** About 220 words a minute, never less than one. */
export const readMinutes = (p: Post) => {
  const words = p.body
    .map((b) =>
      b.type === "list"
        ? b.items.join(" ")
        : b.type === "stats"
          ? b.items.map((i) => i.label).join(" ")
          : b.text,
    )
    .join(" ")
    .split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
};

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
