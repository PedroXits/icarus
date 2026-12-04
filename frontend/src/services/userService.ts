import { api } from "./api";

export type Profile = "ADMIN" | "ASSISTENTE";
export const profileLabels = { ADMIN: "Administrador", ASSISTENTE: "Assistente" };
export interface User {
    id: number;
    nome: string;
    email: string;
    perfil: Profile;
    ativo: boolean;
    criadoEm: string;
    atualizadoEm: string;
}

const url = "/api/usuarios";
type UserFields = Pick<User, "nome" | "email" | "perfil">;

export const listUsers = (signal?: AbortSignal) => api<User[]>(url, { signal });
export const createUser = (fields: UserFields, senha: string) =>
    api<User>(url, { method: "POST", body: JSON.stringify({ ...fields, senha }) });
export const updateUser = (id: number, fields: UserFields) =>
    api<void>(url + "/" + id, { method: "PUT", body: JSON.stringify(fields) });
export const changeAccess = (user: User) =>
    api<User>(url + "/" + user.id + (user.ativo ? "/desativar" : "/reativar"), { method: "PATCH" });
export const deleteUser = (id: number) => api<void>(url + "/" + id, { method: "DELETE" });
