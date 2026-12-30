import { useAuthStore } from "@/stores/auth.ts";

// The API server's own address. Used directly only for GitHub and Google login,
// because those are full-page visits, not fetch requests.
export const BACKEND_URL = "http://localhost:3000";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
  /** The token is missing, expired or revoked: the user must log in again. */
  get isAuth(): boolean {
    if (this.status !== 401) return false;
    const text = this.message.toLowerCase();
    return text.includes("log in") || text.includes("token") || text.includes("expired");
  }
}

type Method = "GET" | "POST" | "DELETE";

/** One place that talks to the backend through the /api proxy. */
export async function request<T>(path: string, method: Method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = useAuthStore.getState().token;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the exchange server. Is the backend running?");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error === "string" ? data.error : `Request failed (${response.status})`;
    const error = new ApiError(response.status, message);
    if (error.isAuth) useAuthStore.getState().clear();
    throw error;
  }
  return data as T;
}
