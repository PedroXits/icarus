//operações financeiras
import { api } from "./api";
import { listContracts, listPartners } from "./contractService";
import { listClients } from "./clientService";
import type { FinancialLaunch, MovementType } from "../components/Financial/NewFinancialLaunchModal";
import type { RegisterPaymentData } from "../components/Financial/RegisterPaymentModal";

type Category = {
    id: number;
    nome: string;
    ativo: boolean;
    tipoMovimento: MovementType | "ambas";
};

type LaunchResponse = {
    id: number;
    dataPrevista: string;
    descricao: string | null;
    categoriaId: number;
    contratacaoId: number | null;
    origemDestino: string | null;
    tipoMovimento: MovementType;
    valorPrevisto: number;
    numeroParcela: number | null;
};

const statuses = {
    pendente: "pending",
    parcial: "partial",
    quitado: "paid",
    atrasado: "overdue",
    cancelado: "cancelled",
} as const;

export async function loadFinancialLookups() {
    const [categories, contracts, partners, clients] = await Promise.all([
        api<Category[]>("/api/categorias-financeiras"), listContracts(), listPartners(), listClients(),
    ]);
    const clientsById = new Map(clients.map((client) => [client.id, client.name]));
    const partnersById = new Map(partners.map((partner) => [partner.id, partner.nome]));
    return {
        categories,
        contracts: contracts.map((contract) => ({
            value: String(contract.id),
            clientName: clientsById.get(contract.clienteId) ?? "Cliente #" + contract.clienteId,
            description: [contract.tipoAcao, partnersById.get(contract.parceiroId ?? 0)].filter(Boolean).join(" · "),
        })),
    };
}

export type FinancialLookups = Awaited<ReturnType<typeof loadFinancialLookups>>;

export function periodQuery(period: string) {
    const [year, month] = period.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();
    return new URLSearchParams({ inicio: period + "-01", fim: period + "-" + lastDay });
}

export async function listLaunches(period: string, lookups: FinancialLookups) {
    const query = periodQuery(period);
    const [launches, situations] = await Promise.all([
        api<LaunchResponse[]>("/api/lancamentos?" + query),
        api<{ lancamentoId: number; situacao: keyof typeof statuses; valorRealizado: number; saldoPendente: number }[]>("/api/lancamentos/situacoes?" + query),
    ]);
    const byId = new Map(situations.map((item) => [item.lancamentoId, { status: statuses[item.situacao], settledAmount: item.valorRealizado, remainingAmount: item.saldoPendente }]));
    return launches.map((item): FinancialLaunch => ({
        id: item.id,
        date: item.dataPrevista,
        description: item.descricao ?? "",
        category: lookups.categories.find((category) => category.id === item.categoriaId)?.nome ?? "",
        originDestination: item.origemDestino ?? "",
        type: item.tipoMovimento,
        plannedAmount: item.valorPrevisto,
        status: "pending",
        ...byId.get(item.id),
        relatedContract: item.contratacaoId ? String(item.contratacaoId) : "",
        installmentNumber: item.numeroParcela ? String(item.numeroParcela) : "",
    }));
}

const defaultCategory = { entrada: "Honorários", saida: "Aluguel" };

function compatible(category: Category, type: MovementType) {
    return category.tipoMovimento === type || category.tipoMovimento === "ambas";
}

export function categoriesFor(lookups: FinancialLookups, type: MovementType, current?: string) {
    const names = lookups.categories.filter((category) =>
        (category.ativo || category.nome === current) && compatible(category, type)
    ).map((category) => category.nome);
    if (!names.some((name) => name.toLowerCase() === defaultCategory[type].toLowerCase())) {
        names.push(defaultCategory[type]);
    }
    return [...new Set(names)];
}

