import type { Metadata, Viewport } from "next";

import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CandidateAuthProvider } from "@/context/CandidateAuthContext";
import { EmployerAuthProvider } from "@/context/EmployerAuthContext";
import { PortalThemeProvider } from "@/context/PortalThemeContext";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/context/ToastContext";
import { Toaster } from "react-hot-toast";
import { SplashScreen } from "@/components/SplashScreen";

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://www.gojobsync.com'),
  title: {
    default: 'GoJobSync | Top IT & Engineering Job Portal in India',
    template: '%s | GoJobSync – India Job Portal',
  },
  description:
    'GoJobSync is a leading job portal in India. Search thousands of jobs in IT, Engineering, Sales, Finance & more. Apply online instantly. Employers: post jobs & find top talent today.',
  keywords: [
    'job portal India',
    'find jobs India',
    'apply for jobs online',
    'IT jobs India',
    'engineering jobs',
    'sales jobs',
    'finance jobs',
    'job vacancy India',
    'job search India',
    'recruitment platform India',
    'top job portal',
    'GoJobSync',
    'jobs in Chennai',
    'jobs in Bangalore',
    'jobs in Hyderabad',
    'jobs in Mumbai',
    'fresher jobs India',
    'work from home jobs India',
    'software developer jobs',
    'data science jobs India',
    'hire talent India',
    'post jobs India',
    'free job posting',
    'jobs',

  ],
  authors: [{ name: 'GoJobSync', url: 'https://www.gojobsync.com' }],
  creator: 'GoJobSync',
  publisher: 'GoJobSync',
  category: 'Jobs & Careers',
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
  icons: {
    icon: '/loooo.jpeg',
    shortcut: '/loooo.jpeg',
    apple: '/loooo.jpeg',
  },
  openGraph: {
    title: 'GoJobSync – Find Jobs in India | Top Job Portal',
    description:
      'Search thousands of jobs in IT, Engineering, Sales, Finance & more across India. Apply online instantly on GoJobSync.',
    url: 'https://www.gojobsync.com',
    siteName: 'GoJobSync',
    images: [
      {
        url: '/loooo.jpeg',
        width: 1200,
        height: 630,
        alt: 'GoJobSync – India Top Job Portal',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GoJobSync – Find Jobs in India | Top Job Portal',
    description:
      'Search thousands of jobs in IT, Engineering, Sales, Finance & more across India. Apply online instantly.',
    images: ['/loooo.jpeg'],
    site: '@gojobsync',
    creator: '@gojobsync',
  },
  verification: {
    google: 'JH1koYWVAU0cZR0o76BTtE_x3e7agrL0xn5XTXklBTs',
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://www.gojobsync.com/#website',
        url: 'https://www.gojobsync.com',
        name: 'GoJobSync',
        description: 'Leading job portal in India. Find IT, Engineering, Sales & Finance jobs.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: 'https://www.gojobsync.com/careers?search={search_term_string}',
          },
          'query-input': 'required name=search_term_string',
        },
        inLanguage: 'en-IN',
      },
      {
        '@type': 'Organization',
        '@id': 'https://www.gojobsync.com/#organization',
        name: 'GoJobSync',
        url: 'https://www.gojobsync.com',
        logo: {
          '@type': 'ImageObject',
          url: 'https://www.gojobsync.com/loooo.jpeg',
          width: 512,
          height: 512,
        },
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-9789569391',
          contactType: 'Customer Service',
          areaServed: 'IN',
          availableLanguage: ['English', 'Tamil'],
        },
        sameAs: [
          'https://www.linkedin.com/company/113295960/',
        ],
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Crizone Business Center, Ambattur OT',
          addressLocality: 'Chennai',
          addressRegion: 'Tamil Nadu',
          postalCode: '600053',
          addressCountry: 'IN',
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="antialiased font-sans"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Script src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit" strategy="afterInteractive" />
        <Script id="google-translate-init" strategy="afterInteractive">
          {`
            function googleTranslateElementInit() {
              new google.translate.TranslateElement({pageLanguage: 'en', autoDisplay: false}, 'google_translate_element');
            }
          `}
        </Script>

        {/* Google Analytics */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-V3V71XSR53" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive" dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-V3V71XSR53');
          `
        }} />

        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive" dangerouslySetInnerHTML={{
          __html: `
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-WD3S5W42');
          `
        }} />
        {/* Automatic Turbopack / Webpack Chunk Load Recovery */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('error', function(event) {
                var msg = event && (event.message || '');
                if (typeof msg === 'string' && (msg.includes('ChunkLoadError') || msg.includes('Failed to load chunk'))) {
                  var key = 'chunk_reload_guard';
                  var lastReload = sessionStorage.getItem(key);
                  var now = Date.now();
                  if (!lastReload || (now - parseInt(lastReload, 10)) > 8000) {
                    sessionStorage.setItem(key, now.toString());
                    window.location.reload();
                  }
                }
              }, true);
            `,
          }}
        />
        <style dangerouslySetInnerHTML={{
          __html: `
          body { top: 0 !important; }
          .skiptranslate iframe, .goog-te-banner-frame { display: none !important; }
          #google_translate_element { display: none !important; }
          .goog-text-highlight { background-color: transparent !important; box-shadow: none !important; }
        `}} />
      </head>
      <body className="min-h-screen flex flex-col" suppressHydrationWarning>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WD3S5W42"
            height="0" width="0" style={{ display: 'none', visibility: 'hidden' }}></iframe>
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <div id="google_translate_element"></div>
        <SplashScreen />
        <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" enableSystem={false} value={{ light: 'light', dark: 'light' }}>
          <PortalThemeProvider>
            <CandidateAuthProvider>
              <EmployerAuthProvider>
                <ToastProvider>
                  <AuthProvider>{children}</AuthProvider>
                </ToastProvider>
                <Toaster position="top-right" />
              </EmployerAuthProvider>
            </CandidateAuthProvider>
          </PortalThemeProvider>
        </ThemeProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
