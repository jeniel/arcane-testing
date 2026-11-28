import fs from "node:fs";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import { env, paths } from "./env";
import { prisma } from "./db";
import { HttpError } from "./http";
import { ensureStorage, verifyPrivateSignature, privatePath } from "./storage";
import { authRouter } from "./auth";
import { publicRouter } from "./routes/public";
import { adminRouter } from "./routes/admin";
import { filesRouter } from "./routes/files";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Only a backup restore carries a large body; every other route stays small so
// an anonymous caller cannot post tens of megabytes at the public API.
app.use("/api/admin/backup", express.json({ limit: "30mb" }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

ensureStorage();

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, uptime: process.uptime() });
  } catch (error) {
    res.status(503).json({ ok: false, error: "database unavailable" });
  }
});

// Public files: permanent, cacheable, no auth.
app.use(
  "/files/public",
  express.static(paths.publicFiles, {
    maxAge: "30d",
    immutable: true,
    fallthrough: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

// Private files: only through a signed, expiring link.
app.get("/files/private/:key", (req, res, next) => {
  try {
    const key = String(req.params.key);
    if (!verifyPrivateSignature(key, req.query.exp as string, req.query.sig as string)) {
      return res.status(403).json({ error: "This link is invalid or has expired" });
    }
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    // Always a download: an uploaded HTML or SVG file must never render on this origin.
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${path.basename(key).replace(/[^\w.\-]+/g, "_")}"`
    );
    res.sendFile(privatePath(key));
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRouter);
app.use("/api/public", publicRouter);
app.use("/api/admin", adminRouter);
app.use("/api/files", filesRouter);

// Built web client, served by the same process in production.
const webRoot = path.join(process.cwd(), "public");
if (fs.existsSync(webRoot)) {
  app.use(express.static(webRoot, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api|\/files|\/health).*/, (_req, res) => {
    res.sendFile(path.join(webRoot, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "That file is too large" });
  }
  if (error?.status === 404 || error?.code === "ENOENT") {
    return res.status(404).json({ error: "Not found" });
  }
  console.error("[server error]", error);
  res.status(500).json({ error: "Something went wrong" });
});

const server = app.listen(env.port, () => {
  console.log(`My Personal Digital Hub API listening on :${env.port}`);
  console.log(`Data directory: ${env.dataDir}`);
});

/* The container stops with SIGTERM; close connections before exiting so a
   restart or redeploy never cuts a request or a database write in half. */
function shutdown(signal: string) {
  console.log(`${signal} received, closing the server`);
  server.close(() => {
    prisma
      .$disconnect()
      .catch(() => undefined)
      .finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));