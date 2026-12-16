"use client";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

async function refresh(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => setTimeout(() => (refreshing = null), 0));
  }
  return refreshing;
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  const next = window.location.pathname + window.location.search;
  window.location.href = `/login?next=${encodeURIComponent(next)}`;
}

export const NETWORK_ERROR = "კავშირი ვერ დამყარდა — შეამოწმეთ ინტერნეტი და სცადეთ თავიდან";

/** fetch that turns the browser's English "Failed to fetch" into a Georgian message */
export async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new HttpError(0, NETWORK_ERROR);
  }
}

/** fetch JSON from our API; transparently refreshes the access token once on 401 */
export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const opts: RequestInit = { credentials: "same-origin", ...rest };
  if (json !== undefined) {
    opts.body = JSON.stringify(json);
    opts.headers = { "Content-Type": "application/json", ...(rest.headers ?? {}) };
    opts.method = rest.method ?? "POST";
  }
  let res = await safeFetch(url, opts);
  if (res.status === 401 && !url.startsWith("/api/auth/")) {
    if (await refresh()) res = await safeFetch(url, opts);
    if (res.status === 401) {
      redirectToLogin();
      throw new HttpError(401, "სესია ამოიწურა");
    }
  }
  const data = res.headers.get("content-type")?.includes("application/json") ? await res.json() : null;
  if (!res.ok) throw new HttpError(res.status, (data as { error?: string })?.error ?? `შეცდომა (${res.status})`);
  return data as T;
}

export function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" && v !== false) sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
