import { HttpError } from "./http";

type FieldType = "string" | "number" | "boolean" | "string[]" | "json";

interface FieldSpec {
  type: FieldType;
  required?: boolean;
  max?: number;
  default?: unknown;
}

interface CollectionSpec {
  fields: Record<string, FieldSpec>;
  sortable: string[];
  singleton?: boolean;
  /** Ordered list used by the dashboard and the generic admin screens. */
  labelField: string;
}

const str = (max = 4000, required = false): FieldSpec => ({ type: "string", max, required });
const text = (max = 20000): FieldSpec => ({ type: "string", max });
const num = (): FieldSpec => ({ type: "number" });
const bool = (value = false): FieldSpec => ({ type: "boolean", default: value });
const list = (): FieldSpec => ({ type: "string[]", default: [] });
const json = (): FieldSpec => ({ type: "json" });

export const COLLECTIONS: Record<string, CollectionSpec> = {
  Profile: {
    labelField: "full_name",
    singleton: true,
    sortable: ["created_date", "updated_date", "full_name"],
    fields: {
      full_name: str(200),
      professional_title: str(200),
      short_bio: text(600),
      about_me: text(20000),
      professional_summary: text(5000),
      personal_introduction: text(5000),
      resume_headline: str(200),
      birthdate: str(40),
      address: str(400),
      contact_number: str(80),
      email: str(200),
      website: str(300),
      profile_photo: str(600),
      cover_photo: str(600),
      social_links: json(),
      show_birthdate: bool(false),
      show_address: bool(false),
      show_contact_number: bool(false),
      show_email: bool(true),
    },
  },
  WorkExperience: {
    labelField: "role",
    sortable: ["sort_order", "created_date", "start_date"],
    fields: {
      role: str(200, true),
      company: str(200),
      location: str(200),
      start_date: str(40),
      end_date: str(40),
      current: bool(false),
      description: text(5000),
      sort_order: num(),
    },
  },
  Education: {
    labelField: "degree",
    sortable: ["sort_order", "created_date"],
    fields: {
      degree: str(200, true),
      school: str(200),
      location: str(200),
      start_date: str(40),
      end_date: str(40),
      description: text(5000),
      sort_order: num(),
    },
  },
  ResumeEntry: {
    labelField: "title",
    sortable: ["sort_order", "created_date", "date"],
    fields: {
      type: { type: "string", max: 40, default: "certification" },
      title: str(200, true),
      organization: str(200),
      date: str(40),
      end_date: str(40),
      description: text(4000),
      contact: str(400),
      url: str(400),
      sort_order: num(),
    },
  },
  Skill: {
    labelField: "name",
    sortable: ["sort_order", "created_date", "name", "level"],
    fields: {
      name: str(120, true),
      category: str(80),
      level: num(),
      proficiency: str(40),
      description: text(2000),
      years: num(),
      related_projects: list(),
      sort_order: num(),
    },
  },
  Hobby: {
    labelField: "name",
    sortable: ["sort_order", "created_date", "name"],
    fields: {
      name: str(120, true),
      description: text(2000),
      category: str(80),
      image: str(600),
      icon: str(20),
      notes: text(2000),
      date_added: str(40),
      sort_order: num(),
    },
  },
  Project: {
    labelField: "name",
    sortable: ["sort_order", "created_date", "name"],
    fields: {
      name: str(200, true),
      description: text(8000),
      image: str(600),
      screenshots: list(),
      technologies: list(),
      category: str(80),
      start_date: str(40),
      end_date: str(40),
      github_url: str(400),
      demo_url: str(400),
      status: { type: "string", max: 40, default: "in_progress" },
      featured: bool(false),
      published: bool(true),
      sort_order: num(),
    },
  },
  Article: {
    labelField: "title",
    sortable: ["published_date", "created_date", "title"],
    fields: {
      title: str(300, true),
      slug: str(200),
      excerpt: text(800),
      content: text(200000),
      featured_image: str(600),
      category: str(80),
      tags: list(),
      author: str(200),
      published_date: str(40),
      status: { type: "string", max: 20, default: "draft" },
      seo_title: str(200),
      seo_description: str(400),
      featured: bool(false),
    },
  },
  Achievement: {
    labelField: "title",
    sortable: ["date", "created_date", "title"],
    fields: {
      title: str(300, true),
      description: text(4000),
      category: str(80),
      date: str(40),
      issuer: str(200),
      file_url: str(600),
      file_name: str(300),
    },
  },
  Document: {
    labelField: "name",
    sortable: ["created_date", "name"],
    fields: {
      name: str(300, true),
      description: text(2000),
      folder: str(80),
      category: str(80),
      file_uri: str(600),
      file_name: str(300),
      file_type: str(120),
      file_size: num(),
      tags: list(),
    },
  },
  Media: {
    labelField: "name",
    sortable: ["created_date", "name"],
    fields: {
      name: str(300),
      url: str(800, true),
      kind: str(120),
      folder: str(80),
      file_name: str(300),
      file_size: num(),
    },
  },
  ResumeVersion: {
    labelField: "name",
    sortable: ["created_date", "name"],
    fields: {
      name: str(200, true),
      template: { type: "string", max: 40, default: "modern" },
      section_order: list(),
      enabled_sections: list(),
      notes: text(2000),
      is_default: bool(false),
    },
  },
  SiteSettings: {
    labelField: "site_name",
    singleton: true,
    sortable: ["created_date"],
    fields: {
      site_name: { type: "string", max: 200, default: "My Personal Digital Hub" },
      tagline: str(300),
      meta_description: str(400),
      footer_note: str(400),
      trending_topics: list(),
      show_resume: bool(true),
      show_skills: bool(true),
      show_projects: bool(true),
      show_hobbies: bool(true),
      show_blog: bool(true),
      show_achievements: bool(true),
      show_contact: bool(true),
    },
  },
  ContactMessage: {
    labelField: "name",
    sortable: ["created_date", "name"],
    fields: {
      name: str(120, true),
      email: str(200, true),
      subject: str(200),
      message: text(4000),
      read: bool(false),
    },
  },
};

