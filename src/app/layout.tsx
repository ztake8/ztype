import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { createClient } from "@/lib/supabase-server";
import { CallProvider } from "@/context/CallContext";
import CallOverlay from "@/components/call/CallOverlay";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "sonner";

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://ztype.com"),
  title: {
    default: "ZTYPE | Best Secure Chat App in India & World",
    template: "%s | ZTYPE",
  },
  description: "ZTYPE is the world's most secure messaging app, proudly made for India and the globe. Experience military-grade encryption, crystal clear P2P calling, and a secure document vault. The #1 alternative to WhatsApp for privacy.",
  keywords: [
    "Best Chat App India",
    "Secure Messaging India",
    "Private Calling App",
    "Encrypted File Sharing",
    "ZTYPE India",
    "WhatsApp Alternative",
    "Secure Business Chat",
    "End-to-End Encryption",
    "Privacy Focused Messenger",
    "Indian Chat App",
    "Secure Vault"
  ],
  authors: [{ name: "ZTYPE Team" }],
  creator: "ZTYPE",
  publisher: "ZTYPE",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/ztype-logo-pro.png", type: "image/png" },
    ],
    apple: [
      { url: "/ztype-logo-pro.png" },
    ],
    shortcut: ["/ztype-logo-pro.png"],
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: "en_IN",
    url: "https://ztype.com",
    title: "ZTYPE | #1 Secure Chat & Calling App in India",
    description: "Join the revolution of secure communication. ZTYPE offers military-grade encryption for your messages, calls, and documents. The best choice for privacy in India and worldwide.",
    siteName: "ZTYPE",
    images: [
      {
        url: "/ztype-logo-pro.png",
        width: 1200,
        height: 630,
        alt: "ZTYPE Secure Messaging India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZTYPE | Best Secure Chat App",
    description: "Military-grade encryption for your messages, calls, and documents. The #1 secure alternative for India and the world.",
    images: ["/ztype-logo-pro.png"],
    creator: "@ztype",
  },
  applicationName: "ZTYPE",
  appleWebApp: {
    capable: true,
    title: "ZTYPE",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/ztype-logo-pro.png" type="image/png" sizes="any" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "SoftwareApplication",
                  "name": "ZTYPE",
                  "applicationCategory": "CommunicationApplication",
                  "operatingSystem": "Web, iOS, Android",
                  "offers": {
                    "@type": "Offer",
                    "price": "0",
                    "priceCurrency": "USD"
                  },
                  "description": "ZTYPE is the world's most secure messaging app, offering military-grade encryption for messages, calls, and files. The top choice for privacy-conscious users in India and globally.",
                  "aggregateRating": {
                    "@type": "AggregateRating",
                    "ratingValue": "4.9",
                    "ratingCount": "5000"
                  }
                },
                {
                  "@type": "Organization",
                  "name": "ZTYPE",
                  "url": "https://ztype.com",
                  "logo": "https://ztype.com/ztype-logo-pro.png",
                  "areaServed": ["India", "World"],
                  "sameAs": [
                    "https://twitter.com/ztype",
                    "https://instagram.com/ztype"
                  ]
                }
              ]
            })
          }}
        />
      </head>
      <body className="antialiased min-h-screen transition-colors duration-300 bg-black text-white">
        <ThemeProvider>
          <ErrorBoundary>
            <CallProvider currentUserId={user?.id}>
              {/* Global Background Mesh */}
              <div className="fixed inset-0 -z-10 bg-mesh opacity-80" />

              {children}
              <CallOverlay />
              <Toaster position="top-center" theme="dark" />
            </CallProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  );
}
