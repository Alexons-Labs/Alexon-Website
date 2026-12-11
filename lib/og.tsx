import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_VIEWBOX, MARK } from "@/lib/logo";

/**
 * Branded share cards (1200×630) for link previews on WhatsApp, LinkedIn, X
 * and the rest. Same language as the site and public/og.png: near-black grid,
 * the mark, a magenta eyebrow, the page's own title, and its picture on the
 * right where it has one. Rendered at build time for every static route.
 */
export const OG_SIZE = { width: 1200, height: 630 };
/** JPEG: photos in a PNG card run to ~450 KB; as JPEG they stay near 100 KB. */
export const OG_TYPE = "image/jpeg";

const root = process.cwd();
const font = (pkg: string, file: string) =>
  readFile(path.join(root, "node_modules", "@fontsource", pkg, "files", file));

async function picture(src?: string) {
  if (!src) return undefined;
  try {
    const buf = await readFile(path.join(root, "public", src));
    // Scale the photo to the panel (2x) so each card stays well under the
    // ~600 KB some apps, WhatsApp included, accept for previews. sharp ships
    // with Next; without it the original file is used.
    try {
      const sharp = (await import("sharp")).default;
      const small = await sharp(buf).resize(800, 1004, { fit: "cover" }).jpeg({ quality: 72 }).toBuffer();
      return `data:image/jpeg;base64,${small.toString("base64")}`;
    } catch {
      const type = src.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${buf.toString("base64")}`;
    }
  } catch {
    return undefined;
  }
}

/** First sentence when it fits, otherwise cut at a word with an ellipsis. */
function shorten(text: string, max = 120) {
  if (text.length <= max) return text;
  const first = text.match(/^.+?[.!?](\s|$)/)?.[0]?.trim();
  if (first && first.length <= max) return first;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[,:;]$/, "")}…`;
}

export async function renderCard({
  eyebrow,
  title,
  subtitle,
  image,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  image?: string;
}) {
  const [bold, medium, body, img] = await Promise.all([
    font("space-grotesk", "space-grotesk-latin-700-normal.woff"),
    font("space-grotesk", "space-grotesk-latin-500-normal.woff"),
    font("inter", "inter-latin-400-normal.woff"),
    picture(image),
  ]);

  const long = title.length > 34;
  const [vbX, vbY, vbW, vbH] = LOGO_VIEWBOX.split(" ").map(Number);

  const png = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0a0a0a",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          color: "#ffffff",
          fontFamily: "Inter",
          padding: 64,
        }}
      >
        {/* magenta glow */}
        <div
          style={{
            position: "absolute",
            right: -160,
            bottom: -220,
            width: 720,
            height: 720,
            borderRadius: 9999,
            background: "radial-gradient(circle at center, rgba(196,42,203,0.32) 0%, rgba(196,42,203,0.12) 40%, rgba(10,10,10,0) 70%)",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width={56} height={(56 * vbH) / vbW} viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}>
              <path d={MARK} fill="#ffffff" />
            </svg>
            <span style={{ fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, letterSpacing: 8 }}>ALEXONS</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", paddingRight: img ? 40 : 120 }}>
            <span
              style={{
                fontFamily: "Space Grotesk",
                fontWeight: 500,
                fontSize: 22,
                letterSpacing: 5,
                textTransform: "uppercase",
                color: "#d96ade",
              }}
            >
              {eyebrow}
            </span>
            <span
              style={{
                fontFamily: "Space Grotesk",
                fontWeight: 700,
                fontSize: long ? 56 : 72,
                lineHeight: 1.02,
                marginTop: 20,
                letterSpacing: -1.5,
              }}
            >
              {title}
            </span>
            {subtitle && (
              <span style={{ fontSize: 24, lineHeight: 1.4, marginTop: 22, color: "rgba(255,255,255,0.68)" }}>
                {shorten(subtitle)}
              </span>
            )}
          </div>

          <span style={{ fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 18, letterSpacing: 5, color: "rgba(255,255,255,0.5)" }}>
            WWW.ALEXON.IN
          </span>
        </div>

        {img && (
          <div
            style={{
              display: "flex",
              width: 400,
              height: 502,
              marginLeft: 24,
              borderRadius: 28,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.14)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" width={400} height={502} style={{ objectFit: "cover", width: 400, height: 502 }} />
          </div>
        )}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Space Grotesk", data: bold, weight: 700, style: "normal" },
        { name: "Space Grotesk", data: medium, weight: 500, style: "normal" },
        { name: "Inter", data: body, weight: 400, style: "normal" },
      ],
    },
  );

  try {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return png;
  }
}