export function collectionSpec(name: string): CollectionSpec {
  const spec = COLLECTIONS[name];
  if (!spec) throw new HttpError(404, "Unknown collection");
  return spec;
}

/** Only declared fields survive, coerced to their type. Unknown keys are dropped. */
export function sanitize(name: string, body: Record<string, unknown>, partial = false) {
  const spec = collectionSpec(name);
  const out: Record<string, unknown> = {};

  for (const [field, rule] of Object.entries(spec.fields)) {
    if (!(field in body)) {
      if (!partial && rule.default !== undefined) out[field] = rule.default;
      continue;
    }
    const raw = body[field];

    if (rule.type === "string") {
      out[field] = raw === null || raw === undefined ? null : String(raw).slice(0, rule.max ?? 4000);
    } else if (rule.type === "number") {
      const parsed = Number(raw);
      out[field] = Number.isFinite(parsed) ? parsed : null;
    } else if (rule.type === "boolean") {
      out[field] = raw === true || raw === "true";
    } else if (rule.type === "string[]") {
      out[field] = Array.isArray(raw) ? raw.slice(0, 200).map((item) => String(item).slice(0, 600)) : [];
    } else {
      out[field] = raw ?? null;
    }
  }

  if (!partial) {
    for (const [field, rule] of Object.entries(spec.fields)) {
      if (rule.required && !String(out[field] ?? "").trim()) {
        throw new HttpError(400, `${field} is required`);
      }
    }
  }

  return out;
}

export const RESUME_SECTIONS = [
  "summary",
  "experience",
  "education",
  "skills",
  "certifications",
  "training",
  "awards",
  "references",
];