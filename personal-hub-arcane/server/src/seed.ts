import { prisma } from "./db";
import { env } from "./env";
import { hashPassword } from "./auth";

/**
 * Creates the first admin account and the two singleton records the app expects.
 * Safe to run on every boot: it only writes when something is missing.
 */
async function main() {
  const email = env.adminEmail.trim().toLowerCase();
  const password = env.adminPassword;

  if (email && password) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          email,
          full_name: "Administrator",
          role: "admin",
          password_hash: hashPassword(password),
          email_verified: true,
        },
      });
      console.log(`Created admin account ${email}`);
    } else if (existing.role !== "admin") {
      await prisma.user.update({ where: { id: existing.id }, data: { role: "admin" } });
      console.log(`Promoted ${email} to admin`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin creation.");
  }

  const profile = await prisma.profile.findFirst();
  if (!profile) {
    await prisma.profile.create({ data: { social_links: [], show_email: true } });
    console.log("Created the empty profile record.");
  }

  const settings = await prisma.siteSettings.findFirst();
  if (!settings) {
    await prisma.siteSettings.create({ data: { site_name: "My Personal Digital Hub", trending_topics: [] } });
    console.log("Created the default site settings.");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });