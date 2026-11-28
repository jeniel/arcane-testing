import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { env, paths } from "./env";
import { HttpError } from "./http";

export function ensureStorage() {
  fs.mkdirSync(paths.publicFiles, { recursive: true });
  fs.mkdirSync(paths.privateFiles, { recursive: true });
}

function safeFileName(original: string) {
  const ext = path.extname(original || "").toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 12);
  return `${crypto.randomUUID()}${ext}`;
}

/* Public files are served from the app's own origin, so only formats that cannot
   run script there are accepted. Documents that need any type stay private. */
const PUBLIC_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "application/pdf",
]);
const PUBLIC_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".pdf"]);

export function assertPublicFileAllowed(file: Express.Multer.File) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!PUBLIC_TYPES.has(file.mimetype) || !PUBLIC_EXTENSIONS.has(ext)) {
    throw new HttpError(400, "Public uploads must be a JPG, PNG, WebP, GIF, AVIF image or a PDF");
  }
}

/** Public file: permanent URL under /files/public. */
export async function savePublic(file: Express.Multer.File) {
  assertPublicFileAllowed(file);
  const name = safeFileName(file.originalname);
  await fs.promises.writeFile(path.join(paths.publicFiles, name), file.buffer);
  return {
    url: `${env.publicBaseUrl}/${name}`,
    file_name: file.originalname,
    file_size: file.size,
    kind: file.mimetype,
  };
}

/** Private file: returns an opaque key, never a URL. */
export async function savePrivate(file: Express.Multer.File) {
  const key = safeFileName(file.originalname);
  await fs.promises.writeFile(path.join(paths.privateFiles, key), file.buffer);
  return {
    key,
    file_name: file.originalname,
    file_size: file.size,
    kind: file.mimetype,
  };
}

export function privatePath(key: string) {
  const safe = path.basename(key);
  if (!safe || safe !== key) throw new HttpError(400, "Invalid file reference");
  return path.join(paths.privateFiles, safe);
}

function signature(key: string, expires: number) {
  return crypto.createHmac("sha256", env.sessionSecret).update(`${key}.${expires}`).digest("base64url");
}

/** Time-limited link to a private file. */
export function signedPrivateUrl(key: string, ttlSeconds = 3600) {
  const expires = Date.now() + ttlSeconds * 1000;
  const sig = signature(key, expires);
  // Relative, so the link works on the same origin in production and through
  // the Vite dev proxy while developing.
  return `/files/private/${encodeURIComponent(key)}?exp=${expires}&sig=${sig}`;
}

export function verifyPrivateSignature(key: string, expires: string | undefined, sig: string | undefined) {
  if (!key || !expires || !sig) return false;
  const exp = Number(expires);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = signature(key, exp);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}