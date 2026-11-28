import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { publicApi } from "../api";
import { dateRange, downloadJson, formatFullDate } from "../lib/format";
import { exportResumePdf } from "../lib/exports";

function Loading() {
  return <div className="hub-container py-24 text-sm text-muted-foreground">Loading…</div>;
}

export function ResumePage() {
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    publicApi
      .resume()
      .then(setData)
      .catch(() => setData({}));
  }, []);

  if (!data) return <Loading />;

  const profile = data.profile ?? {};
  const version = data.version ?? {};
  const order: string[] =
    Array.isArray(version.section_order) && version.section_order.length
      ? version.section_order
      : ["summary", "experience", "education", "skills", "certifications", "training", "awards", "references"];
  const enabled: string[] =
    Array.isArray(version.enabled_sections) && version.enabled_sections.length
      ? version.enabled_sections
      : order;

  const download = async () => {
    setBusy(true);
    try {
      await exportResumePdf(data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hub-container py-12 sm:py-16">
      <div className="no-print mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Curriculum vitae</p>
          <h1 className="display mt-3 text-4xl sm:text-5xl">{profile.full_name || "Resume"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {version.name ? `Version: ${version.name}` : "Latest resume"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={download} disabled={busy}>
            {busy ? "Building…" : "Download PDF"}
          </button>
          <button type="button" className="btn-outline" onClick={() => window.print()}>
            Print
          </button>
          <button type="button" className="btn-outline" onClick={() => downloadJson("resume.json", data)}>
            JSON
          </button>
        </div>
      </div>

      <div className="print-sheet surface mx-auto max-w-3xl p-8 sm:p-12">
        <header className="border-b border-border pb-4">
          <h2 className="font-heading text-2xl font-bold">{profile.full_name || "Your name"}</h2>
          <p className="text-sm text-muted-foreground">
            {profile.resume_headline || profile.professional_title || ""}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {[profile.email, profile.contact_number, profile.website, profile.address].filter(Boolean).join("  ·  ")}
          </p>
        </header>

        {order
          .filter((key) => enabled.includes(key))
          .map((key) => (
            <ResumeSection key={key} section={key} data={data} />
          ))}
      </div>
    </div>
  );
}

function ResumeSection({ section, data }: { section: string; data: any }) {
  const heading = (label: string) => (
    <h3 className="mt-7 mb-2 font-heading text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{label}</h3>
  );

  if (section === "summary") {
    const summary = data.profile?.professional_summary || data.profile?.short_bio;
    if (!summary) return null;
    return (
      <section>
        {heading("Professional summary")}
        <p className="whitespace-pre-line text-sm leading-relaxed">{summary}</p>
      </section>
    );
  }

  if (section === "experience") {
    if (!data.experiences?.length) return null;
    return (
      <section>
        {heading("Work experience")}
        {data.experiences.map((item: any) => (
          <div key={item.id} className="mb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">{item.role}</p>
              <p className="text-[11px] text-muted-foreground">{dateRange(item.start_date, item.end_date, item.current)}</p>
            </div>
            <p className="text-xs italic text-accent">{[item.company, item.location].filter(Boolean).join(" · ")}</p>
            {item.description ? <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">{item.description}</p> : null}
          </div>
        ))}
      </section>
    );
  }

  if (section === "education") {
    if (!data.education?.length) return null;
    return (
      <section>
        {heading("Education")}
        {data.education.map((item: any) => (
          <div key={item.id} className="mb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">{item.degree}</p>
              <p className="text-[11px] text-muted-foreground">{dateRange(item.start_date, item.end_date, false)}</p>
            </div>
            <p className="text-xs italic text-accent">{[item.school, item.location].filter(Boolean).join(" · ")}</p>
            {item.description ? <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">{item.description}</p> : null}
          </div>
        ))}
      </section>
    );
  }

  if (section === "skills") {
    if (!data.skills?.length) return null;
    const groups = data.skills.reduce((acc: Record<string, string[]>, skill: any) => {
      const key = skill.category || "General";
      acc[key] = acc[key] ?? [];
      acc[key].push(skill.name);
      return acc;
    }, {});
    return (
      <section>
        {heading("Skills")}
        {Object.entries(groups).map(([group, names]) => (
          <p key={group} className="mb-1 text-xs">
            <span className="font-semibold">{group}:</span> {(names as string[]).join(", ")}
          </p>
        ))}
      </section>
    );
  }

  const map: Record<string, { type: string; label: string }> = {
    certifications: { type: "certification", label: "Certifications" },
    training: { type: "training", label: "Training & seminars" },
    awards: { type: "award", label: "Awards & achievements" },
    references: { type: "reference", label: "References" },
  };
  const config = map[section];
  if (!config) return null;
  const entries = (data.entries ?? []).filter((entry: any) => entry.type === config.type);
  if (!entries.length) return null;

  return (
    <section>
      {heading(config.label)}
      {entries.map((item: any) => (
        <div key={item.id} className="mb-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold">{item.title}</p>
            <p className="text-[11px] text-muted-foreground">{item.date}</p>
          </div>
          {[item.organization, item.contact].filter(Boolean).length ? (
            <p className="text-xs italic text-accent">{[item.organization, item.contact].filter(Boolean).join(" · ")}</p>
          ) : null}
          {item.description ? <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">{item.description}</p> : null}
        </div>
      ))}
    </section>
  );
}

export function SkillsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .skills()
      .then(setData)
      .catch(() => setData({ skills: [] }));
  }, []);

  if (!data) return <Loading />;
  const skills = data.skills ?? [];
  const groups = skills.reduce((acc: Record<string, any[]>, skill: any) => {
    const key = skill.category || "General";
    acc[key] = acc[key] ?? [];
    acc[key].push(skill);
    return acc;
  }, {});

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">Capabilities</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Skills</h1>

      {skills.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No skills added yet.</p>
      ) : (
        <div className="mt-10 space-y-10">
          {Object.entries(groups).map(([group, list]) => (
            <section key={group}>
              <h2 className="font-heading text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {group}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(list as any[]).map((skill) => (
                  <div key={skill.id} className="surface p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium">{skill.name}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {skill.proficiency || `${Math.round(skill.level || 0)}%`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(Math.max(skill.level || 0, 0), 100)}%` }}
                      />
                    </div>
                    {skill.description ? (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{skill.description}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .projects()
      .then(setData)
      .catch(() => setData({ projects: [] }));
  }, []);

  if (!data) return <Loading />;
  const projects = data.projects ?? [];

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">Portfolio</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Projects</h1>

      {projects.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No published projects yet.</p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {projects.map((project: any) => (
            <article key={project.id} className="surface overflow-hidden">
              {project.image ? (
                <img src={project.image} alt="" className="h-48 w-full object-cover" />
              ) : (
                <div className="h-48 w-full bg-secondary" />
              )}
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-heading text-base font-semibold">{project.name}</h2>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{project.status}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(project.technologies ?? []).map((tech: string) => (
                    <span key={tech} className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex gap-3 text-xs font-medium">
                  {project.demo_url ? (
                    <a href={project.demo_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      Live demo
                    </a>
                  ) : null}
                  {project.github_url ? (
                    <a href={project.github_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      Source
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function HobbiesPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .hobbies()
      .then(setData)
      .catch(() => setData({ hobbies: [] }));
  }, []);

  if (!data) return <Loading />;
  const hobbies = data.hobbies ?? [];

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">Off the clock</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Hobbies</h1>

      {hobbies.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No hobbies added yet.</p>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hobbies.map((hobby: any) => (
            <article key={hobby.id} className="surface p-5">
              <p className="text-lg">{hobby.icon || "•"}</p>
              <h2 className="mt-2 font-heading text-sm font-semibold">{hobby.name}</h2>
              {hobby.category ? (
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{hobby.category}</p>
              ) : null}
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hobby.description}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AchievementsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .achievements()
      .then(setData)
      .catch(() => setData({ achievements: [] }));
  }, []);

  if (!data) return <Loading />;
  const achievements = data.achievements ?? [];

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">Recognition</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Achievements</h1>

      {achievements.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No achievements added yet.</p>
      ) : (
        <div className="mt-10 space-y-3">
          {achievements.map((item: any) => (
            <article key={item.id} className="surface flex flex-col gap-2 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-heading text-sm font-semibold">{item.title}</h2>
                <p className="text-[11px] text-muted-foreground">
                  {[item.issuer, item.category, formatFullDate(item.date)].filter(Boolean).join(" · ")}
                </p>
                {item.description ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                ) : null}
              </div>
              {item.file_url ? (
                <a href={item.file_url} target="_blank" rel="noreferrer" className="btn-outline shrink-0 px-3 py-1.5 text-xs">
                  Open file
                </a>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogListPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .articles()
      .then(setData)
      .catch(() => setData({ articles: [] }));
  }, []);

  if (!data) return <Loading />;
  const articles = data.articles ?? [];

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">Writing</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Articles</h1>

      {articles.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Nothing published yet.</p>
      ) : (
        <div className="mt-10 space-y-4">
          {articles.map((article: any) => (
            <Link
              key={article.id}
              to={`/blog/${article.slug}`}
              className="surface block p-5 transition-colors hover:border-accent/40"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-heading text-base font-semibold">{article.title}</h2>
                <span className="text-[11px] text-muted-foreground">{formatFullDate(article.published_date)}</span>
              </div>
              {article.category ? (
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-accent">{article.category}</p>
              ) : null}
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{article.excerpt}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogPostPage() {
  const { slug } = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!slug) return;
    publicApi
      .article(slug)
      .then(setData)
      .catch(() => setData({ article: null, related: [] }));
  }, [slug]);

  if (!data) return <Loading />;
  if (!data.article) {
    return (
      <div className="hub-container py-24 text-center">
        <h1 className="display text-4xl">Article not found</h1>
        <Link to="/blog" className="btn mt-6 inline-flex">
          All articles
        </Link>
      </div>
    );
  }

  const article = data.article;

  return (
    <div className="hub-container max-w-3xl py-16">
      <Link to="/blog" className="text-xs font-medium text-accent hover:underline">
        ← All articles
      </Link>
      <h1 className="display mt-4 text-4xl leading-tight sm:text-5xl">{article.title}</h1>
      <p className="mt-3 text-xs text-muted-foreground">
        {[article.category, formatFullDate(article.published_date), article.author].filter(Boolean).join("  ·  ")}
      </p>
      {article.featured_image ? (
        <img src={article.featured_image} alt="" className="mt-6 w-full rounded-2xl object-cover" />
      ) : null}
      {article.excerpt ? <p className="mt-6 text-base italic text-muted-foreground">{article.excerpt}</p> : null}
      <div className="prose-hub mt-6" dangerouslySetInnerHTML={{ __html: article.content ?? "" }} />

      {(data.related ?? []).length > 0 ? (
        <section className="mt-14 border-t border-border pt-8">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Related
          </h2>
          <div className="mt-4 space-y-2">
            {data.related.map((item: any) => (
              <Link key={item.id} to={`/blog/${item.slug}`} className="block text-sm text-accent hover:underline">
                {item.title}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}