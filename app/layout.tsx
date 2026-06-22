import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import SceneCanvas from "@/components/three/SceneCanvas";
import { Hud } from "@/components/hud/Hud";

// Editorial serif for display/headings
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

// Humanist sans for body / UI
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "My Bookshelf — your reading, in 3D",
    template: "%s · My Bookshelf",
  },
  description:
    "A cozy 3D library that grows as you read. Add books, write reviews, level up, and share a beautiful reading recap.",
  applicationName: "My Bookshelf",
  authors: [{ name: "My Bookshelf" }],
  openGraph: {
    title: "My Bookshelf — your reading, in 3D",
    description:
      "A cozy 3D library that grows as you read. Add books, level up, and share your reading recap.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4ecd8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-dvh overflow-x-hidden">
        <SceneCanvas />
        <Hud />
        <div className="pointer-events-none relative z-20">{children}</div>
      </body>
    </html>
  );
}
