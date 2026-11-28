import { Router } from "express";
import multer from "multer";
import { env } from "../env";
import { requireAdmin } from "../auth";
import { asyncHandler, HttpError } from "../http";
import { savePrivate, savePublic, signedPrivateUrl } from "../storage";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadBytes },
});

export const filesRouter = Router();

filesRouter.use(requireAdmin);

filesRouter.post(
  "/public",
  upload.single("file"),
  asyncHandler(async (req: any, res) => {
    if (!req.file) throw new HttpError(400, "No file received");
    res.status(201).json(await savePublic(req.file));
  })
);

filesRouter.post(
  "/private",
  upload.single("file"),
  asyncHandler(async (req: any, res) => {
    if (!req.file) throw new HttpError(400, "No file received");
    const saved = await savePrivate(req.file);
    res.status(201).json({ key: saved.key, file_name: saved.file_name, file_size: saved.file_size, kind: saved.kind });
  })
);

filesRouter.get(
  "/sign",
  asyncHandler(async (req, res) => {
    const key = String(req.query.key ?? "");
    if (!key) throw new HttpError(400, "Missing file reference");
    res.json({ signed_url: signedPrivateUrl(key, 3600) });
  })
);