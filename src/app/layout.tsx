import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const globalStyles = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const themeColor = globalStyles.match(/--bg:\s*(#[\da-f]{6});/i)?.[1];

export const viewport: Viewport = { themeColor };

// Vercel sets this to the production domain on every build, previews included, so shared links never say localhost.
const siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "veyra-psi-eight.vercel.app"}`;
const title = "Who Killed My Salary? — VEYRA";
const description =
  "Your August salary walked into the room. By the 31st most of it was gone. Follow the case by torchlight and accuse a suspect.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "VEYRA",
  openGraph: {
    title,
    description,
    siteName: "VEYRA",
    type: "website",
    images: [{ url: "/veyra-social.jpg", width: 1200, height: 630, alt: "Who Killed My Salary? A chalk outline lit by a torch." }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/veyra-social.jpg"] },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="bg-background text-foreground font-sans antialiased">
        <main className="relative z-10">{children}</main>
      </body>
    </html>
  );
}
