import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import CareersForm from "@/components/CareersForm";
import { HIRING_LOCATION, ROLES, roleBySlug, roleHref, type Role } from "@/lib/careers";
import { EMAIL } from "@/lib/nav";
import { SITE_URL } from "@/lib/site";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ROLES.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = roleBySlug((await params).slug);
  if (!r) return {};
  const description = `${r.title} at Alexons. ${r.body}`;
  return {
    title: `${r.title} · Careers`,
    description,
    alternates: { canonical: roleHref(r) },
    openGraph: { title: `${r.title} · Careers at Alexons`, description },
  };
}

/**
 * schema.org JobPosting, so the role can appear in Google's job search.
 * Google needs a location, so nothing is emitted until HIRING_LOCATION is set.
 */
function jobPosting(r: Role) {
  const loc = HIRING_LOCATION;
  if (!loc) return null;
  const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: r.title,
    description: `<p>${r.summary}</p><p>What you will do:</p>${list(r.doing)}<p>What you will bring:</p>${list(r.bring)}`,
    datePosted: r.posted,
    ...(r.employmentType ? { employmentType: r.employmentType } : {}),
    directApply: true,
    url: `${SITE_URL}${roleHref(r)}`,
    hiringOrganization: {
      "@type": "Organization",
      name: "Alexons",
      sameAs: SITE_URL,
      logo: `${SITE_URL}/logo.svg`,
    },
    ...(loc.kind === "remote"
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: loc.country },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: loc.locality,
              addressRegion: loc.region,
              addressCountry: loc.country,
              ...(loc.street ? { streetAddress: loc.street } : {}),
              ...(loc.postalCode ? { postalCode: loc.postalCode } : {}),
            },
          },
        }),
  };
}

export default async function RolePage({ params }: Params) {
  const r = roleBySlug((await params).slug);
  if (!r) notFound();
  const others = ROLES.filter((x) => x.slug !== r.slug);
  const ld = jobPosting(r);

  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}

      <PageHero
        eyebrow={`Careers · ${r.tag}`}
        title={<>{r.title}.</>}
        lede={r.summary}
        image={{ src: "/images/careers.jpg", alt: "The Alexons studio" }}
      />

      <section className="band border-t border-line">
        <div className="shell grid gap-y-14 md:grid-cols-2 md:gap-x-12">
          {[
            { label: "What you will do", items: r.doing },
            { label: "What you will bring", items: r.bring },
          ].map((block) => (
            <div key={block.label}>
              <h2 data-no-split className="eyebrow reveal text-mid">
                {block.label}
              </h2>
              <ul className="mt-6">
                {block.items.map((item, i) => (
                  <li
                    key={item}
                    className="reveal grid grid-cols-[2.25rem_1fr] items-baseline gap-x-3 border-t border-line py-5 last:border-b"
                    style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties}
                  >
                    <span className="numeral text-sm text-accent">0{i + 1}</span>
                    <span className="leading-relaxed text-dark">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="band border-t border-line bg-off">
        <div className="shell">
          <div className="flex flex-wrap items-baseline justify-between gap-6">
            <p className="eyebrow reveal text-mid">Apply for this role</p>
            <a
              href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Application: ${r.title}`)}`}
              className="eyebrow link-sweep text-mid"
            >
              Or email {EMAIL}
            </a>
          </div>
          <CareersForm roles={ROLES.map((x) => x.title)} role={r.title} />
        </div>
      </section>

      {others.length > 0 && (
        <section data-theme="dark" className="on-dark band bg-ink text-paper">
          <div className="shell">
            <div className="flex items-baseline justify-between gap-6">
              <p className="eyebrow text-paper/60">Other open roles</p>
              <Link href="/careers" className="eyebrow link-sweep text-paper/60">
                All careers
              </Link>
            </div>
            <ul className="mt-8 grid gap-x-8 sm:grid-cols-2">
              {others.map((o) => (
                <li key={o.slug} className="border-b border-white/10">
                  <Link
                    href={roleHref(o)}
                    className="group flex min-h-[44px] items-center justify-between gap-4 py-5 text-paper/80 transition-colors hover:text-paper"
                  >
                    <span>
                      <span className="display text-xl md:text-2xl">{o.title}</span>
                      <span className="mt-1 block text-sm text-paper/50">{o.tag}</span>
                    </span>
                    <span aria-hidden className="arrow arrow-x">
                      &#8594;
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
