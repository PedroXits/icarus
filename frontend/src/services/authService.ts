import { api, definirAccessToken } from "./api";

export async function login(email: string, senha: string, remember: boolean) {
  const response = await api<{ accessToken: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, senha }),
  });
  definirAccessToken(response.accessToken, remember);
}
