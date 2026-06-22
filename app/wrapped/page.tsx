import type { Metadata } from "next";
import { decodeWrapped } from "@/lib/wrapped";
import { WrappedView } from "@/components/ui/WrappedView";

type SP = Record<string, string | string[] | undefined>;

function toParams(sp: SP): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") p.set(k, v);
  }
  return p;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const params = toParams(await searchParams);
  const data = decodeWrapped(params);
  if (!data) return { title: "Wrapped" };

  const ogUrl = `/api/og?${params.toString()}`;
  const title = `${data.year} in books — ${data.booksRead} read`;
  const description = `I read ${data.booksRead} books (${data.pagesRead.toLocaleString()} pages) this year on My Bookshelf.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogUrl] },
  };
}

export default async function WrappedPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const data = decodeWrapped(toParams(await searchParams));
  return <WrappedView paramData={data} />;
}
