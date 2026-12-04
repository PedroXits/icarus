import { ChartPie } from "lucide-react";

import "./ExpenseCategoriesChart.css";

// mock das categorias de despesas
const colors = ["#5A151B", "#D9A653", "#A45735", "#BDA080", "#f0d7b7"];

// calcula o valor total das despesas
function getTotal(expenses: { value: number }[]) {
    return expenses.reduce((total, category) => total + category.value, 0);
}

// formata os valores financeiros em reais
function formatCurrency(value: number) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}

// calcula o percentual de cada categoria
function getPercentage(value: number, total: number) {
    return total ? Math.round((value / total) * 100) : 0;
}

// cria as divisões coloridas do gráfico de rosca
function getDonutGradient(expenseCategories: { value: number; color: string }[], totalExpenses: number) {
    if (!totalExpenses) return colors[4];
    let currentPercentage = 0;

    const segments = expenseCategories.map((category) => {
        const start = currentPercentage;

        currentPercentage +=
            (category.value / totalExpenses) * 100;

        return `${category.color} ${start}% ${currentPercentage}%`;
    });

    return `conic-gradient(${segments.join(", ")})`;
}

export default function ExpenseCategoriesChart({ expenses }: { expenses: { title: string; value: number }[] }) {
    const expenseCategories = expenses.map((item, index) => ({ ...item, color: colors[index % colors.length] }));
    const totalExpenses = getTotal(expenseCategories);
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
                        background: getDonutGradient(expenseCategories, totalExpenses),
                    }}
                    role="img"
                    aria-label={`Total de despesas: ${formatCurrency(totalExpenses)}. ${
                        expenseCategories
                            .map(
                                (category) =>
                                    `${category.title}: ${getPercentage(category.value, totalExpenses)}%`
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
                                {category.title} ({getPercentage(category.value, totalExpenses)}%)
                            </span>

                        </li>
                    ))}
                </ul>

            </div>
        </section>
    );
}
