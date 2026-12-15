import { getStore } from "@netlify/blobs";
import { and, eq, inArray, isNull, lt, or } from "drizzle-orm";

import { db } from "../../db/index";
import { projects, uploads } from "../../db/schema";
import { isProductionDeploy } from "./deploy-context.server";

/**
 * Server-only access to uploaded files.
 *
 * Production writes to the `archive-files` store. Every other context (Deploy
 * Previews, branch deploys, local dev) writes to `archive-files-preview` but can
 * still read production files, so a preview copy of the catalog shows real
 * covers without ever being able to delete them.
 */

export type UploadRow = typeof uploads.$inferSelect;

const PRODUCTION_STORE = "archive-files";
const PREVIEW_STORE = "archive-files-preview";

const isProduction = isProductionDeploy;

function ownStore() {
  return getStore({
    name: isProduction() ? PRODUCTION_STORE : PREVIEW_STORE,
    consistency: "strong",
  });
}

function otherStore() {
  return getStore({
    name: isProduction() ? PREVIEW_STORE : PRODUCTION_STORE,
    consistency: "strong",
  });
}

export const chunkKey = (id: string, index: number) =>
  `files/${id}/${String(index).padStart(6, "0")}`;

export async function putChunk(id: string, index: number, data: ArrayBuffer) {
  await ownStore().set(chunkKey(id, index), data);
}

export async function getChunk(
  id: string,
  index: number,
): Promise<ArrayBuffer | null> {
  const key = chunkKey(id, index);
  return (
    (await ownStore().get(key, { type: "arrayBuffer" })) ??
    (await otherStore().get(key, { type: "arrayBuffer" }))
  );
}

/** Indexes of the chunks that are missing from storage. */
export async function missingChunks(row: UploadRow): Promise<number[]> {
  const { blobs } = await ownStore().list({ prefix: `files/${row.id}/` });
  const present = new Set(blobs.map((b) => b.key));
  const missing: number[] = [];
  for (let i = 0; i < row.chunkCount; i++) {
    if (!present.has(chunkKey(row.id, i))) missing.push(i);
  }
  return missing;
}

/** Streams every chunk of an upload in order. */
export function streamUpload(row: UploadRow): ReadableStream<Uint8Array> {
  let index = 0;
  return new ReadableStream({
    async pull(controller) {
      if (index >= row.chunkCount) {
        controller.close();
        return;
      }
      const chunk = await getChunk(row.id, index++);
      if (!chunk) {
        controller.error(new Error("A piece of this file is missing."));
        return;
      }
      controller.enqueue(new Uint8Array(chunk));
    },
  });
}

/** Deletes upload rows and the chunks this environment owns. */
export async function deleteUploads(rows: UploadRow[]) {
  if (rows.length === 0) return;
  const store = ownStore();
  for (const row of rows) {
    const { blobs } = await store.list({ prefix: `files/${row.id}/` });
    await Promise.all(blobs.map((b) => store.delete(b.key)));
  }
  await db.delete(uploads).where(
    inArray(
      uploads.id,
      rows.map((r) => r.id),
    ),
  );
}

export async function getUpload(id: string) {
  const [row] = await db.select().from(uploads).where(eq(uploads.id, id));
  return row ?? null;
}

/**
 * Removes uploads that never finished or were never saved to a project, once
 * they're a day old.
 */
export async function cleanUpAbandonedUploads() {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const stale = await db
    .select()
    .from(uploads)
    .where(
      and(
        lt(uploads.createdAt, dayAgo),
        or(eq(uploads.status, "uploading"), isNull(uploads.projectId)),
      ),
    )
    .limit(25);
  await deleteUploads(stale);
}

/**
 * Links a saved project to exactly the uploads it references, and deletes
 * uploads the project no longer uses.
 */
export type UploadRef = { id: string; purpose: "cover" | "vault" | "audio" };

export async function syncProjectUploads(
  projectId: number,
  referenced: UploadRef[],
) {
  const ids = referenced.map((r) => r.id);
  const attached = await db
    .select()
    .from(uploads)
    .where(eq(uploads.projectId, projectId));
  await deleteUploads(attached.filter((row) => !ids.includes(row.id)));
  if (ids.length > 0) {
    await db.update(uploads).set({ projectId }).where(inArray(uploads.id, ids));
  }
}

/** Checks that every referenced upload exists, is finished and is used for the right purpose. */
export async function assertUploadsUsable(
  referenced: UploadRef[],
  projectId: number | null,
): Promise<Map<string, UploadRow>> {
  if (referenced.length === 0) return new Map();
  const rows = await db
    .select()
    .from(uploads)
    .where(
      inArray(
        uploads.id,
        referenced.map((r) => r.id),
      ),
    );
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const ref of referenced) {
    const row = byId.get(ref.id);
    if (
      !row ||
      row.status !== "ready" ||
      row.purpose !== ref.purpose ||
      (row.projectId !== null && row.projectId !== projectId)
    ) {
      throw new Error(
        "One of the uploaded files is missing or still uploading. Upload it again and save.",
      );
    }
  }
  return byId;
}

export async function deleteProjectUploads(projectId: number) {
  const rows = await db
    .select()
    .from(uploads)
    .where(eq(uploads.projectId, projectId));
  await deleteUploads(rows);
}

/** A slice of an upload: at most one stored piece, so responses stay small. */
export async function readRange(row: UploadRow, start: number, end: number) {
  const index = Math.floor(start / row.chunkSize);
  const chunk = await getChunk(row.id, index);
  if (!chunk) return null;
  const chunkStart = index * row.chunkSize;
  const last = Math.min(end, chunkStart + chunk.byteLength - 1);
  return {
    start,
    end: last,
    body: chunk.slice(start - chunkStart, last - chunkStart + 1),
  };
}

/** True when the upload belongs to a published project. */
export async function isOnPublicProject(row: UploadRow) {
  if (row.projectId === null) return false;
  const [project] = await db
    .select({ published: projects.published })
    .from(projects)
    .where(eq(projects.id, row.projectId));
  return Boolean(project?.published);
}
