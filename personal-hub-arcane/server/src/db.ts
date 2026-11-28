import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

/** Map a public collection name to its Prisma delegate. */
export const delegates: Record<string, any> = {
  Profile: prisma.profile,
  WorkExperience: prisma.workExperience,
  Education: prisma.education,
  ResumeEntry: prisma.resumeEntry,
  Skill: prisma.skill,
  Hobby: prisma.hobby,
  Project: prisma.project,
  Article: prisma.article,
  Achievement: prisma.achievement,
  Document: prisma.document,
  Media: prisma.media,
  ResumeVersion: prisma.resumeVersion,
  SiteSettings: prisma.siteSettings,
  ContactMessage: prisma.contactMessage,
};

export const collectionNames = Object.keys(delegates);

/** Prisma client accessor for each collection, for use inside a transaction. */
export const modelKeys: Record<string, string> = {
  Profile: "profile",
  WorkExperience: "workExperience",
  Education: "education",
  ResumeEntry: "resumeEntry",
  Skill: "skill",
  Hobby: "hobby",
  Project: "project",
  Article: "article",
  Achievement: "achievement",
  Document: "document",
  Media: "media",
  ResumeVersion: "resumeVersion",
  SiteSettings: "siteSettings",
  ContactMessage: "contactMessage",
};

/** Prisma orderBy from a "-field" style sort string, restricted to known fields. */
export function orderByFrom(sort: string | undefined, allowed: string[]) {
  const raw = (sort ?? "-created_date").trim();
  const desc = raw.startsWith("-");
  const field = desc ? raw.slice(1) : raw;
  const safe = allowed.includes(field) ? field : "created_date";
  return { [safe]: desc ? "desc" : "asc" } as any;
}