import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { api, publicApi } from "./api";
import { useAuth } from "./auth";

/* ---------------- theme ---------------- */

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("hub-theme");
    const isDark = stored === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("hub-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  return (
    <button type="button" onClick={toggle} className="btn-outline px-3 py-1.5 text-xs" aria-label="Switch theme">
      {dark ? "Light" : "Dark"}
    </button>
  );
}

/* ---------------- public shell ---------------- */

const NAV = [
  { to: "/", label: "Home", flag: null },
  { to: "/about", label: "About", flag: null },
  { to: "/resume", label: "Resume", flag: "show_resume" },
  { to: "/skills", label: "Skills", flag: "show_skills" },
  { to: "/projects", label: "Projects", flag: "show_projects" },
  { to: "/hobbies", label: "Hobbies", flag: "show_hobbies" },
  { to: "/achievements", label: "Achievements", flag: "show_achievements" },
  { to: "/blog", label: "Writing", flag: "show_blog" },
  { to: "/contact", label: "Contact", flag: "show_contact" },
] as const;

export function PublicShell() {
  const [site, setSite] = useState<any>(null);

  useEffect(() => {
    publicApi
      .site()
      .then(setSite)
      .catch(() => setSite({ settings: {}, profile: null }));
  }, []);

  const settings = site?.settings ?? {};
  const profile = site?.profile ?? {};
  const links = NAV.filter((item) => !item.flag || settings[item.flag] !== false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="hub-container flex h-16 items-center justify-between gap-4">
          <Link to="/" className="font-heading text-sm font-bold tracking-tight">
            {settings.site_name || "My Personal Digital Hub"}
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                    isActive ? "bg-secondary font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/admin" className="btn-outline px-3 py-1.5 text-xs">
              Dashboard
            </Link>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-border/60 px-4 py-2 md:hidden">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1 text-xs ${
                  isActive ? "bg-secondary font-semibold" : "text-muted-foreground"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet context={{ site }} />
      </main>

      <footer className="border-t border-border/70 py-10">
        <div className="hub-container flex flex-col gap-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            {settings.footer_note ||
              `© ${new Date().getFullYear()} ${profile.full_name || settings.site_name || "My Personal Digital Hub"}`}
          </p>
          <div className="flex flex-wrap gap-3">
            {(profile.social_links ?? []).map((link: any, index: number) => (
              <a key={index} href={link.url} target="_blank" rel="noreferrer" className="hover:text-accent">
                {link.label || link.url}
              </a>
            ))}
            <Link to="/admin" className="hover:text-accent">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- admin shell ---------------- */

const ADMIN_NAV = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/profile", label: "Profile" },
  { to: "/admin/resume", label: "Resume" },
  { to: "/admin/skills", label: "Skills" },
  { to: "/admin/projects", label: "Projects" },
  { to: "/admin/hobbies", label: "Hobbies" },
  { to: "/admin/achievements", label: "Achievements" },
  { to: "/admin/blog", label: "Writing" },
  { to: "/admin/documents", label: "Documents" },
  { to: "/admin/media", label: "Media" },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/backup", label: "Backup" },
  { to: "/admin/account", label: "Account" },
];

