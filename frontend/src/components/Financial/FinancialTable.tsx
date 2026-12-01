import { useState } from "react";
import { Clock3, Search, Plus, ListFilter, ChevronDown, Eye, MoreVertical } from "lucide-react";

import "./FinancialTable.css";

type MovementType = "entrada" | "saida";

type LaunchStatus = "pending" | "partial" | "paid" | "cancelled";

type FinancialLaunch = {
    id: number;
    date: string;
    description: string;
    category: string;
    originDestination: string;
    type: MovementType;
    plannedAmount: number;
    status: LaunchStatus;
};

// mock dos lançamentos financeiros
const financialLaunches: FinancialLaunch[] = [
    {
        id: 1,
        date: "10/02/2026",
        description: "Honorários contratuais",
        category: "Honorários",
        originDestination: "João Santos",
        type: "entrada",
        plannedAmount: 2400,
        status: "pending",
    },
    {
        id: 2,
        date: "28/02/2026",
        description: "Aluguel do escritório",
        category: "Aluguel",
        originDestination: "Imobiliária",
        type: "saida",
        plannedAmount: 1800,
        status: "paid",
    },
];

// opções de situação
const statusLabels: Record<LaunchStatus, string> = {
    pending: "Pendente",
    partial: "Parcial",
    paid: "Pago",
    cancelled: "Cancelado",
};

// formata os valores financeiros em reais
function formatCurrency(value: number) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}

function normalizeText(value: string) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

export default function FinancialTable() {

    const [searchTerm, setSearchTerm] = useState("");

    const normalizedSearch = normalizeText(searchTerm);

    const filteredLaunches = financialLaunches.filter((launch) => {

        const matchesSearch =
            normalizedSearch.length === 0 ||
            normalizeText(launch.description).includes(normalizedSearch) ||
            normalizeText(launch.category).includes(normalizedSearch) ||
            normalizeText(launch.originDestination).includes(normalizedSearch);

        return matchesSearch;
    });

    return (
        <section className="financial-launch-table-card">

            {/* cabeçalho da tabela */}
            <div className="financial-launch-table-header">

                <h2>
                    <Clock3 size={24} strokeWidth={1.8} />
                    Lançamentos
                </h2>

                {/* pesquisa, filtros e botão de novo lançamento */}
                <div className="financial-launch-toolbar">

                    {/* campo de pesquisa */}
                    <div className="financial-launch-search">
                        <Search size={19} strokeWidth={1.6} />

                        <input
                            type="search"
                            placeholder="Buscar por descrição, categoria ou cliente..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                            aria-label="Buscar lançamentos"
                        />
                    </div>

                    {/* filtro de tipo */}
                    <button
                        type="button"
                        className="financial-launch-filter-button"
                    >
                        <ListFilter size={18} strokeWidth={1.8} />

                        <span>Todos os tipos</span>

                        <ChevronDown
                            className="financial-launch-filter-arrow"
                            size={17}
                        />
                    </button>

                    {/* filtro de categoria */}
                    <button
                        type="button"
                        className="financial-launch-filter-button category"
                    >
                        <ListFilter size={18} strokeWidth={1.8} />

                        <span>Todas as categorias</span>

                        <ChevronDown
                            className="financial-launch-filter-arrow"
                            size={17}
                        />
                    </button>

                    {/* botão de novo lançamento */}
                    <button
                        type="button"
                        className="financial-new-launch-button"
                    >
                        <Plus size={20} strokeWidth={2} />
                        Novo lançamento
                    </button>

                </div>
            </div>

            {/* tabela de lançamentos */}
            <div className="financial-launch-table-wrapper">

                <table className="financial-launch-table">

                    <thead>
                        <tr>
                            <th>Data prevista</th>
                            <th>Descrição</th>
                            <th>Categoria</th>
                            <th>Origem/Destino</th>
                            <th>Tipo</th>
                            <th>Valor previsto</th>
                            <th>Situação</th>
                            <th>Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredLaunches.length > 0 ? (
                            filteredLaunches.map((launch) => (
                                <tr key={launch.id}>

                                    {/* data prevista */}
                                    <td>
                                        <span className="financial-launch-date">
                                            {launch.date}
                                        </span>
                                    </td>

                                    {/* descrição */}
                                    <td>
                                        <span className="financial-launch-description">
                                            {launch.description}
                                        </span>
                                    </td>

                                    {/* categoria */}
                                    <td>
                                        <span>{launch.category}</span>
                                    </td>

                                    {/* origem ou destino */}
                                    <td>
                                        <span className="financial-launch-origin">
                                            {launch.originDestination}
                                        </span>
                                    </td>

                                    {/* tipo de movimentação */}
                                    <td>
                                        <span
                                            className={`financial-launch-type ${
                                                launch.type === "entrada"
                                                    ? "entry"
                                                    : "expense"
                                            }`}
                                        >
                                            {launch.type === "entrada"
                                                ? "Entrada"
                                                : "Saída"}
                                        </span>
                                    </td>

                                    {/* valor previsto */}
                                    <td>
                                        <span className="financial-launch-value">
                                            {formatCurrency(launch.plannedAmount)}
                                        </span>
                                    </td>

                                    {/* situação do lançamento */}
                                    <td>
                                        <span
                                            className={`financial-launch-status ${launch.status}`}
                                        >
                                            {statusLabels[launch.status]}
                                        </span>
                                    </td>

                                    {/* ações */}
                                    <td>
                                        <div className="financial-launch-actions">

                                            {/* botão para visualizar lançamento */}
                                            <button
                                                type="button"
                                                title="Visualizar lançamento"
                                                aria-label={`Visualizar lançamento: ${launch.description}`}
                                            >
                                                <Eye size={18} />
                                            </button>

                                            {/* botão de mais ações */}
                                            <button
                                                type="button"
                                                title="Mais ações"
                                                aria-label={`Mais ações para ${launch.description}`}
                                            >
                                                <MoreVertical size={19} />
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="financial-launch-empty-state"
                                >
                                    Nenhum lançamento encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>

                </table>
            </div>

        </section>
    );
}