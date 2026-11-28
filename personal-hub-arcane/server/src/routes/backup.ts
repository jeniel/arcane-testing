import { Router } from "express";
import { prisma, delegates, collectionNames, modelKeys } from "../db";
import { sanitize } from "../collections";
import { asyncHandler, HttpError } from "../http";
import { createZip } from "../zip";

export const backupRouter = Router();

async function exportEverything() {
  const data: Record<string, unknown[]> = {};
  for (const name of collectionNames) {
    data[name] = await delegates[name].findMany({ orderBy: { created_date: "asc" } });
  }
  return data;
}

/** JSON backup: every collection, ready to re-import. */
backupRouter.get(
  "/export",
  asyncHandler(async (_req, res) => {
    res.json({ exported_at: new Date().toISOString(), data: await exportEverything() });
  })
);

/** ZIP backup: data.json plus every public media file that can be fetched. */
backupRouter.get(
  "/export.zip",
  asyncHandler(async (_req, res) => {
    const data = await exportEverything();
    const entries: { name: string; data: Buffer }[] = [
      { name: "data.json", data: Buffer.from(JSON.stringify({ exported_at: new Date().toISOString(), data }, null, 2)) },
    ];

    for (const media of data.Media as any[]) {
      if (!media?.url) continue;
      try {
        const response = await fetch(media.url);
        if (!response.ok) continue;
        const buffer = Buffer.from(await response.arrayBuffer());
        entries.push({ name: `media/${media.file_name || media.name || "image"}`, data: buffer });
      } catch {
        // A file that cannot be fetched is skipped; data.json still describes it.
      }
    }

    const zip = createZip(entries);
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="hub-backup-${Date.now()}.zip"`);
    res.send(zip);
  })
);

/**
 * Restore replaces the contents of every collection present in the file.
 * Each collection is cleared and re-created inside one transaction, so a
 * failure leaves that collection as it was.
 */
backupRouter.post(
  "/restore",
  asyncHandler(async (req: any, res) => {
    const payload = req.body?.data ?? req.body;
    if (!payload || typeof payload !== "object") throw new HttpError(400, "That file is not a backup");

    // Validate everything before touching the database, so a bad record
    // cannot leave half the collections replaced.
    const plan: { name: string; rows: Record<string, unknown>[] }[] = [];
    for (const [name, records] of Object.entries(payload as Record<string, unknown>)) {
      if (!collectionNames.includes(name) || !Array.isArray(records)) continue;
      const rows = records.slice(0, 5000).map((record) => sanitize(name, record as Record<string, unknown>));
      plan.push({ name, rows });
    }
    if (!plan.length) throw new HttpError(400, "That file contains no collections this hub knows");

    const report: Record<string, number> = {};

    // One transaction for the whole restore: either every collection in the file
    // is replaced, or the database is left exactly as it was.
    await prisma.$transaction(
      async (tx: any) => {
        for (const { name, rows } of plan) {
          const model = tx[modelKeys[name]];
          await model.deleteMany({});
          for (let index = 0; index < rows.length; index += 500) {
            await model.createMany({ data: rows.slice(index, index + 500) });
          }
          report[name] = rows.length;
        }
      },
      { timeout: 120000, maxWait: 10000 }
    );

    res.json({ ok: true, restored: report });
  })
);