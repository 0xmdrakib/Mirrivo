import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://chromemirror.rakibhq.xyz",
  ),
  title: {
    default: "Chrome Mirror",
    template: "%s | Chrome Mirror",
  },
  description:
    "Mirror actions from one leader Chrome profile to up to 24 follower profiles.",
  icons: {
    icon: { url: "/brand-icon.png", type: "image/png", sizes: "256x256" },
    shortcut: "/brand-icon.png",
    apple: "/brand-icon.png",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Chrome Mirror",
    title: "Chrome Mirror",
    description:
      "Mirror actions from one leader Chrome profile to up to 24 follower profiles.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Chrome Mirror — mirror what you do in one Chrome profile",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Chrome Mirror",
    description:
      "Mirror actions from one leader Chrome profile to up to 24 follower profiles.",
    images: ["/og-image.png"],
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
