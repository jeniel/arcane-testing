import { CrudSection, PageHeader, type FieldDef } from "../components";
import { dateRange } from "../lib/format";

const SKILL_FIELDS: FieldDef[] = [
  { name: "name", label: "Skill name" },
  { name: "category", label: "Category", type: "select", options: [
    "Technical Skills",
    "Programming Languages",
    "IT Infrastructure",
    "Networking",
    "Database Administration",
    "Cloud Computing",
    "DevOps",
    "Containerization",
    "Cybersecurity",
    "Creative Skills",
    "Communication Skills",
  ].map((value) => ({ value, label: value })) },
  { name: "level", label: "Level (0-100)", type: "number" },
  { name: "proficiency", label: "Proficiency", type: "select", options: ["Beginner", "Intermediate", "Advanced", "Expert"].map((value) => ({ value, label: value })) },
  { name: "years", label: "Years of experience", type: "number" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "description", label: "Description", type: "textarea", full: true },
  { name: "related_projects", label: "Related projects", type: "tags", full: true },
];

export function SkillsAdminPage() {
  return (
    <div>
      <PageHeader title="Skills" description="Grouped by category on the public site and the resume." />
      <CrudSection
        collection="Skill"
        title="All skills"
        description="Level drives the progress bar; proficiency is the label shown next to it."
        fields={SKILL_FIELDS}
        defaults={{ name: "", category: "", level: 50, proficiency: "Intermediate", years: 0, sort_order: 0, description: "", related_projects: [] }}
        itemTitle={(item) => item.name || "Untitled"}
        itemSubtitle={(item) => [item.category, item.proficiency].filter(Boolean).join(" · ")}
      />
    </div>
  );
}

const PROJECT_FIELDS: FieldDef[] = [
  { name: "name", label: "Project name" },
  { name: "category", label: "Category" },
  { name: "status", label: "Status", type: "select", options: [
    { value: "in_progress", label: "In progress" },
    { value: "completed", label: "Completed" },
    { value: "archived", label: "Archived" },
  ] },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "start_date", label: "Start date", type: "date" },
  { name: "end_date", label: "End date", type: "date" },
  { name: "description", label: "Description", type: "textarea", rows: 4, full: true },
  { name: "technologies", label: "Technologies", type: "tags", full: true },
  { name: "image", label: "Cover image", type: "image", full: true },
  { name: "demo_url", label: "Demo URL", type: "url" },
  { name: "github_url", label: "Source URL", type: "url" },
  { name: "featured", label: "Featured on the home page", type: "checkbox" },
  { name: "published", label: "Published", type: "checkbox" },
];

export function ProjectsAdminPage() {
  return (
    <div>
      <PageHeader title="Projects" description="Only published projects appear on the public site." />
      <CrudSection
        collection="Project"
        title="All projects"
        fields={PROJECT_FIELDS}
        defaults={{
          name: "",
          category: "",
          status: "in_progress",
          sort_order: 0,
          start_date: "",
          end_date: "",
          description: "",
          technologies: [],
          image: "",
          demo_url: "",
          github_url: "",
          featured: false,
          published: true,
        }}
        itemTitle={(item) => item.name || "Untitled"}
        itemSubtitle={(item) => [item.status, item.published ? "published" : "hidden", (item.technologies ?? []).join(", ")].filter(Boolean).join(" · ")}
      />
    </div>
  );
}

const HOBBY_FIELDS: FieldDef[] = [
  { name: "name", label: "Hobby" },
  { name: "category", label: "Category" },
  { name: "icon", label: "Icon or emoji" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "date_added", label: "Date added", type: "date" },
  { name: "description", label: "Description", type: "textarea", full: true },
  { name: "notes", label: "Notes", type: "textarea", full: true },
  { name: "image", label: "Image", type: "image", full: true },
];

export function HobbiesAdminPage() {
  return (
    <div>
      <PageHeader title="Hobbies" description="Shown on the public hobbies page." />
      <CrudSection
        collection="Hobby"
        title="All hobbies"
        fields={HOBBY_FIELDS}
        defaults={{ name: "", category: "", icon: "", sort_order: 0, date_added: "", description: "", notes: "", image: "" }}
        itemTitle={(item) => `${item.icon ? `${item.icon} ` : ""}${item.name || "Untitled"}`}
        itemSubtitle={(item) => item.category || ""}
      />
    </div>
  );
}

const ACHIEVEMENT_FIELDS: FieldDef[] = [
  { name: "title", label: "Title" },
  { name: "category", label: "Category", type: "select", options: [
    "Certificate",
    "Award",
    "Recognition",
    "Training",
    "Professional Document",
    "Project Documentation",
  ].map((value) => ({ value, label: value })) },
  { name: "issuer", label: "Issuer" },
  { name: "date", label: "Date", type: "date" },
  { name: "description", label: "Description", type: "textarea", full: true },
  { name: "file_url", label: "Attachment", type: "image", full: true },
  { name: "file_name", label: "Attachment name" },
];

