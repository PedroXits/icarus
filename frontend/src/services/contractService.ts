import { api } from "./api";

export type Contract = {
    id: number;
    clienteId: number;
    parceiroId: number | null;
    tipoAcao: string;
    criadoEm: string;
    atualizadoEm: string | null;
    status: "em_andamento" | "concluida" | "cancelada";
};

export type Partner = {
    id: number;
    nome: string;
    telefone: string | null;
    email: string | null;
    observacoes: string | null;
    ativo: boolean;
};

export const listContracts = () => api<Contract[]>("/api/contratacoes");
export const listPartners = () => api<Partner[]>("/api/parceiros");
