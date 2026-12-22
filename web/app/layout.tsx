import type { Metadata, Viewport } from "next";
import { Readex_Pro } from "next/font/google";
import { Providers } from "@/components/Providers";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

// Self-hosted at build time: no third-party request, no font-swap flash.
// A variable font, so every weight comes from one file.
const readex = Readex_Pro({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-readex",
});

const title = `${SITE_NAME}: ${SITE_TAGLINE}`;

// The icons, the manifest and the sharing image are files in this folder
// (icon.svg, apple-icon.png, manifest.ts, opengraph-image.png), which Next.js
// links up by itself.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "ar_AR",
    siteName: SITE_NAME,
    title,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#060b20",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // `|| undefined`, not the bare value: the Docker build sets this to "" when
  // no ID is given, and `"" && <script>` would put an empty text node in
  // <head>. That fails hydration, React re-renders the whole document on the
  // client, and the stylesheet links are lost: the page shows unstyled.
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || undefined;
  return (
    <html lang="ar" dir="rtl" className={readex.variable}>
      <head>
        {gaId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
            ></script>
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', ${JSON.stringify(gaId)});
                `,
              }}
            />
          </>
        )}
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
