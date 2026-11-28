import { Router } from "express";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../http";

/* The only shape a profile is allowed to take in a public response.
   Never return the Prisma record directly from this router. */
function publicProfile(profile: any) {
  if (!profile) return null;
  return {
    full_name: profile.full_name || "",
    professional_title: profile.professional_title || "",
    short_bio: profile.short_bio || "",
    about_me: profile.about_me || "",
    professional_summary: profile.professional_summary || "",
    personal_introduction: profile.personal_introduction || "",
    resume_headline: profile.resume_headline || "",
    website: profile.website || "",
    profile_photo: profile.profile_photo || "",
    cover_photo: profile.cover_photo || "",
    social_links: Array.isArray(profile.social_links) ? profile.social_links : [],
    email: profile.show_email ? profile.email || "" : "",
    contact_number: profile.show_contact_number ? profile.contact_number || "" : "",
    address: profile.show_address ? profile.address || "" : "",
    birthdate: profile.show_birthdate ? profile.birthdate || "" : "",
  };
}

function publicSettings(settings: any) {
  const s = settings || {};
  return {
    site_name: s.site_name || "My Personal Digital Hub",
    tagline: s.tagline || "",
    meta_description: s.meta_description || "",
    footer_note: s.footer_note || "",
    trending_topics: Array.isArray(s.trending_topics) ? s.trending_topics : [],
    show_resume: s.show_resume !== false,
    show_skills: s.show_skills !== false,
    show_projects: s.show_projects !== false,
    show_hobbies: s.show_hobbies !== false,
    show_blog: s.show_blog !== false,
    show_achievements: s.show_achievements !== false,
    show_contact: s.show_contact !== false,
  };
}

async function loadSite() {
  const [profile, settings] = await Promise.all([
    prisma.profile.findFirst({ orderBy: { created_date: "asc" } }),
    prisma.siteSettings.findFirst({ orderBy: { created_date: "asc" } }),
  ]);
  return { profile: publicProfile(profile), settings: publicSettings(settings) };
}

/* Very small in-memory limiter: the contact form is anonymous. */
const contactHits = new Map<string, number[]>();
function allowContact(ip: string) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const hits = (contactHits.get(ip) ?? []).filter((time) => now - time < windowMs);
  if (hits.length >= 5) return false;
  hits.push(now);
  contactHits.set(ip, hits);
  return true;
}

export const publicRouter = Router();

publicRouter.get(
  "/site",
  asyncHandler(async (_req, res) => {
    res.json(await loadSite());
  })
);

publicRouter.get(
  "/home",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    const [projects, skills, articles, projectCount, skillCount, articleCount] = await Promise.all([
      prisma.project.findMany({ where: { published: true }, orderBy: [{ featured: "desc" }, { sort_order: "asc" }], take: 3 }),
      prisma.skill.findMany({ orderBy: { sort_order: "asc" }, take: 8 }),
      prisma.article.findMany({ where: { status: "published" }, orderBy: { published_date: "desc" }, take: 3 }),
      prisma.project.count({ where: { published: true } }),
      prisma.skill.count(),
      prisma.article.count({ where: { status: "published" } }),
    ]);
    res.json({
      ...site,
      stats: { projects: projectCount, skills: skillCount, articles: articleCount },
      projects,
      skills,
      articles,
    });
  })
);

publicRouter.get(
  "/resume",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    const [experiences, education, entries, skills, versions] = await Promise.all([
      prisma.workExperience.findMany({ orderBy: { sort_order: "asc" } }),
      prisma.education.findMany({ orderBy: { sort_order: "asc" } }),
      prisma.resumeEntry.findMany({ orderBy: { sort_order: "asc" } }),
      prisma.skill.findMany({ orderBy: { sort_order: "asc" } }),
      prisma.resumeVersion.findMany({ orderBy: { created_date: "asc" } }),
    ]);
    const version =
      versions.find((item) => item.is_default) ||
      versions[0] || {
        name: "Default",
        template: "modern",
        section_order: ["summary", "experience", "education", "skills", "certifications", "training", "awards", "references"],
        enabled_sections: ["summary", "experience", "education", "skills", "certifications", "training", "awards", "references"],
      };
    res.json({ ...site, experiences, education, entries, skills, version });
  })
);

publicRouter.get(
  "/skills",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    res.json({ ...site, skills: await prisma.skill.findMany({ orderBy: { sort_order: "asc" } }) });
  })
);

publicRouter.get(
  "/projects",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    res.json({
      ...site,
      projects: await prisma.project.findMany({ where: { published: true }, orderBy: { sort_order: "asc" } }),
    });
  })
);

publicRouter.get(
  "/hobbies",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    const hobbies = await prisma.hobby.findMany({ orderBy: { sort_order: "asc" } });
    res.json({
      ...site,
      hobbies: hobbies.map((hobby) => ({
        id: hobby.id,
        name: hobby.name,
        description: hobby.description,
        category: hobby.category,
        image: hobby.image,
        icon: hobby.icon,
        date_added: hobby.date_added,
      })),
    });
  })
);

publicRouter.get(
  "/articles",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    res.json({
      ...site,
      articles: await prisma.article.findMany({
        where: { status: "published" },
        orderBy: { published_date: "desc" },
      }),
    });
  })
);

publicRouter.get(
  "/articles/:slug",
  asyncHandler(async (req, res) => {
    const site = await loadSite();
    const article = await prisma.article.findFirst({
      where: { slug: String(req.params.slug), status: "published" },
    });
    if (!article) return res.json({ ...site, article: null, related: [] });
    const related = article.category
      ? await prisma.article.findMany({
          where: { status: "published", category: article.category, id: { not: article.id } },
          orderBy: { published_date: "desc" },
          take: 3,
        })
      : [];
    res.json({ ...site, article, related });
  })
);

publicRouter.get(
  "/achievements",
  asyncHandler(async (_req, res) => {
    const site = await loadSite();
    res.json({ ...site, achievements: await prisma.achievement.findMany({ orderBy: { date: "desc" } }) });
  })
);

publicRouter.post(
  "/contact",
  asyncHandler(async (req, res) => {
    const ip = String(req.ip ?? "unknown");
    if (!allowContact(ip)) throw new HttpError(429, "Too many messages. Please try again later.");

    const body = req.body ?? {};
    if (String(body.company ?? "").trim()) {
      // Honeypot: accept silently, store nothing.
      return res.json({ ok: true });
    }

    const name = String(body.name ?? "").trim().slice(0, 120);
    const email = String(body.email ?? "").trim().slice(0, 200);
    const subject = String(body.subject ?? "").trim().slice(0, 200);
    const message = String(body.message ?? "").trim().slice(0, 4000);

    if (!name) throw new HttpError(400, "Please add your name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Please add a valid email address");
    if (message.length < 5) throw new HttpError(400, "Please write a message");

    await prisma.contactMessage.create({
      data: { name, email, subject: subject || "Website message", message, read: false },
    });
    res.json({ ok: true });
  })
);