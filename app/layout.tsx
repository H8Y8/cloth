import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from './providers';
import { ToastContainer } from '../components/ui/toast';

export const metadata: Metadata = {
  title: "VTON AI - Virtual Try-On",
  description: "AI-powered virtual clothing try-on for mobile devices",
  keywords: ["virtual try-on", "AI fashion", "clothing", "mobile", "PWA"],
  authors: [{ name: "VTON AI Team" }],
  creator: "VTON AI",
  publisher: "VTON AI",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://vton.ai'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "VTON AI - Virtual Try-On",
    description: "Try on clothes virtually with AI",
    url: 'https://vton.ai',
    siteName: 'VTON AI',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'VTON AI Virtual Try-On',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "VTON AI - Virtual Try-On",
    description: "Try on clothes virtually with AI",
    images: ['/twitter-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    apple: '/apple-touch-icon.png',
    shortcut: '/favicon.ico',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'VTON AI',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  // Enhanced iOS Safari optimizations
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="antialiased bg-gray-50 text-gray-900 min-h-screen"
      >
        <Providers>
          <div id="root" className="relative">
            {children}
          </div>
          <ToastContainer />
        </Providers>
        
        {/* iOS Safari PWA meta tags */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="VTON AI" />
        <meta name="format-detection" content="telephone=no" />
        
        {/* Additional PWA optimizations */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="application-name" content="VTON AI" />
        <meta name="msapplication-TileColor" content="#3b82f6" />
        <meta name="msapplication-tap-highlight" content="no" />
        
      </body>
    </html>
  );
}
