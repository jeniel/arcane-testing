import nodemailer from "nodemailer";
import { env } from "./env";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!env.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
    });
  }
  return transporter;
}

/**
 * Sends mail when SMTP is configured. Without SMTP the message is written to the
 * server log instead, so the app stays usable on a machine with no mail server.
 */
export async function sendMail(to: string, subject: string, text: string) {
  const tx = getTransporter();
  if (!tx) {
    console.log(`[mail:disabled] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  await tx.sendMail({ from: env.smtp.from, to, subject, text });
}