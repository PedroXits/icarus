import { CircleDollarSign, CreditCard, Wallet, FileText } from "lucide-react";

import type { FinancialOverview } from "../../services/financialService";
import "./SummaryCards.css";

// mock indicadores do financeiro
const summaryItems = [
    {
        title: "Receitas no mês",
        icon: CircleDollarSign,
    },
    {
        title: "Despesas no mês",
        icon: CreditCard,
    },
    {
        title: "Saldo do mês",
        icon: Wallet,
    },
    {
        title: "Total de lançamentos",
        icon: FileText,
    }
];

export default function SummaryCards({ overview, count }: { overview: FinancialOverview | null; count: number }) {
    const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    const values = [
        overview && currency.format(overview.summary.entradas),
        overview && currency.format(overview.summary.saidas),
        overview && currency.format(overview.summary.resultadoPeriodo),
        count,
    ];
    return (
        <section className="financial-summary-cards">

            {/* percorre os indicadores e cria um cartão para cada um */}
            {summaryItems.map((item, index) => {
                const Icon = item.icon;

                return (
                    <div className="financial-summary-card" key={item.title}>

                        {/* ícone e título do indicador */}
                        <div className="financial-summary-card-header">
                            <Icon
                                className="financial-summary-card-icon"
                                size={37}
                                strokeWidth={1.8}
                            />

                            <span className="financial-summary-card-title">
                                {item.title}
                            </span>
                        </div>

                        {/* valor do indicador */}
                        <strong className="financial-summary-card-value">
                            {values[index] ?? "—"}
                        </strong>

                        {/* ícone decorativo de fundo */}
                        <Icon
                            className="financial-summary-card-decoration"
                            size={75}
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </div>
                );

            })}
            
        </section>
    );
}