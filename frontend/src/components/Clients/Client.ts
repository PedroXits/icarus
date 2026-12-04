// estrutura dos dados de um cliente
export interface Client {
    id: number;
    name: string;
    cpf: string;
    phone: string;
    email: string;
    processCount: number | null;
    status: "active" | "inactive" | "unknown";
    registeredAt: string;
    registeredTimestamp?: string;
    observations: string;
    updatedAt: string;
    updatedTimestamp?: string;
}