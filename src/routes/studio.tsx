import { logout } from "@netlify/identity";
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
} from "@tanstack/react-router";
import { ExternalLink, LogOut, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getStudioAccess } from "@/lib/catalog.functions";

export const Route = createFileRoute("/studio")({
  beforeLoad: async () => {
    const access = await getStudioAccess();
    if (!access.owner) throw redirect({ to: "/login" });
    return {
      owner: access.owner,
      live: access.live,
      liveUrl: access.liveUrl,
    };
  },
  head: () => ({
    meta: [
      { title: "Studio — Back Catalog" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudioLayout,
});

const tab =
  "rounded-sm px-1 py-1 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground data-[status=active]:underline data-[status=active]:decoration-primary data-[status=active]:underline-offset-8 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function StudioLayout() {
  const { owner, live, liveUrl } = Route.useRouteContext();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      window.location.assign("/");
    } catch {
      setSigningOut(false);
      toast.error("Couldn’t sign out. Please try again.");
    }
  }

  return (
    <div>
      <div className="border-b border-border/60 bg-card/40">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <nav aria-label="Studio" className="flex items-center gap-5">
            <span className="font-mono text-xs uppercase tracking-widest text-primary">
              Studio
            </span>
            <Link to="/studio" activeOptions={{ exact: true }} className={tab}>
              Projects
            </Link>
            <Link to="/studio/home" className={tab}>
              Front page
            </Link>
            <Link to="/studio/profile" className={tab}>
              Profile
            </Link>
            <Link to="/" className={`${tab} inline-flex items-center gap-1.5`}>
              View site <ExternalLink className="size-3" />
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden truncate font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground sm:inline">
              {owner.email}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              disabled={signingOut}
            >
              <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </div>
      </div>
      {!live && (
        <div
          role="note"
          className="border-b border-primary/40 bg-primary/10 text-foreground"
        >
          <div className="mx-auto flex max-w-content items-start gap-3 px-4 py-3 text-sm sm:px-6">
            <TriangleAlert
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            <p>
              <strong className="font-medium">
                This is a preview copy of your archive.
              </strong>{" "}
              <span className="text-muted-foreground">
                Projects, uploads and front-page changes made here stay on this
                preview and never reach your live site.
              </span>{" "}
              {liveUrl ? (
                <a
                  href={`${liveUrl}/studio`}
                  className="rounded-sm text-primary underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Open the Studio on your live site
                </a>
              ) : (
                <span className="text-muted-foreground">
                  Use the Studio on your live site instead.
                </span>
              )}
            </p>
          </div>
        </div>
      )}
      <Outlet />
    </div>
  );
}