export function AdminShell() {
  const { user, logout } = useAuth();

  const signOut = async () => {
    await logout();
    window.location.href = "/";
  };

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 border-r border-border/70 bg-card/60 p-4 lg:block">
        <Link to="/" className="font-heading text-sm font-bold">
          My Personal Digital Hub
        </Link>
        <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
        <nav className="mt-5 space-y-0.5">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-[13px] transition-colors ${
                  isActive ? "bg-secondary font-semibold" : "text-muted-foreground hover:bg-secondary/60"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
          <p className="truncate">{user?.email}</p>
          <button type="button" onClick={signOut} className="mt-2 text-destructive hover:underline">
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3 lg:hidden">
          <Link to="/admin" className="font-heading text-sm font-bold">
            Hub admin
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/" className="btn-ghost">
              Public site
            </Link>
            <button type="button" onClick={signOut} className="btn-ghost text-destructive">
              Sign out
            </button>
          </div>
        </div>
        <div className="p-5 sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

/* ---------------- shared pieces ---------------- */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export type FieldType =
  | "text"
  | "textarea"
  | "date"
  | "url"
  | "number"
  | "checkbox"
  | "select"
  | "image"
  | "tags";

export type FieldDef = {
  name: string;
  label: string;
  type?: FieldType;
  rows?: number;
  options?: { value: string; label: string }[];
  full?: boolean;
  help?: string;
  placeholder?: string;
};

export function Field({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: any;
  onChange: (value: any) => void;
}) {
  const type = field.type ?? "text";
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await api.files.uploadPublic(file);
      onChange(result.url);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={field.full ? "sm:col-span-2" : ""}>
      <label className="mb-1.5 block text-xs font-medium">{field.label}</label>

      {type === "textarea" ? (
        <textarea
          className="field-area"
          rows={field.rows ?? 3}
          value={value ?? ""}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : type === "checkbox" ? (
        <label className="flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm">
          <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
          {field.label}
        </label>
      ) : type === "select" ? (
        <select className="field-input" value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose…</option>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === "tags" ? (
        <input
          className="field-input"
          value={Array.isArray(value) ? value.join(", ") : value ?? ""}
          placeholder="Separate with commas"
          onChange={(event) =>
            onChange(
              event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
            )
          }
        />
      ) : type === "image" ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              className="field-input"
              value={value ?? ""}
              placeholder="https://"
              onChange={(event) => onChange(event.target.value)}
            />
            <label className="btn-outline shrink-0 cursor-pointer px-3 py-1.5 text-xs">
              {uploading ? "Uploading…" : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => uploadImage(event.target.files?.[0])}
              />
            </label>
          </div>
          {value ? <img src={value} alt="" className="h-16 w-24 rounded-lg border border-border object-cover" /> : null}
        </div>
      ) : (
        <input
          className="field-input"
          type={type === "number" ? "number" : type === "date" ? "date" : "text"}
          value={value ?? ""}
          placeholder={field.placeholder}
          onChange={(event) => onChange(type === "number" ? Number(event.target.value) : event.target.value)}
        />
      )}

      {field.help ? <p className="mt-1 text-[11px] text-muted-foreground">{field.help}</p> : null}
    </div>
  );
}

/* ---------------- generic collection screen ---------------- */

export function CrudSection({
  collection,
  title,
  description,
  fields,
  defaults,
  sort = "sort_order",
  itemTitle,
  itemSubtitle,
}: {
  collection: string;
  title: string;
  description?: string;
  fields: FieldDef[];
  defaults: Record<string, any>;
  sort?: string;
  itemTitle?: (item: any) => string;
  itemSubtitle?: (item: any) => string;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [values, setValues] = useState<Record<string, any>>(defaults);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const page = await api.collections.list(collection, { sort, limit: 200 });
      setItems(page.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection]);

  const startNew = () => {
    setEditing(null);
    setValues({ ...defaults });
    setError("");
    setOpen(true);
  };

  const startEdit = (item: any) => {
    const next: Record<string, any> = { ...defaults };
    fields.forEach((field) => {
      next[field.name] = item[field.name] ?? defaults[field.name] ?? "";
    });
    setEditing(item);
    setValues(next);
    setError("");
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      if (editing) await api.collections.update(collection, editing.id, values);
      else await api.collections.create(collection, values);
      setEditing(null);
      setValues({ ...defaults });
      setOpen(false);
      await load();
    } catch (problem: any) {
      setError(problem?.message ?? "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: any) => {
    if (!window.confirm("Delete this entry? This cannot be undone.")) return;
    await api.collections.remove(collection, item.id);
    await load();
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <button type="button" className="btn px-3 py-1.5 text-xs" onClick={startNew}>
          Add
        </button>
      </div>

      {open ? (
        <div className="mt-4 rounded-xl border border-border/80 bg-background/60 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <Field
                key={field.name}
                field={field}
                value={values[field.name]}
                onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
              />
            ))}
          </div>
          {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn px-3 py-1.5 text-xs" onClick={save} disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Create"}
            </button>
            <button
              type="button"
              className="btn-outline px-3 py-1.5 text-xs"
              onClick={() => {
                setEditing(null);
                setValues({ ...defaults });
                setOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 divide-y divide-border/70">
        {loading ? (
          <p className="py-6 text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {itemTitle ? itemTitle(item) : item.name || item.title || "Untitled"}
                </p>
                {itemSubtitle ? (
                  <p className="truncate text-[11px] text-muted-foreground">{itemSubtitle(item)}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="btn-ghost" onClick={() => startEdit(item)}>
                  Edit
                </button>
                <button type="button" className="btn-ghost text-destructive" onClick={() => remove(item)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}