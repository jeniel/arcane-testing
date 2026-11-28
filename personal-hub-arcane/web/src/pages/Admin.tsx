import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Field, PageHeader, type FieldDef } from "../components";
import { downloadJson, formatBytes, formatFullDate } from "../lib/format";
import { exportProfilePdf } from "../lib/exports";

/* ---------------- dashboard ---------------- */

export function DashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api
      .get("/api/admin/dashboard")
      .then(setData)
      .catch(() => setData({ counts: {}, messages: [] }));
  }, []);

  const counts = data?.counts ?? {};
  const messages = data?.messages ?? [];
  const profile = data?.profile ?? {};

  const cards = [
    { label: "Projects", value: counts.projects, to: "/admin/projects" },
    { label: "Skills", value: counts.skills, to: "/admin/skills" },
    { label: "Articles", value: counts.articles, to: "/admin/blog" },
    { label: "Documents", value: counts.documents, to: "/admin/documents" },
    { label: "Hobbies", value: counts.hobbies, to: "/admin/hobbies" },
    { label: "Achievements", value: counts.achievements, to: "/admin/achievements" },
  ];

  return (
    <div>
      <PageHeader
        title={profile.full_name ? `Welcome back, ${profile.full_name.split(" ")[0]}` : "Welcome back"}
        description="A quick view of the hub and what still needs filling in."
      >
        <Link to="/" className="btn-outline px-3 py-1.5 text-xs">
          Open public site
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.label} to={card.to} className="surface p-5 transition-colors hover:border-accent/40">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{card.label}</p>
            <p className="mt-2 font-heading text-2xl font-bold">{data ? card.value ?? 0 : "…"}</p>
          </Link>
        ))}
      </div>

      <section className="surface mt-6 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-semibold">Contact messages</h2>
          <span className="text-xs text-muted-foreground">{messages.length} recent</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground sm:col-span-2">
              No messages yet. The public contact form delivers them here.
            </p>
          ) : (
            messages.map((message: any) => (
              <div key={message.id} className="rounded-xl border border-border/80 bg-background/60 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{message.name}</p>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {formatFullDate(message.created_date)}
                  </span>
                </div>
                <p className="truncate text-[11px] text-accent">{message.email}</p>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{message.message}</p>
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject || "Your message"}`)}`}
                  className="mt-2 inline-block text-[11px] font-medium text-accent hover:underline"
                >
                  Reply by email
                </a>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

/* ---------------- profile ---------------- */

const PROFILE_FIELDS: FieldDef[] = [
  { name: "full_name", label: "Full name" },
  { name: "professional_title", label: "Professional title" },
  { name: "resume_headline", label: "Resume headline", help: "Printed under your name on the resume" },
  { name: "website", label: "Website", type: "url", placeholder: "https://" },
  { name: "short_bio", label: "Short biography", type: "textarea", full: true },
  { name: "profile_photo", label: "Profile photo", type: "image" },
  { name: "cover_photo", label: "Cover photo", type: "image" },
  { name: "professional_summary", label: "Professional summary", type: "textarea", rows: 4, full: true },
  { name: "about_me", label: "Complete about me", type: "textarea", rows: 6, full: true },
  { name: "personal_introduction", label: "Personal introduction", type: "textarea", rows: 3, full: true },
  { name: "email", label: "Email address" },
  { name: "contact_number", label: "Contact number" },
  { name: "birthdate", label: "Birthdate", type: "date" },
  { name: "address", label: "Address" },
];

const PROFILE_SWITCHES: FieldDef[] = [
  { name: "show_email", label: "Show email publicly", type: "checkbox" },
  { name: "show_contact_number", label: "Show contact number publicly", type: "checkbox" },
  { name: "show_address", label: "Show address publicly", type: "checkbox" },
  { name: "show_birthdate", label: "Show birthdate publicly", type: "checkbox" },
];

const PROFILE_DEFAULTS = {
  full_name: "",
  professional_title: "",
  short_bio: "",
  resume_headline: "",
  about_me: "",
  professional_summary: "",
  personal_introduction: "",
  birthdate: "",
  address: "",
  contact_number: "",
  email: "",
  website: "",
  profile_photo: "",
  cover_photo: "",
  social_links: [],
  show_email: true,
  show_birthdate: false,
  show_address: false,
  show_contact_number: false,
};

export function ProfilePage() {
  const [record, setRecord] = useState<any>(null);
  const [values, setValues] = useState<Record<string, any>>(PROFILE_DEFAULTS);
  const [socials, setSocials] = useState<{ label: string; url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.collections
      .list("Profile", { limit: 1 })
      .then((page) => {
        const profile = page.items[0];
        if (!profile) return;
        setRecord(profile);
        setValues({ ...PROFILE_DEFAULTS, ...profile });
        setSocials(Array.isArray(profile.social_links) ? profile.social_links : []);
      })
      .catch(() => setRecord(null));
  }, []);

  const save = async () => {
    if (!record) return;
    setSaving(true);
    setMessage("");
    try {
      const updated = await api.collections.update("Profile", record.id, { ...values, social_links: socials });
      setRecord(updated);
      setMessage("Profile saved");
    } catch (problem: any) {
      setMessage(problem?.message ?? "Could not save");
    } finally {
      setSaving(false);
    }
  };

  if (!record) {
    return (
      <div>
        <PageHeader title="My profile" description="Everything here feeds the public site and the resume." />
        <p className="text-sm text-muted-foreground">Loading profile…</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="My profile" description="Sensitive fields stay private until you switch them on.">
        <button type="button" className="btn px-3 py-1.5 text-xs" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </button>
        <button
          type="button"
          className="btn-outline px-3 py-1.5 text-xs"
          onClick={() => exportProfilePdf({ ...values, social_links: socials })}
        >
          Download PDF
        </button>
        <button
          type="button"
          className="btn-outline px-3 py-1.5 text-xs"
          onClick={() => downloadJson("profile.json", { ...values, social_links: socials })}
        >
          Export JSON
        </button>
      </PageHeader>

      {message ? <p className="mb-4 text-xs text-accent">{message}</p> : null}

      <section className="surface p-5">
        <h2 className="font-heading text-base font-semibold">Identity and about</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {PROFILE_FIELDS.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
            />
          ))}
        </div>
      </section>

      <section className="surface mt-5 p-5">
        <h2 className="font-heading text-base font-semibold">Public visibility</h2>
        <p className="text-xs text-muted-foreground">These switches decide what the public site and its API may return.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PROFILE_SWITCHES.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
            />
          ))}
        </div>
      </section>

      <section className="surface mt-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold">Social links</h2>
          <button
            type="button"
            className="btn-outline px-3 py-1.5 text-xs"
            onClick={() => setSocials([...socials, { label: "", url: "" }])}
          >
            Add link
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {socials.length === 0 ? <p className="text-xs text-muted-foreground">No links yet.</p> : null}
          {socials.map((social, index) => (
            <div key={index} className="flex flex-col gap-2 sm:flex-row">
              <input
                className="field-input sm:w-40"
                placeholder="Label (GitHub)"
                value={social.label}
                onChange={(event) =>
                  setSocials(socials.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)))
                }
              />
              <input
                className="field-input"
                placeholder="https://"
                value={social.url}
                onChange={(event) =>
                  setSocials(socials.map((item, i) => (i === index ? { ...item, url: event.target.value } : item)))
                }
              />
              <button
                type="button"
                className="btn-ghost text-destructive"
                onClick={() => setSocials(socials.filter((_, i) => i !== index))}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- settings ---------------- */

const SETTINGS_FIELDS: FieldDef[] = [
  { name: "site_name", label: "Site name" },
  { name: "tagline", label: "Tagline" },
  { name: "meta_description", label: "Meta description", type: "textarea", rows: 2, full: true },
  { name: "footer_note", label: "Footer note", full: true },
  { name: "trending_topics", label: "Trending topics", type: "tags", full: true, help: "Separate with commas" },
];

const SETTINGS_SWITCHES: FieldDef[] = [
  { name: "show_resume", label: "Show resume", type: "checkbox" },
  { name: "show_skills", label: "Show skills", type: "checkbox" },
  { name: "show_projects", label: "Show projects", type: "checkbox" },
  { name: "show_hobbies", label: "Show hobbies", type: "checkbox" },
  { name: "show_blog", label: "Show writing", type: "checkbox" },
  { name: "show_achievements", label: "Show achievements", type: "checkbox" },
  { name: "show_contact", label: "Show contact page", type: "checkbox" },
];

export function SettingsPage() {
  const [record, setRecord] = useState<any>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.collections
      .list("SiteSettings", { limit: 1 })
      .then((page) => {
        const settings = page.items[0];
        if (!settings) return;
        setRecord(settings);
        setValues({ ...settings, trending_topics: settings.trending_topics ?? [] });
      })
      .catch(() => setRecord(null));
  }, []);

  const save = async () => {
    if (!record) return;
    setSaving(true);
    setMessage("");
    try {
      const updated = await api.collections.update("SiteSettings", record.id, values);
      setRecord(updated);
      setMessage("Settings saved");
    } catch (problem: any) {
      setMessage(problem?.message ?? "Could not save");
    } finally {
      setSaving(false);
    }
  };

  if (!record) {
    return (
      <div>
        <PageHeader title="Website settings" description="Name, description and which sections appear publicly." />
        <p className="text-sm text-muted-foreground">Loading settings…</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Website settings" description="Name, description and which sections appear publicly.">
        <button type="button" className="btn px-3 py-1.5 text-xs" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </PageHeader>

      {message ? <p className="mb-4 text-xs text-accent">{message}</p> : null}

      <section className="surface p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {SETTINGS_FIELDS.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
            />
          ))}
        </div>
      </section>

      <section className="surface mt-5 p-5">
        <h2 className="font-heading text-base font-semibold">Public sections</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SETTINGS_SWITCHES.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name] !== false}
              onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- account ---------------- */

