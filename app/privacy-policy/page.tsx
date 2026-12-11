import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { EMAIL } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy regarding user data, inquiries, and communication at Alexons.",
  alternates: {
    canonical: "/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={<>Privacy Policy.</>}
        lede="How we protect your privacy, handle project briefs, and manage communications."
      />

      <section className="band border-t border-line">
        <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-3">
            <p className="eyebrow text-mid">Last Updated: September 2026</p>
          </div>

          <div className="space-y-12 text-dark lg:col-span-8">
            <div>
              <h2 className="display text-2xl md:text-3xl">1. Information We Collect</h2>
              <p className="mt-4 leading-relaxed">
                We collect personal information that you voluntarily provide when submitting a project brief,
                contact inquiry, or career application. This may include your name, email address, the project details you
                choose to share, and resume attachments.
              </p>
              <p className="mt-4 leading-relaxed">
                We also measure how the site is used with Vercel Web Analytics and Speed Insights. They record
                anonymous, aggregated information such as pages viewed, country, device type and page loading speed. They do not
                use cookies and do not identify you personally. When you send an enquiry we count that it was sent and which
                service it was about, never your name, email or message.
              </p>
            </div>

            <div>
              <h2 className="display text-2xl md:text-3xl">2. How We Use Your Data</h2>
              <p className="mt-4 leading-relaxed">
                Collected information is strictly utilized to communicate with you regarding your inquiries,
                evaluate potential project collaborations, process job applications, and refine our service
                delivery. We never sell, rent, or trade your personal data to third parties.
              </p>
            </div>

            <div>
              <h2 className="display text-2xl md:text-3xl">3. Data Security &amp; Retention</h2>
              <p className="mt-4 leading-relaxed">
                Submissions are sent over an encrypted (HTTPS) connection and delivered to the Alexons team
                through a reputable email provider. Access is limited to the people who need it to respond. Information is retained only as long as necessary
                to fulfill project consultations or recruitment assessments.
              </p>
            </div>

            <div>
              <h2 className="display text-2xl md:text-3xl">4. Your Rights</h2>
              <p className="mt-4 leading-relaxed">
                You have the right to request access to the personal data we hold about you, request corrections,
                or request complete deletion of your records at any time.
              </p>
            </div>

            <div>
              <h2 className="display text-2xl md:text-3xl">5. Contact Our Privacy Team</h2>
              <p className="mt-4 leading-relaxed">
                If you have inquiries or requests regarding our privacy practices, reach us directly at{" "}
                <a href={`mailto:${EMAIL}`} className="link-sweep font-medium text-ink">
                  {EMAIL}
                </a>
                .
              </p>
            </div>

            <div className="pt-6">
              <Link href="/" className="btn btn-ghost group">
                Return to Home
                <span className="arrow arrow-x">&#8594;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
