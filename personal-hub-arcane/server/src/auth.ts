import crypto from "node:crypto";
import { Router } from "express";
import { prisma } from "./db";
import { env, isProd } from "./env";
import { asyncHandler, HttpError } from "./http";
import { sendMail } from "./mail";
import { rateLimit } from "./rate-limit";

export const SESSION_COOKIE = "hub_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/* ---------------- passwords ---------------- */

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored?: string | null) {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

/* ---------------- sessions ---------------- */

function sign(value: string) {
  return crypto.createHmac("sha256", env.sessionSecret).update(value).digest("base64url");
}

export function createSessionToken(userId: string) {
  const expires = Date.now() + SESSION_TTL_MS;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, signature] = parts;
  const expected = sign(`${userId}.${expires}`);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  if (Number(expires) < Date.now()) return null;
  return userId;
}

function setSessionCookie(res: any, userId: string) {
  res.cookie(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd && env.appUrl.startsWith("https://"),
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function publicUser(user: any) {
  return { id: user.id, email: user.email, full_name: user.full_name, role: user.role };
}

/* ---------------- middleware ---------------- */

export async function requireAuth(req: any, res: any, next: any) {
  try {
    const userId = readSessionToken(req.cookies?.[SESSION_COOKIE]);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(req: any, res: any, next: any) {
  await requireAuth(req, res, () => {
    if (req.user?.role !== "admin") return res.status(403).json({ error: "Forbidden" });
    next();
  });
}

/* ---------------- routes ---------------- */

const randomToken = () => crypto.randomBytes(24).toString("base64url");
const normalizeEmail = (value: unknown) => String(value ?? "").trim().toLowerCase();
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const authRouter = Router();

const MINUTE = 60 * 1000;

/* Credential endpoints are the ones worth guessing at, so each is limited per IP. */
const registerLimit = rateLimit({ windowMs: 60 * MINUTE, max: 5 });
const loginLimit = rateLimit({ windowMs: 15 * MINUTE, max: 10, message: "Too many sign-in attempts. Please wait 15 minutes." });
const resetRequestLimit = rateLimit({ windowMs: 15 * MINUTE, max: 5 });
const resetLimit = rateLimit({ windowMs: 15 * MINUTE, max: 10 });
const verifyLimit = rateLimit({ windowMs: 15 * MINUTE, max: 10 });
const resendLimit = rateLimit({ windowMs: 15 * MINUTE, max: 5 });

authRouter.post(
  "/register",
  registerLimit,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? "");
    const fullName = String(req.body?.full_name ?? "").slice(0, 200);

    if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new HttpError(409, "An account with that email already exists");

    const verifyToken = env.requireEmailVerification ? randomToken() : null;
    const user = await prisma.user.create({
      data: {
        email,
        full_name: fullName || null,
        role: "user",
        password_hash: hashPassword(password),
        email_verified: !env.requireEmailVerification,
        verify_token: verifyToken,
      },
    });

    if (verifyToken) {
      const link = `${env.appUrl}/verify?token=${verifyToken}`;
      await sendMail(email, "Verify your email", `Open this link to verify your account:\n${link}`);
      return res.status(201).json({ ok: true, needsVerification: true });
    }

    setSessionCookie(res, user.id);
    res.status(201).json({ ok: true, user: publicUser(user) });
  })
);

authRouter.post(
  "/login",
  loginLimit,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? "");
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new HttpError(401, "Email or password is incorrect");
    }
    if (!user.email_verified) {
      throw new HttpError(403, "Verify your email address before signing in");
    }
    setSessionCookie(res, user.id);
    res.json({ ok: true, user: publicUser(user) });
  })
);

authRouter.post("/logout", (req: any, res: any) => {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: any, res) => {
    res.json({ user: publicUser(req.user) });
  })
);

authRouter.post(
  "/verify",
  verifyLimit,
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token ?? "");
    if (!token) throw new HttpError(400, "Missing verification token");
    const user = await prisma.user.findFirst({ where: { verify_token: token } });
    if (!user) throw new HttpError(400, "That verification link is no longer valid");
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { email_verified: true, verify_token: null },
    });
    setSessionCookie(res, updated.id);
    res.json({ ok: true, user: publicUser(updated) });
  })
);

authRouter.post(
  "/resend",
  resendLimit,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && !user.email_verified) {
      const token = randomToken();
      await prisma.user.update({ where: { id: user.id }, data: { verify_token: token } });
      await sendMail(email, "Verify your email", `Open this link to verify your account:\n${env.appUrl}/verify?token=${token}`);
    }
    res.json({ ok: true });
  })
);

authRouter.post(
  "/password/request",
  resetRequestLimit,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = randomToken();
      await prisma.user.update({
        where: { id: user.id },
        data: { reset_token: token, reset_expires: new Date(Date.now() + 60 * 60 * 1000) },
      });
      await sendMail(email, "Reset your password", `Open this link to choose a new password:\n${env.appUrl}/reset?token=${token}`);
    }
    // Always the same answer: never reveal whether an address has an account.
    res.json({ ok: true });
  })
);

authRouter.post(
  "/password/reset",
  resetLimit,
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token ?? "");
    const password = String(req.body?.password ?? "");
    if (!token) throw new HttpError(400, "Missing reset token");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    const user = await prisma.user.findFirst({ where: { reset_token: token } });
    if (!user || !user.reset_expires || user.reset_expires.getTime() < Date.now()) {
      throw new HttpError(400, "That reset link has expired");
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { password_hash: hashPassword(password), reset_token: null, reset_expires: null, email_verified: true },
    });
    res.json({ ok: true });
  })
);