export function AccountPage() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    try {
      await logout();
    } finally {
      window.location.href = "/";
    }
  };

  return (
    <div>
      <PageHeader title="User account" description="The account that can sign in and manage this hub." />

      <section className="surface p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground">
            {(user?.full_name || user?.email || "A").slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="font-heading text-base font-semibold">{user?.full_name || "Administrator"}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
            <p className="mt-1 inline-flex rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]">
              {user?.role}
            </p>
          </div>
        </div>
      </section>

      <section className="surface mt-5 p-5">
        <h2 className="font-heading text-sm font-semibold">Security</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Passwords are hashed with scrypt on this server and never stored in readable form. To change it, sign out and
          use “Forgot password” on the sign-in screen; the reset link is valid for one hour and is delivered by the mail
          server configured in <code>.env</code> (or written to the server log when none is set).
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/login" className="btn-outline px-3 py-1.5 text-xs">
            Go to sign-in
          </Link>
          <button type="button" className="btn px-3 py-1.5 text-xs" onClick={signOut} disabled={busy}>
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </section>

      <section className="surface mt-5 p-5">
        <h2 className="font-heading text-sm font-semibold">Storage in use</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Uploads live on this server's disk under the mounted data volume: public images in <code>public/</code>,
          private documents in <code>private/</code> and reachable only through expiring signed links.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Document files are served with a signed link valid for one hour.</p>
      </section>
    </div>
  );
}

/* ---------------- small shared formatting helper ---------------- */

export function AttachmentLabel({ size, name }: { size?: number; name?: string }) {
  return (
    <span className="text-[11px] text-muted-foreground">
      {name ? `${name} · ` : ""}
      {formatBytes(size)}
    </span>
  );
}