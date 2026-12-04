//operações relacionadas aos clientes
import { api } from "./api";
import type { Client } from "../components/Clients/Client";

type ClientResponse = {
    id: number;
    nomeCompleto: string;
    cpf: string | null;
    telefone: string | null;
    email: string | null;
    observacoes: string | null;
    ativo: boolean | null;
    criadoEm: string;
    atualizadoEm: string;
};

function mapClient(client: ClientResponse): Client {
    return {
        id: client.id,
        name: client.nomeCompleto,
        cpf: client.cpf ?? "",
        phone: client.telefone ?? "",
        email: client.email ?? "",
        observations: client.observacoes ?? "",
        status: client.ativo == null ? "unknown" : client.ativo ? "active" : "inactive",
        processCount: null,
        registeredAt: new Date(client.criadoEm).toLocaleDateString("pt-BR"),
        registeredTimestamp: client.criadoEm,
        updatedTimestamp: client.atualizadoEm,
        updatedAt: new Date(client.atualizadoEm ?? client.criadoEm).toLocaleDateString("pt-BR"),
    };
}

export async function listClients() {
    return (await api<ClientResponse[]>("/api/clientes")).map(mapClient);
}

export function deleteClient(id: number) {
    return api<void>("/api/clientes/" + id, { method: "DELETE" });
}

export async function saveClient(client: Omit<Client, "id">, id?: number) {
    return mapClient(await api<ClientResponse>(id ? "/api/clientes/" + id : "/api/clientes", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify({
            nomeCompleto: client.name,
            ativo: client.status === "unknown" ? undefined : client.status === "active",
            cpf: client.cpf.replace(/\D/g, "") || null,
            telefone: client.phone,
            email: client.email,
            observacoes: client.observations,
        }),
    }));
}
