import "dotenv/config";
import path from "node:path";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  sessionSecret: required("SESSION_SECRET", "dev-only-insecure-secret-change-me"),
  dataDir: path.resolve(process.env.DATA_DIR ?? path.join(process.cwd(), "data")),
  // Falls back to APP_URL so uploaded media resolves correctly as soon as the
  // domain is configured, with no second variable to keep in sync.
  publicBaseUrl: (
    process.env.PUBLIC_BASE_URL || `${process.env.APP_URL || "http://localhost:3000"}/files/public`
  ).replace(/\/$/, ""),
  maxUploadBytes: Math.min(Math.max(Number(process.env.MAX_UPLOAD_MB) || 25, 1), 200) * 1024 * 1024,
  requireEmailVerification: String(process.env.REQUIRE_EMAIL_VERIFICATION ?? "false") === "true",
  adminEmail: process.env.ADMIN_EMAIL ?? "",
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? "",
    password: process.env.SMTP_PASSWORD ?? "",
    from: process.env.MAIL_FROM ?? "My Personal Digital Hub <no-reply@localhost>",
  },
};

export const paths = {
  publicFiles: path.join(env.dataDir, "public"),
  privateFiles: path.join(env.dataDir, "private"),
};

export const isProd = env.nodeEnv === "production";

// A shipped default secret would let anyone forge session cookies and private
// file links, so production refuses to start without a real one.
if (isProd && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set when NODE_ENV=production");
}