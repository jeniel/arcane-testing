import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Field, PageHeader, type FieldDef } from "../components";
import { formatFullDate, slugify } from "../lib/format";

const EDITOR_FIELDS: FieldDef[] = [
  { name: "title", label: "Title", full: true },
  { name: "slug", label: "Slug", help: "Leave empty to build it from the title" },
  { name: "category", label: "Category" },
  { name: "status", label: "Status", type: "select", options: [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
  ] },
  { name: "published_date", label: "Published date", type: "date" },
  { name: "excerpt", label: "Excerpt", type: "textarea", rows: 2, full: true },
  { name: "content", label: "Body (HTML allowed)", type: "textarea", rows: 18, full: true },
  { name: "featured_image", label: "Featured image", type: "image", full: true },
  { name: "tags", label: "Tags", type: "tags", full: true },
  { name: "seo_title", label: "SEO title", full: true },
  { name: "seo_description", label: "SEO description", type: "textarea", rows: 2, full: true },
  { name: "featured", label: "Featured", type: "checkbox" },
];

const BLANK = {
  title: "",
  slug: "",
  category: "",
  status: "draft",
  published_date: "",
  excerpt: "",
  content: "",
  featured_image: "",
  tags: [],
  author: "",
  seo_title: "",
  seo_description: "",
  featured: false,
};

export function BlogAdminPage() {
  const navigate = useNavigate();
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const page = await api.collections.list("Article", { sort: "-created_date", limit: 200 });
      setArticles(page.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (article: any) => {
    if (!window.confirm(`Delete “${article.title}”? This cannot be undone.`)) return;
    await api.collections.remove("Article", article.id);
    await load();
  };

  return (
    <div>
      <PageHeader title="Writing" description="Drafts stay private; published articles appear on the public blog.">
        <button type="button" className="btn px-3 py-1.5 text-xs" onClick={() => navigate("/admin/blog/new")}>
          New article
        </button>
      </PageHeader>

      <div className="surface divide-y divide-border/70">
        {loading ? (
          <p className="p-5 text-sm text-muted-foreground">Loading…</p>
        ) : articles.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No articles yet.</p>
        ) : (
          articles.map((article) => (
            <div key={article.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{article.title || "Untitled"}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[article.status, article.category, formatFullDate(article.published_date)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {article.status === "published" && article.slug ? (
                  <Link to={`/blog/${article.slug}`} className="btn-ghost">
                    View
                  </Link>
                ) : null}
                <button type="button" className="btn-ghost" onClick={() => navigate(`/admin/blog/${article.id}`)}>
                  Edit
                </button>
                <button type="button" className="btn-ghost text-destructive" onClick={() => remove(article)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ArticleEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const [values, setValues] = useState<Record<string, any>>(BLANK);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isNew) return;
    api.collections
      .get("Article", String(id))
      .then((article) => setValues({ ...BLANK, ...article }))
      .catch(() => setMessage("That article could not be loaded"))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      const payload = { ...values };
      if (!payload.slug) payload.slug = slugify(payload.title);
      if (isNew) {
        const created = await api.collections.create("Article", payload);
        navigate(`/admin/blog/${created.id}`, { replace: true });
      } else {
        await api.collections.update("Article", String(id), payload);
        setMessage("Article saved");
      }
    } catch (problem: any) {
      setMessage(problem?.message ?? "Could not save the article");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (isNew) return;
    if (!window.confirm("Delete this article? This cannot be undone.")) return;
    await api.collections.remove("Article", String(id));
    navigate("/admin/blog", { replace: true });
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading article…</p>;
  }

  return (
    <div>
      <PageHeader title={isNew ? "New article" : "Edit article"} description="Write the body in HTML or plain text.">
        <button type="button" className="btn px-3 py-1.5 text-xs" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => navigate("/admin/blog")}>
          Back
        </button>
        {!isNew ? (
          <button type="button" className="btn-outline px-3 py-1.5 text-xs text-destructive" onClick={remove}>
            Delete
          </button>
        ) : null}
      </PageHeader>

      {message ? <p className="mb-4 text-xs text-accent">{message}</p> : null}

      <section className="surface p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {EDITOR_FIELDS.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((previous) => ({ ...previous, [field.name]: value }))}
            />
          ))}
        </div>
      </section>
    </div>
  );
}