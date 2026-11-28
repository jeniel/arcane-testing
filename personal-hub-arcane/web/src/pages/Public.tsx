import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicApi } from "../api";
import { formatFullDate } from "../lib/format";

function Loading() {
  return <div className="hub-container py-24 text-sm text-muted-foreground">Loading…</div>;
}

export function HomePage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    publicApi
      .home()
      .then(setData)
      .catch(() => setData({}));
  }, []);

  if (!data) return <Loading />;

  const profile = data.profile ?? {};
  const stats = data.stats ?? { projects: 0, skills: 0, articles: 0 };
  const projects = data.projects ?? [];
  const skills = data.skills ?? [];
  const articles = data.articles ?? [];

  return (
    <div>
      <section className="border-b border-border/60">
        <div className="hub-container grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="eyebrow">{profile.professional_title || "Personal hub"}</p>
            <h1 className="display mt-4 text-5xl leading-[1.05] sm:text-6xl">
              {profile.full_name || "Your name goes here"}
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              {profile.short_bio ||
                "Add a short biography in the dashboard and it appears here, along with your projects, skills and writing."}
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link to="/projects" className="btn">
                See the work
              </Link>
              <Link to="/resume" className="btn-outline">
                Read the resume
              </Link>
            </div>
          </div>

          <div className="surface relative overflow-hidden p-6">
            <div className="flex items-center gap-4">
              {profile.profile_photo ? (
                <img src={profile.profile_photo} alt="" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
                  {(profile.full_name || "H").slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-semibold">{profile.full_name || "Your name"}</p>
                <p className="truncate text-xs text-muted-foreground">{profile.website || "Add your website"}</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Projects", value: stats.projects },
                { label: "Skills", value: stats.skills },
                { label: "Articles", value: stats.articles },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-secondary/60 py-3">
                  <p className="font-heading text-lg font-bold">{item.value}</p>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {data.settings?.show_projects !== false ? (
        <section className="hub-container py-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2 className="mt-2 font-heading text-2xl font-bold">Projects</h2>
            </div>
            <Link to="/projects" className="text-xs font-medium text-accent hover:underline">
              All projects
            </Link>
          </div>

          {projects.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No published projects yet.</p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project: any) => (
                <article key={project.id} className="surface overflow-hidden">
                  {project.image ? (
                    <img src={project.image} alt="" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="h-40 w-full bg-secondary" />
                  )}
                  <div className="p-4">
                    <p className="font-heading text-sm font-semibold">{project.name}</p>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {project.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {(project.technologies ?? []).slice(0, 4).map((tech: string) => (
                        <span key={tech} className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {data.settings?.show_skills !== false && skills.length > 0 ? (
        <section className="border-y border-border/60 bg-card/40">
          <div className="hub-container py-14">
            <p className="eyebrow">Capabilities</p>
            <h2 className="mt-2 font-heading text-2xl font-bold">Skills</h2>
            <div className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {skills.map((skill: any) => (
                <div key={skill.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium">{skill.name}</span>
                    <span className="text-[11px] text-muted-foreground">{Math.round(skill.level || 0)}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${Math.min(Math.max(skill.level || 0, 0), 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {data.settings?.show_blog !== false && articles.length > 0 ? (
        <section className="hub-container py-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Writing</p>
              <h2 className="mt-2 font-heading text-2xl font-bold">Latest articles</h2>
            </div>
            <Link to="/blog" className="text-xs font-medium text-accent hover:underline">
              All articles
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {articles.map((article: any) => (
              <Link key={article.id} to={`/blog/${article.slug}`} className="surface p-4 transition-colors hover:border-accent/40">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {formatFullDate(article.published_date)}
                </p>
                <p className="mt-2 font-heading text-sm font-semibold">{article.title}</p>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{article.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function AboutPage() {
  const [site, setSite] = useState<any>(null);

  useEffect(() => {
    publicApi
      .site()
      .then(setSite)
      .catch(() => setSite({}));
  }, []);

  if (!site) return <Loading />;
  const profile = site.profile ?? {};

  return (
    <div className="hub-container py-16">
      <p className="eyebrow">About</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">{profile.full_name || "About me"}</h1>
      {profile.professional_title ? (
        <p className="mt-2 text-sm text-muted-foreground">{profile.professional_title}</p>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="prose-hub">
          {profile.personal_introduction ? <p>{profile.personal_introduction}</p> : null}
          {profile.about_me ? <p className="whitespace-pre-line">{profile.about_me}</p> : null}
          {profile.professional_summary ? (
            <>
              <h2>Professional summary</h2>
              <p className="whitespace-pre-line">{profile.professional_summary}</p>
            </>
          ) : null}
          {!profile.about_me && !profile.personal_introduction && !profile.professional_summary ? (
            <p className="text-muted-foreground">Add your story in the dashboard under Profile.</p>
          ) : null}
        </div>

        <aside className="surface h-fit p-5 text-sm">
          <h2 className="font-heading text-sm font-semibold">Details</h2>
          <dl className="mt-3 space-y-2 text-xs">
            {profile.email ? (
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="truncate">{profile.email}</dd>
              </div>
            ) : null}
            {profile.contact_number ? (
              <div>
                <dt className="text-muted-foreground">Contact number</dt>
                <dd>{profile.contact_number}</dd>
              </div>
            ) : null}
            {profile.address ? (
              <div>
                <dt className="text-muted-foreground">Address</dt>
                <dd>{profile.address}</dd>
              </div>
            ) : null}
            {profile.website ? (
              <div>
                <dt className="text-muted-foreground">Website</dt>
                <dd className="truncate">
                  <a href={profile.website} target="_blank" rel="noreferrer" className="text-accent underline">
                    {profile.website}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>

          {(profile.social_links ?? []).length > 0 ? (
            <>
              <h2 className="mt-5 font-heading text-sm font-semibold">Elsewhere</h2>
              <ul className="mt-2 space-y-1 text-xs">
                {profile.social_links.map((link: any, index: number) => (
                  <li key={index}>
                    <a href={link.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      {link.label || link.url}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "", company: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState("sending");
    setError("");
    try {
      await publicApi.contact(form);
      setState("sent");
      setForm({ name: "", email: "", subject: "", message: "", company: "" });
    } catch (problem: any) {
      setError(problem?.message ?? "Could not send the message");
      setState("idle");
    }
  };

  return (
    <div className="hub-container max-w-2xl py-16">
      <p className="eyebrow">Contact</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Say hello</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Messages arrive in the dashboard. Nothing is posted publicly.
      </p>

      {state === "sent" ? (
        <div className="surface mt-8 p-6">
          <p className="font-heading text-sm font-semibold">Message sent</p>
          <p className="mt-1 text-sm text-muted-foreground">Thanks for reaching out. I will reply by email.</p>
          <button type="button" className="btn-outline mt-4 px-3 py-1.5 text-xs" onClick={() => setState("idle")}>
            Send another
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="surface mt-8 space-y-4 p-6">
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.company}
            onChange={(event) => setForm({ ...form, company: event.target.value })}
            className="hidden"
            aria-hidden="true"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Name</label>
              <input
                className="field-input"
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Email</label>
              <input
                className="field-input"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Subject</label>
            <input
              className="field-input"
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Message</label>
            <textarea
              className="field-area"
              rows={6}
              required
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <button type="submit" className="btn" disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}