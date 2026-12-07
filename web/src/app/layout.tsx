import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { brandIcon, brandName, currentSiteUrl, officialSiteUrl, siteDescription } from "@/lib/site";
import "./globals.css";
import "./design-system.css";

const themeScript = `
  try {
    var savedTheme = window.localStorage.getItem("chrome-mirror-theme");
    document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
`;

const interfaceFont = Inter({
  variable: "--font-interface",
  subsets: ["latin"],
});

const codeFont = JetBrains_Mono({
  variable: "--font-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(currentSiteUrl(process.env.NEXT_PUBLIC_APP_URL ?? officialSiteUrl)),
  title: {
    default: brandName,
    template: `%s | ${brandName}`,
  },
  description: siteDescription,
  icons: {
    icon: { url: brandIcon, type: "image/png", sizes: "256x256" },
    shortcut: brandIcon,
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: brandName,
    title: brandName,
    description: siteDescription,
    images: [
      {
        url: "/og-image.png?v=2",
        width: 1200,
        height: 630,
        alt: "Mirrivo — mirror what you do in one Chrome profile",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: brandName,
    description: siteDescription,
    images: ["/og-image.png?v=2"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${interfaceFont.variable} ${codeFont.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