export function AchievementsAdminPage() {
  return (
    <div>
      <PageHeader title="Achievements" description="Certificates, awards and documents, newest first." />
      <CrudSection
        collection="Achievement"
        title="All achievements"
        sort="-date"
        fields={ACHIEVEMENT_FIELDS}
        defaults={{ title: "", category: "Certificate", issuer: "", date: "", description: "", file_url: "", file_name: "" }}
        itemTitle={(item) => item.title || "Untitled"}
        itemSubtitle={(item) => [item.category, item.issuer, item.date].filter(Boolean).join(" · ")}
      />
    </div>
  );
}

const EXPERIENCE_FIELDS: FieldDef[] = [
  { name: "role", label: "Role" },
  { name: "company", label: "Company" },
  { name: "location", label: "Location" },
  { name: "start_date", label: "Start date", type: "date" },
  { name: "end_date", label: "End date", type: "date" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "current", label: "Current role", type: "checkbox" },
  { name: "description", label: "Description", type: "textarea", rows: 4, full: true },
];

const EDUCATION_FIELDS: FieldDef[] = [
  { name: "degree", label: "Degree" },
  { name: "school", label: "School" },
  { name: "location", label: "Location" },
  { name: "start_date", label: "Start date", type: "date" },
  { name: "end_date", label: "End date", type: "date" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "description", label: "Description", type: "textarea", full: true },
];

const ENTRY_FIELDS: FieldDef[] = [
  { name: "type", label: "Type", type: "select", options: [
    { value: "certification", label: "Certification" },
    { value: "training", label: "Training" },
    { value: "award", label: "Award" },
    { value: "reference", label: "Reference" },
  ] },
  { name: "title", label: "Title" },
  { name: "organization", label: "Organization" },
  { name: "date", label: "Date", type: "date" },
  { name: "end_date", label: "End date", type: "date" },
  { name: "contact", label: "Contact" },
  { name: "url", label: "Link", type: "url" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "description", label: "Description", type: "textarea", full: true },
];

const VERSION_FIELDS: FieldDef[] = [
  { name: "name", label: "Version name" },
  { name: "template", label: "Template", type: "select", options: [
    { value: "classic", label: "Classic" },
    { value: "modern", label: "Modern" },
    { value: "compact", label: "Compact" },
  ] },
  { name: "section_order", label: "Section order", type: "tags", full: true, help: "summary, experience, education, skills, certifications, training, awards, references" },
  { name: "enabled_sections", label: "Enabled sections", type: "tags", full: true },
  { name: "notes", label: "Notes", type: "textarea", full: true },
  { name: "is_default", label: "Default version", type: "checkbox" },
];

export function ResumeAdminPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Resume"
        description="Work history, education, extra entries and the layouts used for the PDF and the public page."
      />

      <CrudSection
        collection="WorkExperience"
        title="Work experience"
        fields={EXPERIENCE_FIELDS}
        defaults={{ role: "", company: "", location: "", start_date: "", end_date: "", sort_order: 0, current: false, description: "" }}
        itemTitle={(item) => item.role || "Untitled"}
        itemSubtitle={(item) => [item.company, dateRange(item.start_date, item.end_date, item.current)].filter(Boolean).join(" · ")}
      />

      <CrudSection
        collection="Education"
        title="Education"
        fields={EDUCATION_FIELDS}
        defaults={{ degree: "", school: "", location: "", start_date: "", end_date: "", sort_order: 0, description: "" }}
        itemTitle={(item) => item.degree || "Untitled"}
        itemSubtitle={(item) => [item.school, dateRange(item.start_date, item.end_date, false)].filter(Boolean).join(" · ")}
      />

      <CrudSection
        collection="ResumeEntry"
        title="Certifications, training, awards and references"
        fields={ENTRY_FIELDS}
        defaults={{ type: "certification", title: "", organization: "", date: "", end_date: "", contact: "", url: "", sort_order: 0, description: "" }}
        itemTitle={(item) => item.title || "Untitled"}
        itemSubtitle={(item) => [item.type, item.organization, item.date].filter(Boolean).join(" · ")}
      />

      <CrudSection
        collection="ResumeVersion"
        title="Resume versions"
        description="Each version decides the template, section order and which sections are printed."
        fields={VERSION_FIELDS}
        defaults={{ name: "", template: "modern", section_order: [], enabled_sections: [], notes: "", is_default: false }}
        itemTitle={(item) => `${item.name || "Untitled"}${item.is_default ? " (default)" : ""}`}
        itemSubtitle={(item) => item.template || ""}
      />
    </div>
  );
}