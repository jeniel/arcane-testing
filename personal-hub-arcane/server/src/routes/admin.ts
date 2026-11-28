import { Router } from "express";
import { prisma, delegates, orderByFrom } from "../db";
import { collectionSpec, sanitize } from "../collections";
import { requireAdmin } from "../auth";
import { asyncHandler, HttpError } from "../http";
import { backupRouter } from "./backup";

export const adminRouter = Router();

adminRouter.use(requireAdmin);

/* ---------------- dashboard ---------------- */

adminRouter.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const [profile, projects, skills, articles, documents, hobbies, achievements, messages] = await Promise.all([
      prisma.profile.findFirst({ orderBy: { created_date: "asc" } }),
      prisma.project.count(),
      prisma.skill.count(),
      prisma.article.count(),
      prisma.document.count(),
      prisma.hobby.count(),
      prisma.achievement.count(),
      prisma.contactMessage.findMany({ orderBy: { created_date: "desc" }, take: 4 }),
    ]);
    res.json({
      profile,
      counts: { projects, skills, articles, documents, hobbies, achievements },
      messages,
    });
  })
);

/* ---------------- backup & restore ---------------- */

adminRouter.use("/backup", backupRouter);

/* ---------------- collections ---------------- */

function delegateFor(name: string) {
  const delegate = delegates[name];
  if (!delegate) throw new HttpError(404, "Unknown collection");
  return delegate;
}

adminRouter.get(
  "/:collection",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    const spec = collectionSpec(name);
    const delegate = delegateFor(name);

    const limit = Math.min(Math.max(Number(req.query.limit ?? 50) || 50, 1), 200);
    const offset = Math.max(Number(req.query.cursor ?? req.query.offset ?? 0) || 0, 0);
    const orderBy = orderByFrom(req.query.sort as string | undefined, spec.sortable);

    const [rows, total] = await Promise.all([
      delegate.findMany({ orderBy, take: limit, skip: offset }),
      delegate.count(),
    ]);

    const nextOffset = offset + rows.length;
    res.json({
      items: rows,
      next_cursor: nextOffset < total ? String(nextOffset) : null,
      has_more: nextOffset < total,
      total,
    });
  })
);

adminRouter.get(
  "/:collection/count",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    res.json({ count: await delegateFor(name).count() });
  })
);

adminRouter.get(
  "/:collection/:id",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    const record = await delegateFor(name).findUnique({ where: { id: String(req.params.id) } });
    if (!record) throw new HttpError(404, "Not found");
    res.json(record);
  })
);

adminRouter.post(
  "/:collection",
  asyncHandler(async (req: any, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    const data = sanitize(name, req.body ?? {});
    const record = await delegateFor(name).create({ data: { ...data, created_by_id: req.user.id } });
    res.status(201).json(record);
  })
);

adminRouter.patch(
  "/:collection/:id",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    const data = sanitize(name, req.body ?? {}, true);
    const record = await delegateFor(name).update({ where: { id: String(req.params.id) }, data });
    res.json(record);
  })
);

adminRouter.delete(
  "/:collection/:id",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    await delegateFor(name).delete({ where: { id: String(req.params.id) } });
    res.json({ ok: true });
  })
);

adminRouter.post(
  "/:collection/bulk",
  asyncHandler(async (req: any, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    const records = Array.isArray(req.body?.records) ? req.body.records : [];
    if (!records.length) return res.json({ count: 0 });

    const data = records.slice(0, 500).map((record: Record<string, unknown>) => ({
      ...sanitize(name, record),
      created_by_id: req.user.id,
    }));
    const result = await delegateFor(name).createMany({ data });
    res.json({ count: result.count });
  })
);

/** Used by restore only. Deletes every record in the collection. */
adminRouter.delete(
  "/:collection",
  asyncHandler(async (req, res) => {
    const name = String(req.params.collection);
    collectionSpec(name);
    const result = await delegateFor(name).deleteMany({});
    res.json({ count: result.count });
  })
);