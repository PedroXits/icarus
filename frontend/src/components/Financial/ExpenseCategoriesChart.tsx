import { ChartPie } from "lucide-react";

import "./ExpenseCategoriesChart.css";

// mock das categorias de despesas
const expenseCategories = [
    {
        title: "Custas processuais",
        value: 2835,
        color: "#3D0106",
    },
    {
        title: "Honorários externos",
        value: 1620,
        color: "#D9A653",
    },
    {
        title: "Material de escritório",
        value: 810,
        color: "#A45735",
    },
    {
        title: "Deslocamento",
        value: 742.5,
        color: "#BDA080",
    },
    {
        title: "Outros",
        value: 742.5,
        color: "#f0d7b7",
    },
];

// calcula o valor total das despesas
const totalExpenses = expenseCategories.reduce(
    (total, category) => total + category.value,
    0
);

// formata os valores financeiros em reais
function formatCurrency(value: number) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}

// calcula o percentual de cada categoria
function getPercentage(value: number) {
    return Math.round((value / totalExpenses) * 100);
}

// cria as divisões coloridas do gráfico de rosca
function getDonutGradient() {
    let currentPercentage = 0;

    const segments = expenseCategories.map((category) => {
        const start = currentPercentage;

        currentPercentage +=
            (category.value / totalExpenses) * 100;

        return `${category.color} ${start}% ${currentPercentage}%`;
    });

    return `conic-gradient(${segments.join(", ")})`;
}

export default function ExpenseCategoriesChart() {
    return (
        <section className="expense-categories-card">

            {/* título do painel */}
            <h2 className="expense-categories-title">
                <ChartPie size={24} strokeWidth={1.8} />
                Categorias de despesas
            </h2>

            <div className="expense-categories-content">

                {/* gráfico de rosca */}
                <div
                    className="expense-categories-donut"
                    style={{
                        background: getDonutGradient(),
                    }}
                    role="img"
                    aria-label={`Total de despesas: ${formatCurrency(totalExpenses)}. ${
                        expenseCategories
                            .map(
                                (category) =>
                                    `${category.title}: ${getPercentage(category.value)}%`
                            )
                            .join(", ")
                    }`}
                >
                    {/* informações exibidas no centro do gráfico */}
                    <div className="expense-categories-center">
                        <strong>{formatCurrency(totalExpenses)}</strong>
                        <span>Total</span>
                    </div>
                </div>

                {/* legenda do gráfico */}
                <ul className="expense-categories-legend">
                    {expenseCategories.map((category) => (
                        <li key={category.title}>

                            <span
                                className="expense-categories-dot"
                                style={{
                                    backgroundColor: category.color,
                                }}
                                aria-hidden="true"
                            />

                            <span className="expense-categories-label">
                                {category.title} ({getPercentage(category.value)}%)
                            </span>

                        </li>
                    ))}
                </ul>

            </div>
        </section>
    );
}
