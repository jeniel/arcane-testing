const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: options.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...options,
  });

  const text = await response.text();
  let payload: any = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      // A proxy or gateway answered with HTML; fail readably instead of throwing a parse error.
      throw new ApiError(
        response.status,
        response.ok ? "Unexpected response from the server" : `Request failed (${response.status})`
      );
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, payload?.error ?? `Request failed (${response.status})`);
  }
  return payload as T;
}

export type Page<T> = { items: T[]; next_cursor: string | null; has_more: boolean; total?: number };

export type User = { id: string; email: string; full_name?: string | null; role: "admin" | "user" };

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T = any>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body ?? {}) }),
  delete: <T = any>(path: string) => request<T>(path, { method: "DELETE" }),

  auth: {
    me: () => request<{ user: User }>("/api/auth/me"),
    login: (email: string, password: string) =>
      request<{ user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
    register: (email: string, password: string, full_name: string) =>
      request<{ ok: boolean; needsVerification?: boolean; user?: User }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, full_name }),
      }),
    logout: () => request("/api/auth/logout", { method: "POST" }),
    requestReset: (email: string) =>
      request("/api/auth/password/request", { method: "POST", body: JSON.stringify({ email }) }),
    resetPassword: (token: string, password: string) =>
      request("/api/auth/password/reset", { method: "POST", body: JSON.stringify({ token, password }) }),
    verify: (token: string) => request("/api/auth/verify", { method: "POST", body: JSON.stringify({ token }) }),
  },

  collections: {
    list: <T = any>(name: string, params: { sort?: string; limit?: number; cursor?: string } = {}) => {
      const query = new URLSearchParams();
      if (params.sort) query.set("sort", params.sort);
      if (params.limit) query.set("limit", String(params.limit));
      if (params.cursor) query.set("cursor", params.cursor);
      const suffix = query.toString() ? `?${query}` : "";
      return request<Page<T>>(`/api/admin/${name}${suffix}`);
    },
    count: (name: string) => request<{ count: number }>(`/api/admin/${name}/count`),
    get: <T = any>(name: string, id: string) => request<T>(`/api/admin/${name}/${id}`),
    create: <T = any>(name: string, body: unknown) =>
      request<T>(`/api/admin/${name}`, { method: "POST", body: JSON.stringify(body) }),
    update: <T = any>(name: string, id: string, body: unknown) =>
      request<T>(`/api/admin/${name}/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (name: string, id: string) => request(`/api/admin/${name}/${id}`, { method: "DELETE" }),
    removeAll: (name: string) => request(`/api/admin/${name}`, { method: "DELETE" }),
    bulk: (name: string, records: unknown[]) =>
      request<{ count: number }>(`/api/admin/${name}/bulk`, { method: "POST", body: JSON.stringify({ records }) }),
  },

  files: {
    uploadPublic: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return request<{ url: string; file_name: string; file_size: number; kind: string }>("/api/files/public", {
        method: "POST",
        body: form,
      });
    },
    uploadPrivate: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return request<{ key: string; file_name: string; file_size: number; kind: string }>("/api/files/private", {
        method: "POST",
        body: form,
      });
    },
    sign: (key: string) => request<{ signed_url: string }>(`/api/files/sign?key=${encodeURIComponent(key)}`),
  },

  backup: {
    exportJson: () => request("/api/admin/backup/export"),
    restore: (payload: unknown) =>
      request<{ ok: boolean; restored: Record<string, number> }>("/api/admin/backup/restore", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    zipUrl: () => `${BASE}/api/admin/backup/export.zip`,
  },
};

export const publicApi = {
  site: () => request<any>("/api/public/site"),
  home: () => request<any>("/api/public/home"),
  resume: () => request<any>("/api/public/resume"),
  skills: () => request<any>("/api/public/skills"),
  projects: () => request<any>("/api/public/projects"),
  hobbies: () => request<any>("/api/public/hobbies"),
  articles: () => request<any>("/api/public/articles"),
  article: (slug: string) => request<any>(`/api/public/articles/${encodeURIComponent(slug)}`),
  achievements: () => request<any>("/api/public/achievements"),
  contact: (body: { name: string; email: string; subject?: string; message: string; company?: string }) =>
    request<{ ok: boolean }>("/api/public/contact", { method: "POST", body: JSON.stringify(body) }),
};