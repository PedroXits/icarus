
const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080"
).replace(/\/$/, "");

const tokenKey = "icarus.accessToken";
export const sessionEvent = "icarus:session";
const activityKey = "icarus.lastActivity";
const idleLimit = 15 * 60_000;

function sessionStore() {
  return sessionStorage.getItem(tokenKey) ? sessionStorage : localStorage;
}

function currentToken() {
  return sessionStore().getItem(tokenKey);
}

function claims(token: string | null) {
  try {
    const payload = token?.split(".")[1];
    if (!payload) return null;
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as {
      exp: number; perfil: string; usuarioId: number;
    };
  } catch {
    return null;
  }
}

export function sessionUser() {
  return claims(currentToken());
}

function expiresAt(token: string | null) {
  const exp = claims(token)?.exp;
  return typeof exp === "number" ? exp * 1000 : 0;
}

export function definirAccessToken(token: string | null, remember = false) {
  const previous = sessionStore();
  previous.removeItem(activityKey);
  sessionStorage.removeItem(tokenKey);
  localStorage.removeItem(tokenKey);
  if (token) {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(activityKey, String(Date.now()));
    storage.setItem(tokenKey, token);
  }
  window.dispatchEvent(new Event(sessionEvent));
}

export function limparAccessToken() {
  definirAccessToken(null);
}

export function sessaoAtiva() {
  const now = Date.now();
  const expiration = expiresAt(currentToken());
  const last = Number(sessionStore().getItem(activityKey)) || expiration - idleLimit;
  return expiration > now && now - last < idleLimit;
}

export function monitorarAtividade() {
  let pending = false;
  let dirty = false;
  let lastWrite = 0;
  let lastAttempt = 0;
  const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove", "input"];

  function activity(event: Event) {
    const now = Date.now();
    if (!event.isTrusted || document.hidden || now === lastWrite || !sessaoAtiva()) return;
    sessionStore().setItem(activityKey, String(now));
    lastWrite = now;
    dirty = true;
  }

  async function tick() {
    const token = currentToken();
    if (!token) return;
    if (!sessaoAtiva()) {
      limparAccessToken();
      return;
    }
    if (!dirty || pending || Date.now() - lastAttempt < 10_000) return;
    const storage = sessionStore();
    dirty = false;
    pending = true;
    lastAttempt = Date.now();
    try {
      const response = await api<{ accessToken: string }>("/api/auth/renovar", { method: "POST" });
      if (storage.getItem(tokenKey) === token && sessaoAtiva()) {
        storage.setItem(tokenKey, response.accessToken);
        window.dispatchEvent(new Event(sessionEvent));
      }
    } catch {
      dirty = currentToken() === token;
    } finally {
      pending = false;
    }
  }

  for (const name of events) window.addEventListener(name, activity, { passive: true, capture: true });
  const timer = window.setInterval(tick, 1000);
  return () => {
    window.clearInterval(timer);
    for (const name of events) window.removeEventListener(name, activity, true);
  };
}
export async function api<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  const accessToken = sessaoAtiva() ? currentToken() : null;
  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (endpoint !== "/api/auth/login" && accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers
    }
  );

  if (!response.ok) {

    if (response.status === 401) {
      if (accessToken && currentToken() === accessToken && headers.has("Authorization")) limparAccessToken();

      throw new Error(
        "Sessão inválida ou credenciais incorretas."
      );
    }

    if (response.status === 403) {
      throw new Error(
        "Você não tem permissão para realizar esta operação."
      );
    }

    if (response.status < 500 && response.headers.get("Content-Type")?.includes("application/problem+json")) {
      const problem = await response.json().catch(() => null) as {
        detail?: string;
        campos?: Record<string, string>;
      } | null;
      const messages = Object.values(problem?.campos ?? {});
      if (messages.length) throw new Error(messages.join(" "));
      if (problem?.detail) throw new Error(problem.detail);
    }

    throw new Error(
      `Erro na comunicação com a API (${response.status}).`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
