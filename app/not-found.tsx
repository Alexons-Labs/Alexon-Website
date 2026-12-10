import Link from "next/link";
import Lost404 from "@/components/Lost404";

export default function NotFound() {
  return (
    <section
      data-theme="dark"
      data-no-split
      className="on-dark relative flex min-h-[100svh] items-end overflow-hidden bg-ink pt-32 pb-20 text-paper md:items-center md:pb-24"
    >
      <Lost404 />
      <div className="shell pointer-events-none relative">
        <p className="eyebrow text-paper/55">404 &middot; Page not found</p>
        <h1 className="display display-lg mt-8">
          This Page
          <br />
          Doesn&rsquo;t Exist <span className="text-accent">Yet.</span>
        </h1>
        <p className="mt-10 max-w-[38ch] text-lg text-paper/70">
          The link may be old, or the page may still be on its way. Move your pointer to piece it
          back together.
        </p>
        <Link href="/" className="btn btn-solid pointer-events-auto group mt-12">
          Back to home
          <span className="arrow arrow-x">&#8594;</span>
        </Link>
      </div>
    </section>
  );
}
