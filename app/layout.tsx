import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans, Newsreader } from "next/font/google";
import { Providers } from "@/components/Providers";
import { TopNavbar } from "@/components/TopNavbar";
import { DisclosureFooter } from "@/components/DisclosureFooter";
import { GelatinCursor } from "@/components/GelatinCursor";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-newsreader",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "BriefReady — Epistemic Client Brief Reviewer",
  description:
    "Audit pasted client project inquiries without inventing facts. Separate Confirmed, Unclear, and Missing items with verified verbatim quotes.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
};

const themeInitScript = `
(function () {
  try {
    var raw = window.localStorage.getItem('briefready_settings_v1');
    var theme = 'light';
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.theme === 'dark' || parsed.theme === 'light')) {
        theme = parsed.theme;
      } else if (parsed && parsed.theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        theme = 'dark';
      }
    }
    document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${instrumentSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <Providers>
          <GelatinCursor />
          <TopNavbar />
          <div className="flex flex-1 flex-col">{children}</div>
          <DisclosureFooter />
        </Providers>
      </body>
    </html>
  );
}
