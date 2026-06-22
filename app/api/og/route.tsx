import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { decodeWrapped } from "@/lib/wrapped";
import { spinePalette } from "@/lib/theme";

const C = {
  paper: "#f4ecd8",
  paperLight: "#fbf6ea",
  ink: "#2a2420",
  inkSoft: "#5c5147",
  inkFaint: "#8a7d6c",
  wood: "#6e4a2f",
  woodDark: "#3d2918",
  brass: "#be8a32",
  leather: "#7c3b34",
  line: "#d9c9a6",
};

/** Load a woff served from /public/fonts (satori supports woff). */
async function localFont(file: string, origin: string): Promise<ArrayBuffer> {
  return fetch(`${origin}/fonts/${file}`).then((r) => r.arrayBuffer());
}

export async function GET(req: NextRequest) {
  const d = decodeWrapped(req.nextUrl.searchParams) ?? {
    year: new Date().getFullYear(),
    booksRead: 0,
    pagesRead: 0,
    topGenres: [],
    levelName: "First Page",
  };

  const origin = req.nextUrl.origin;
  const [frauncesData, interData] = await Promise.all([
    localFont("fraunces.woff", origin),
    localFont("inter.woff", origin),
  ]);
  const fonts = [
    { name: "Fraunces", data: frauncesData, weight: 600 as const, style: "normal" as const },
    { name: "Inter", data: interData, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: interData, weight: 600 as const, style: "normal" as const },
  ];

  // hero cover → inline data URI so satori never has to fetch (and can't fail)
  let heroImg: string | undefined;
  if (d.heroCover) {
    try {
      const r = await fetch(d.heroCover);
      if (r.ok) {
        const b = Buffer.from(await r.arrayBuffer()).toString("base64");
        heroImg = `data:${r.headers.get("content-type") ?? "image/jpeg"};base64,${b}`;
      }
    } catch {
      // skip cover
    }
  }

  const spines = Math.min(Math.max(d.booksRead, 6), 30);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: C.paper,
          backgroundImage: `linear-gradient(135deg, ${C.paperLight} 0%, ${C.paper} 55%)`,
          fontFamily: "Inter",
          color: C.ink,
        }}
      >
        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 5, color: C.inkSoft, fontWeight: 600 }}>
            MY BOOKSHELF
          </div>
          <div style={{ display: "flex", background: C.wood, color: C.paperLight, borderRadius: 999, padding: "10px 22px", fontSize: 22, fontWeight: 600 }}>
            {`${d.year} Wrapped`}
          </div>
        </div>

        {/* main */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Fraunces", fontSize: 150, fontWeight: 600, lineHeight: 1, color: C.ink }}>
              {String(d.booksRead)}
            </div>
            <div style={{ display: "flex", fontSize: 30, color: C.inkSoft, marginTop: 8 }}>
              {`books read · ${d.pagesRead.toLocaleString()} pages`}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              {d.topGenres.slice(0, 3).map((g) => (
                <div key={g} style={{ display: "flex", border: `1px solid ${C.line}`, borderRadius: 999, padding: "6px 16px", fontSize: 20, color: C.inkSoft }}>
                  {g}
                </div>
              ))}
            </div>
          </div>

          {heroImg ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={heroImg} width={176} height={264} alt="" style={{ borderRadius: 8, objectFit: "cover", boxShadow: "0 10px 30px rgba(61,41,24,0.3)" }} />
              <div style={{ display: "flex", fontSize: 18, color: C.inkFaint, marginTop: 10 }}>
                Top read
              </div>
            </div>
          ) : null}
        </div>

        {/* mini shelf + level */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 80 }}>
            {Array.from({ length: spines }).map((_, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flex: 1,
                  height: 40 + ((i * 53) % 38),
                  borderRadius: "3px 3px 0 0",
                  background: spinePalette[i % spinePalette.length],
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", height: 4, background: C.woodDark, borderRadius: 4, marginTop: 3 }} />
          <div style={{ display: "flex", fontSize: 26, color: C.leather, fontWeight: 600, marginTop: 18 }}>
            {`Level: ${d.levelName}`}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}
