import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  getOwner,
  loadArtist,
  loadHomeContent,
  loadProjects,
  readOwnerEmail,
  toProject,
} from "./catalog.server";
import { isProductionDeploy, liveSiteUrl } from "./deploy-context.server";
import { db } from "../../db/index";
import { projects } from "../../db/schema";
import { eq } from "drizzle-orm";

/** Everything the public pages need: the artist profile and published projects, newest first. */
export const getCatalog = createServerFn({ method: "GET" }).handler(
  async () => {
    const [artist, rows] = await Promise.all([
      loadArtist(),
      loadProjects({ includeDrafts: false }),
    ]);
    // Picks pointing at drafts resolve to null, so they never leak.
    const home = await loadHomeContent(rows);
    return { artist, home, projects: rows.map(toProject) };
  },
);

/** One project page. Drafts are only returned to the Studio owner, as a preview. */
export const getProjectPage = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(120) }))
  .handler(async ({ data }) => {
    const [row] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, data.slug));
    if (!row) return null;
    const isOwner = Boolean(await getOwner());
    if (!row.published && !isOwner) return null;
    return { project: toProject(row), draft: !row.published, isOwner };
  });

/** Sign-in page state: whether the Studio has been claimed and whether you're its owner. */
export const getStudioAccess = createServerFn({ method: "GET" }).handler(
  async () => {
    const owner = await getOwner();
    return {
      claimed: owner ? true : Boolean(await readOwnerEmail()),
      owner: owner ? { email: owner.email } : null,
      /** False on Deploy Previews and local dev, whose edits never reach the live site. */
      live: isProductionDeploy(),
      liveUrl: liveSiteUrl(),
    };
  },
);
