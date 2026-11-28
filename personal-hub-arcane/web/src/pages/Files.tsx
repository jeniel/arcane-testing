import { useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components";
import { downloadBlob, fileStamp, formatBytes, formatFullDate } from "../lib/format";
import { createZip } from "../lib/exports";

/* ---------------- documents (private) ---------------- */

export function DocumentsPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const load = async () => {
    const page = await api.collections.list("Document", { sort: "-created_date", limit: 200 });
    setDocuments(page.items);
  };

  useEffect(() => {
    load();
  }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setMessage("");
    try {
      for (const file of Array.from(files)) {
        const stored = await api.files.uploadPrivate(file);
        await api.collections.create("Document", {
          name: file.name.replace(/\.[^.]+$/, ""),
          file_uri: stored.key,
          file_name: stored.file_name,
          file_type: stored.kind,
          file_size: stored.file_size,
          folder: "General",
          tags: [],
        });
      }
      await load();
      setMessage(files.length > 1 ? `${files.length} files uploaded` : "File uploaded");
    } catch (problem: any) {
      setMessage(problem?.message ?? "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const download = async (document: any) => {
    try {
      const { signed_url } = await api.files.sign(document.file_uri);
      const link = window.document.createElement("a");
      link.href = signed_url;
      link.download = document.file_name || document.name;
      link.target = "_blank";
      link.rel = "noreferrer";
      window.document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (problem: any) {
      setMessage(problem?.message ?? "Could not open that file");
    }
  };

  const downloadZip = async () => {
    const chosen = documents.filter((item) => selected.includes(item.id));
    if (!chosen.length) return;
    setBusy(true);
    setMessage("");
    try {
      const entries: { name: string; data: Uint8Array }[] = [];
      for (const document of chosen) {
        const { signed_url } = await api.files.sign(document.file_uri);
        const response = await fetch(signed_url);
        if (!response.ok) throw new Error("Could not fetch a file");
        entries.push({
          name: document.file_name || `${document.name}.bin`,
          data: new Uint8Array(await response.arrayBuffer()),
        });
      }
      downloadBlob(`documents-${fileStamp()}.zip`, createZip(entries));
      setMessage("ZIP downloaded");
    } catch (problem: any) {
      setMessage(problem?.message ?? "Could not bundle those files");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (document: any) => {
    if (!window.confirm(`Delete “${document.name}”? The stored file stays on disk.`)) return;
    await api.collections.remove("Document", document.id);
    setSelected((previous) => previous.filter((id) => id !== document.id));
    await load();
  };

  const filtered = documents.filter((document) =>
    !search.trim() ? true : String(document.name || "").toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Documents" description="Private file library. Files are opened through links that expire in one hour.">
        <label className="btn cursor-pointer px-3 py-1.5 text-xs">
          {busy ? "Uploading…" : "Upload files"}
          <input type="file" multiple className="hidden" onChange={(event) => upload(event.target.files)} />
        </label>
        {selected.length ? (
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={downloadZip} disabled={busy}>
            Download {selected.length} as ZIP
          </button>
        ) : null}
      </PageHeader>

      {message ? <p className="mb-4 text-xs text-accent">{message}</p> : null}

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input
          className="field-input max-w-xs"
          placeholder="Search files"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <span className="text-xs text-muted-foreground">{filtered.length} files</span>
      </div>

      <div className="surface divide-y divide-border/70">
        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No documents yet.</p>
        ) : (
          filtered.map((document) => (
            <div key={document.id} className="flex items-center gap-3 p-3.5">
              <input
                type="checkbox"
                checked={selected.includes(document.id)}
                onChange={() =>
                  setSelected((previous) =>
                    previous.includes(document.id) ? previous.filter((id) => id !== document.id) : [...previous, document.id]
                  )
                }
                aria-label={`Select ${document.name}`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{document.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[document.folder, formatBytes(document.file_size), formatFullDate(document.created_date)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="btn-ghost" onClick={() => download(document)}>
                  Download
                </button>
                <button type="button" className="btn-ghost text-destructive" onClick={() => remove(document)}>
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

/* ---------------- media (public) ---------------- */

export function MediaPage() {
  const [media, setMedia] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const load = async () => {
    const page = await api.collections.list("Media", { sort: "-created_date", limit: 300 });
    setMedia(page.items);
  };

  useEffect(() => {
    load();
  }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setMessage("");
    try {
      for (const file of Array.from(files)) {
        const stored = await api.files.uploadPublic(file);
        await api.collections.create("Media", {
          name: file.name.replace(/\.[^.]+$/, ""),
          url: stored.url,
          kind: stored.kind,
          file_name: stored.file_name,
          file_size: stored.file_size,
          folder: "Uploads",
        });
      }
      await load();
      setMessage(files.length > 1 ? `${files.length} images uploaded` : "Image uploaded");
    } catch (problem: any) {
      setMessage(problem?.message ?? "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch {
      setMessage(url);
    }
  };

  const remove = async (item: any) => {
    if (!window.confirm("Remove this image from the library? Pages already using the link keep working.")) return;
    await api.collections.remove("Media", item.id);
    await load();
  };

  const filtered = media.filter((item) =>
    !search.trim() ? true : String(item.name || "").toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Media library" description="Images used across the site, stored on public links.">
        <label className="btn cursor-pointer px-3 py-1.5 text-xs">
          {busy ? "Uploading…" : "Upload images"}
          <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => upload(event.target.files)} />
        </label>
      </PageHeader>

      {message ? <p className="mb-4 break-all text-xs text-accent">{message}</p> : null}

      <input
        className="field-input mb-4 max-w-xs"
        placeholder="Search images"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {filtered.length === 0 ? (
        <div className="surface p-10 text-center">
          <p className="text-sm font-medium">No images yet</p>
          <p className="mt-1 text-xs text-muted-foreground">Upload a photo to use it anywhere on the site.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => (
            <div key={item.id} className="surface overflow-hidden">
              <img src={item.url} alt={item.name} className="aspect-[4/3] w-full object-cover" />
              <div className="p-3">
                <p className="truncate text-xs font-medium">{item.name || item.file_name}</p>
                <p className="text-[10px] text-muted-foreground">{formatBytes(item.file_size)}</p>
                <div className="mt-2 flex items-center gap-1">
                  <button type="button" className="btn-ghost" onClick={() => copy(item.url)}>
                    Copy link
                  </button>
                  <button type="button" className="btn-ghost text-destructive" onClick={() => remove(item)}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}