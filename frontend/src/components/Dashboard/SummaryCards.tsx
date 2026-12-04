import { Users, Folder, Scale, CircleDollarSign } from "lucide-react";

import "./SummaryCards.css";

// mock indicadores do dash
const summaryItems = [
    {
        title: "Total de clientes",
        icon: Users,
    },
    {
        title: "Contratações em andamento",
        icon: Folder,
    },
    {
        title: "Audiências no mês",
        icon: Scale,
    },
    {
        title: "Receitas no mês",
        icon: CircleDollarSign,
    },
];

export default function SummaryCards({ clientCount, contractCount, revenue }: {
    clientCount?: number;
    contractCount?: number;
    revenue?: number;
}) {
    const values = [clientCount, contractCount, undefined,
        revenue?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })];
    return (
        <section className="summary-cards">

            {/* percorre os indicadores e cria um cartão para cada um */}
            {summaryItems.map((item, index) => {
                const Icon = item.icon;

                return (
                    <div className="summary-card" key={item.title}>
                        
                        {/* ícone e nome do indicador */}
                        <div className="summary-card-header">
                            <Icon
                                className="summary-card-icon"
                                size={37}
                                strokeWidth={1.8}
                            />

                            <span className="summary-card-title">
                                {item.title}
                            </span>
                        </div>

                        {/* valor do indicador */}
                        <strong className="summary-card-value">
                            {values[index] ?? "—"}
                        </strong>

                        {/* ícone decorativo de fundo */}
                        <Icon
                            className="summary-card-decoration"
                            size={75}
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </div>
                );

            })}

        </section>
    );
};