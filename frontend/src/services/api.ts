
const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080"
).replace(/\/$/, "");

let accessToken: string | null = null;

export function definirAccessToken(token: string | null) {
  accessToken = token;
}

export function limparAccessToken() {
  accessToken = null;
}

export async function api<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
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
      limparAccessToken();

      throw new Error(
        "Sessão inválida ou credenciais incorretas."
      );
    }

    if (response.status === 403) {
      throw new Error(
        "Você não tem permissão para realizar esta operação."
      );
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
