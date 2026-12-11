import { NextResponse } from "next/server";

// Vercel rejects request bodies over ~4.5 MB before this route runs.
const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const honeypot = (formData.get("company_website") as string)?.trim() ?? "";
    if (honeypot) {
      // Quietly succeed to trap spambots
      return NextResponse.json({ ok: true });
    }

    const name = (formData.get("name") as string)?.trim() ?? "";
    const email = (formData.get("email") as string)?.trim() ?? "";
    const resume = formData.get("resume") as File | null;
    const role = ((formData.get("role") as string | null) ?? "").trim().slice(0, 80);

    if (!name || !email) {
      return NextResponse.json(
        { ok: false, error: "Please provide both your name and email." },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    if (!resume || !(resume instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please attach your resume file." },
        { status: 400 },
      );
    }

    if (resume.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "Resume file must be under 4 MB." },
        { status: 400 },
      );
    }

    const fileName = resume.name.toLowerCase();
    const isAllowed = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
    if (!isAllowed) {
      return NextResponse.json(
        { ok: false, error: "Only PDF, DOC, or DOCX formats are accepted." },
        { status: 400 },
      );
    }

    // Server-side logging / transactional provider staging
    console.info("[alexons/careers]", {
      name,
      email,
      role: role || "General",
      resumeName: resume.name,
      resumeSize: `${(resume.size / 1024).toFixed(1)} KB`,
      receivedAt: new Date().toISOString(),
    });

    const apiKey = process.env.RESEND_API_KEY;
    const rawTo = process.env.CONTACT_TO || "alexonlabs@gmail.com, alexonlabsofficial@gmail.com";
    const to = rawTo.includes(",") ? rawTo.split(",").map((s) => s.trim()) : rawTo;
    const from = process.env.RESEND_FROM || "Alexons <onboarding@resend.dev>";

    if (!apiKey) {
      console.warn("[alexons/careers] RESEND_API_KEY not set — application not sent");
      const displayEmail = Array.isArray(to) ? to[0] : to;
      return NextResponse.json(
        { ok: false, error: "Applications aren't being delivered yet. Please email your resume to " + displayEmail },
        { status: 503 },
      );
    }

    {
      try {
        const { Resend } = await import("resend");
        const resend = new Resend(apiKey);
        const arrayBuffer = await resume.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const { error } = await resend.emails.send({
          from,
          to,
          replyTo: email,
          subject: role ? `Application: ${role} from ${name}` : `Job Application / Resume from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\nRole: ${role || "General application"}\n\nAttached resume: ${resume.name}`,
          attachments: [
            {
              filename: resume.name,
              content: buffer,
            },
          ],
        });

        if (error) {
          console.error("[alexons/careers] resend error", error);
          return NextResponse.json(
            { ok: false, error: "Couldn't send your application right now. Please try again shortly." },
            { status: 502 },
          );
        }
      } catch (sendErr) {
        console.error("[alexons/careers] resend dispatch error", sendErr);
        return NextResponse.json(
          { ok: false, error: "Couldn't send your application right now. Please try again shortly." },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[alexons/careers/error]", err);
    return NextResponse.json(
      { ok: false, error: "An unexpected error occurred while processing your application." },
      { status: 500 },
    );
  }
}
