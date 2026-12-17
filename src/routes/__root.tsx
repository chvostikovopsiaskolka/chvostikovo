import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import {
  ADDRESS,
  BUSINESS_DESCRIPTION,
  BUSINESS_NAME,
  EMAIL,
  FACEBOOK,
  INSTAGRAM,
  MAP_LINK,
  OPENING_HOURS,
  PHONE,
} from "@/content/site";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { captureTrafficAttribution } from "@/lib/traffic-source";
import { bindCtaTouchFeedback } from "@/lib/cta-touch-feedback";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error }: { error: Error }) {
  console.error(error);
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

import { CookieBanner } from "@/components/site/CookieBanner";
import { GoogleAnalytics } from "@/components/site/GoogleAnalytics";
import { GoogleTagManager } from "@/components/site/GoogleTagManager";
import { MetaPixel } from "@/components/site/MetaPixel";
import { ProductPageEnhancements } from "@/components/site/ProductPageEnhancements";
import { CookielessLandingTracker } from "@/components/site/CookielessLandingTracker";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "color-scheme", content: "only light" },
      { name: "author", content: "Chvostíkovo" },
      { property: "og:site_name", content: "Chvostíkovo" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "google-site-verification",
        content: "PjS5qDJ2x3jwAoiQo4bxq1kqQMxQg8IchMwc3KNiP4M",
      },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500..800&family=Poppins:wght@500;600;700;800&family=Nunito+Sans:wght@400;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: BUSINESS_NAME,
          description: BUSINESS_DESCRIPTION,
          url: "https://chvostikovo.sk",
          telephone: PHONE,
          email: EMAIL,
          image: "https://chvostikovo.sk/og-image.png",
          address: {
            "@type": "PostalAddress",
            streetAddress: ADDRESS.street,
            addressLocality: ADDRESS.city,
            postalCode: ADDRESS.postalCode,
            addressCountry: ADDRESS.countryCode,
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: "48.7139",
            longitude: "21.2581",
          },
          openingHoursSpecification: OPENING_HOURS.map((h) => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: h.dayOfWeek,
            opens: h.opens,
            closes: h.closes,
          })),
          sameAs: [FACEBOOK, INSTAGRAM, MAP_LINK],
          priceRange: "€€",
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const language = pathname.startsWith("/en/") ? "en" : "sk";
  // The public Hero is white; other routes retain their original warm cream.
  // Match the iOS Safari/Android top bar colour to avoid a harsh seam.
  const whiteHeroPaths = new Set([
    "/",
    "/psia-skolka-kosice",
    "/psia-skolka-pre-steniatka",
    "/strazenie-psov-kosice",
    "/en/dog-daycare-kosice",
    "/en/puppy-daycare-kosice",
  ]);
  const branded = ["/", "/en/dog-daycare-kosice", "/stojan-na-misky-pre-psa", "/target-na-cvicenie-pre-psov"].includes(pathname.replace(/\/$/, "") || "/") || /^\/(produkty|blog)(\/|$)/.test(pathname);
  const mobileThemeColor = branded || whiteHeroPaths.has(pathname) ? "#ffffff" : "#faf8f0";

  return (
    <html lang={language}>
      <head>
        <meta name="theme-color" content={mobileThemeColor} media="(max-width: 1023px)" />
        <HeadContent />
      </head>
      <body className={branded ? "site-brand" : undefined}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    captureTrafficAttribution();
    return bindCtaTouchFeedback();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <ProductPageEnhancements />
      <CookielessLandingTracker />
      <CookieBanner />
      <GoogleAnalytics />
      <GoogleTagManager />
      <MetaPixel />
    </QueryClientProvider>
  );
}
