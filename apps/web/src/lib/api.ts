import { z } from "zod";
import { webEnv } from "./env";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? window.localStorage.getItem("accessToken") : null;

  const mergedHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (token) mergedHeaders["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${webEnv.NEXT_PUBLIC_SERVER_URL}${path}`, {
    credentials: "include",
    headers: mergedHeaders,
    ...init,
  });

  if (!response.ok) {
    // If unauthorized, try refresh once and retry the request
    if (response.status === 401 && !((init?.headers as any)?.["X-Retry"])) {
      try {
        const refreshRes = await fetch(`${webEnv.NEXT_PUBLIC_SERVER_URL}/api/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (refreshRes.ok) {
          const refreshed = await refreshRes.json().catch(() => ({} as any));
          if (refreshed?.tokens?.accessToken) {
            window.localStorage.setItem("accessToken", refreshed.tokens.accessToken);
            // retry original request with a marker to avoid loops
            return request<T>(path, {
              ...init,
              headers: { ...(init?.headers as any), "X-Retry": "1" },
            });
          }
        }
      } catch (e) {
        // ignore and fall through to error throw below
      }
    }

    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  delete: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "DELETE",
      body: body ? JSON.stringify(body) : null,
    }),
};

export const dashboardResponseSchema = z.array(
  z.object({
    id: z.string(),
    query: z.string(),
    status: z.string(),
    updatedAt: z.string(),
    createdAt: z.string(),
  }),
);
