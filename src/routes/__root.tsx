import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { MessageSquare } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { ChatPanel } from "@/components/ChatPanel";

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

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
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
            onClick={() => {
              router.invalidate();
              reset();
            }}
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

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Growth Center — CampusFest 2025" },
      { name: "description", content: "Attendee growth analytics and campaign control center for CampusFest 2025 (Challenge A)." },
      { name: "author", content: "CampusFest 2025 Growth Team" },
      { property: "og:title", content: "Growth Center — CampusFest 2025" },
      { property: "og:description", content: "Attendee growth analytics and campaign control center for CampusFest 2025." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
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
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-30 border-b border-border bg-card px-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2 sm:h-12 sm:flex-nowrap sm:py-0">
            <div className="flex items-center justify-between gap-4 w-full sm:w-auto">
              <Link to="/" className="flex shrink-0 items-baseline gap-2">
                <span className="text-sm font-bold tracking-tight text-foreground">Growth Center</span>
                <span className="hidden font-mono text-[11px] text-muted-foreground md:inline">
                  CampusFest 2025 · Challenge A
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded border border-border bg-background px-2 text-xs font-medium text-foreground hover:bg-muted sm:hidden"
              >
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                Chat
              </button>
            </div>
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-1">
              <nav aria-label="Primary" className="flex items-center gap-1 text-xs">
                <Link
                  to="/"
                  activeOptions={{ exact: true }}
                  className="whitespace-nowrap rounded px-2 py-1 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:bg-accent [&.active]:text-foreground"
                >
                  Dashboard
                </Link>
                <Link
                  to="/campaigns"
                  className="whitespace-nowrap rounded px-2 py-1 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:bg-accent [&.active]:text-foreground"
                >
                  Campaigns & Tasks
                </Link>
                <Link
                  to="/definitions"
                  className="whitespace-nowrap rounded px-2 py-1 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:bg-accent [&.active]:text-foreground"
                >
                  Definitions
                </Link>
              </nav>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="hidden h-7 shrink-0 items-center gap-1.5 rounded border border-border bg-background px-2 text-xs font-medium text-foreground hover:bg-muted sm:inline-flex lg:hidden"
              >
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                Chat
              </button>
            </div>
          </div>
        </header>

        <div className="lg:pr-80 xl:pr-88">
          <main className="mx-auto max-w-[1280px] p-3 sm:p-4">
            <Outlet />
          </main>
        </div>

        <ChatPanel mobileOpen={chatOpen} onCloseMobile={() => setChatOpen(false)} />
        <Toaster position="bottom-left" />
      </div>
    </QueryClientProvider>
  );
}