export async function saveLaunch(launch: Omit<FinancialLaunch, "id">, lookups: FinancialLookups, id?: number, installmentCount = 1) {
    const matches = (item: Category) => compatible(item, launch.type) &&
        item.nome.toLowerCase() === launch.category.toLowerCase();
    let category = lookups.categories.find(matches);
    if (!category && launch.category === defaultCategory[launch.type]) {
        const existing = await api<Category[]>("/api/categorias-financeiras?nome=" + encodeURIComponent(launch.category));
        category = existing.find(matches) ?? await api<Category>("/api/categorias-financeiras", {
            method: "POST",
            body: JSON.stringify({ nome: launch.category, tipoMovimento: launch.type }),
        });
    }
    if (!category) throw new Error("Selecione uma categoria compatível com o lançamento.");
    const common = {
        categoriaId: category.id,
        contratacaoId: launch.relatedContract ? Number(launch.relatedContract) : null,
        tipoMovimento: launch.type,
        origemDestino: launch.originDestination,
        descricao: launch.description,
    };
    if (!id && installmentCount > 1) {
        const result = await api<{ parcelas: { lancamentoId: number; dataPrevista: string }[] }>("/api/parcelamentos", {
            method: "POST",
            body: JSON.stringify({
                ...common,
                quantidadeParcelas: installmentCount,
                valorTotal: launch.plannedAmount,
                dataPrimeiroVencimento: launch.date,
            }),
        });
        const first = result.parcelas[0];
        return { id: first.lancamentoId, dataPrevista: first.dataPrevista };
    }
    return api<LaunchResponse>("/api/lancamentos" + (id ? "/" + id : ""), {
        method: id ? "PUT" : "POST",
        body: JSON.stringify({
            ...common,
            dataPrevista: launch.date,
            valorPrevisto: launch.plannedAmount,
        }),
    });
}

export function registerPayment(id: number, payment: RegisterPaymentData) {
    return api("/api/pagamentos", {
        method: "POST",
        body: JSON.stringify({
            lancamentoId: id,
            valor: payment.value,
            dataPagamento: payment.date,
            meioPagamento: payment.paymentMethod,
            observacoes: payment.observations,
        }),
    });
}

export function cancelLaunch(id: number, motivo: string) {
    return api("/api/lancamentos/" + id + "/cancelar", {
        method: "PATCH", body: JSON.stringify({ motivo }),
    });
}

type Totals = { entradas: number; saidas: number; resultadoPeriodo: number };
type Evolution = { mes: string; previsto: Totals; realizado: Totals };

export async function loadFinancialOverview(period: string) {
    const query = periodQuery(period);
    const [year, month] = period.split("-").map(Number);
    const dates = Array.from({ length: 6 }, (_, index) => new Date(year, month - 6 + index, 1));
    const first = dates[0];
    const evolutionQuery = new URLSearchParams(query);
    evolutionQuery.set("inicio", first.getFullYear() + "-" + String(first.getMonth() + 1).padStart(2, "0") + "-01");
    const [summary, evolution, payments, categories] = await Promise.all([
        api<{ realizado: Totals }>("/api/dashboard/financeiro?" + query),
        api<Evolution[]>("/api/dashboard/financeiro/evolucao?" + evolutionQuery),
        api<{ categoriaId: number; tipoMovimento: MovementType; valor: number }[]>("/api/pagamentos?" + query),
        api<Category[]>("/api/categorias-financeiras"),
    ]);
    const byMonth = new Map(evolution.map((item) => [item.mes, item]));
    const flow = dates.map((date) => {
        const key = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
        const item = byMonth.get(key);
        return {
            month: date.toLocaleDateString("pt-BR", { month: "short" }),
            revenueRealized: item?.realizado.entradas ?? 0,
            expensesRealized: item?.realizado.saidas ?? 0,
            revenueForecast: item?.previsto.entradas ?? 0,
            expensesForecast: item?.previsto.saidas ?? 0,
        };
    });
    const expenseTotals = new Map<number, number>();
    for (const payment of payments) {
        if (payment.tipoMovimento === "saida") {
            expenseTotals.set(payment.categoriaId, (expenseTotals.get(payment.categoriaId) ?? 0) + payment.valor);
        }
    }
    const expenses = Array.from(expenseTotals, ([id, value]) => ({
        title: categories.find((category) => category.id === id)?.nome ?? "Categoria #" + id,
        value,
    })).sort((a, b) => b.value - a.value);
    return { summary: summary.realizado, flow, expenses };
}

export type FinancialOverview = Awaited<ReturnType<typeof loadFinancialOverview>>;

export async function loadFinancialSummary(inicio: string, fim: string) {
    const query = new URLSearchParams({ inicio, fim });
    const { realizado } = await api<{ realizado: Totals }>("/api/dashboard/financeiro?" + query);
    return realizado;
}

export type LaunchPayment = {
    id: number;
    dataPagamento: string;
    valor: number;
    meioPagamento: string | null;
    observacoes: string | null;
};

export async function listLaunchPayments(id: number, signal: AbortSignal) {
    const items = await api<LaunchPayment[]>("/api/pagamentos/lancamento/" + id, { signal });
    return items.sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento) || b.id - a.id);
}
