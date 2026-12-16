import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { IdleTimeoutGuard } from "@/components/kipit/IdleTimeoutGuard";
import appCss from "../styles.css?url";
import { themeBootstrapScript } from "@/lib/theme";
import { authGateBeforeLoad } from "@/lib/auth-guard";
import { fetchKyc, isAuthenticated, restoreSession, tierNumber } from "@/lib/api";
import { hydrateLiveBalances } from "@/lib/live-balances";
import { setBvnPendingReview, setKycTier } from "@/lib/kyc-state";
import { refreshWalletFromApi } from "@/lib/wallet-balance";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const homeTo = isAuthenticated() ? "/home" : "/";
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
            to={homeTo}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {isAuthenticated() ? "Go home" : "Go to Kipit"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  const homeHref = isAuthenticated() ? "/home" : "/";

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
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href={homeHref}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {isAuthenticated() ? "Go home" : "Go to Kipit"}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    await authGateBeforeLoad(location.pathname);
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Kipit — Invest with clarity" },
      {
        name: "description",
        content: "Kipit is the investment platform for Nigerians: transparent rates, secure plans and a wallet built for growth.",
      },
      { name: "author", content: "Kipit" },
      { property: "og:title", content: "Kipit — Invest with clarity" },
      {
        property: "og:description",
        content: "Transparent rates, secure investment plans and a wallet built for growth.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@500;600;700;800&family=Sora:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&family=Outfit:wght@300;400;500;600;700&family=Urbanist:wght@400;500;600;700;800&family=Bricolage+Grotesque:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter+Tight:wght@400;500;600;700;800&family=Onest:wght@400;500;600;700;800&family=Figtree:wght@400;500;600;700;800;900&family=Schibsted+Grotesk:wght@400;500;600;700;800;900&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    void import("@/lib/api").then((m) => m.fetchAppConfig().catch(() => undefined));
    void import("@/lib/invest-data").then((m) => m.hydrateInvestRatesFromApi());
    void import("@/lib/explore-data").then((m) => m.hydrateExploreFromApi());
    void (async () => {
      const ok = await restoreSession();
      if (!ok && !isAuthenticated()) return;
      void refreshWalletFromApi();
      void hydrateLiveBalances();
      void fetchKyc()
        .then((kyc) => {
          setKycTier(tierNumber(kyc.tier));
          const pending =
            tierNumber(kyc.tier) < 1 &&
            (kyc.status === "PENDING_REVIEW" || kyc.status === "IN_PROGRESS") &&
            Boolean(kyc.profile?.bvn);
          setBvnPendingReview(pending);
        })
        .catch(() => undefined);
    })();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <IdleTimeoutGuard />
      <Outlet />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
