import type { Metadata, Viewport } from 'next';
import { Open_Sans } from 'next/font/google';
import { Suspense } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';

import Providers from '@/providers';
import { Toaster } from '@/components/ui/sonner';

import './globals.css';

import Script from 'next/script';
import { StoreProvider } from '@/providers/store-provider';
import { AppLoader } from '@/components/app-loader';
import ConsoleSetup from '@/lib/logger';
import { IblDataHandler } from '@/components/ibl-data-handler';
import { ServiceWorkerProvider } from '@/components/service-worker-provider';
import { ChunkErrorRecovery } from '@/components/chunk-error-recovery';
import { AppUpdatePrompt } from '@/components/app-update-prompt';
import { SignInAgainPrompt } from '@/components/sign-in-again-prompt';
import { buildMetadata, getSiteUrl } from '@/lib/seo';
import { SiteJsonLd } from '@/components/seo/json-ld';

const openSans = Open_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-open-sans',
});

export async function generateMetadata(): Promise<Metadata> {
  // Root defaults: title template, canonical/OG base derived from the request
  // host, icons, manifest, and noindex-by-default. Public pages opt in to
  // indexing via buildMetadata({ index: true }) in their own generateMetadata.
  return buildMetadata({ root: true });
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563EB',
};

// The root layout resolves the active locale from cookies (see i18n/request.ts),
// which is a dynamic API. Force dynamic rendering app-wide so the build does not
// try to statically prerender pages — calling cookies() during static
// generation crashes the page-data collection worker. Cookie-based locale means
// nothing under this layout can be static anyway.
export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();
  const origin = await getSiteUrl();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Site-wide structured data (Organization + WebSite). Viewport, icons,
            and the manifest are emitted by the metadata/viewport exports. */}
        <SiteJsonLd origin={origin} />
        {/* Inline styles for the initial loader - a cover shown before React
            hydrates, so nothing unstyled flashes. It holds the SDK's
            WorkspaceLoader, plain SVG and CSS, so the skyline animates at once;
            pages hide the cover with hideInitialLoader() once they have
            something to show. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              #initial-loader {
                position: fixed;
                inset: 0;
                background: white;
                z-index: 9999;
                transition: opacity 0.2s ease-out;
              }
              #initial-loader.hidden {
                opacity: 0;
                pointer-events: none;
                visibility: hidden;
              }
            `,
          }}
        />
      </head>
      <body className={`${openSans.variable} antialiased`}>
        {/* Initial loader - shows immediately before React hydrates */}
        <div id="initial-loader">
          <AppLoader />
        </div>
        <ConsoleSetup />
        <Script src="/env.js" strategy="afterInteractive" />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <StoreProvider>
            <ChunkErrorRecovery />
            <ServiceWorkerProvider>
              <Suspense fallback={<AppLoader />}>
                <IblDataHandler />
                <Providers>{children}</Providers>
              </Suspense>
            </ServiceWorkerProvider>
          </StoreProvider>
          <Toaster />
          {/* Tauri only (renders nothing on the web): "a newer version is
              available" prompt — self-installs on desktop, opens the store
              page on mobile. */}
          <AppUpdatePrompt />
          <SignInAgainPrompt />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
