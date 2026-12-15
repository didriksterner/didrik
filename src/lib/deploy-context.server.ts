/** Server-only: which kind of deploy is handling the request. */

export function deployContext(): string | undefined {
  const netlify = (
    globalThis as { Netlify?: { context?: { deploy?: { context?: string } } } }
  ).Netlify;
  return netlify?.context?.deploy?.context ?? process.env.CONTEXT;
}

/** True on the live site. Deploy Previews, branch deploys and local dev are copies. */
export function isProductionDeploy() {
  return deployContext() === "production";
}

/** Address of the live site, when Netlify provides it. */
export function liveSiteUrl(): string | null {
  return process.env.URL || null;
}
