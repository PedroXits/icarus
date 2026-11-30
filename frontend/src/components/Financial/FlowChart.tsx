import { useState } from "react";
import { TrendingUp } from "lucide-react";

import "./FlowChart.css";

type ChartView = "realizado" | "previsto" | "comparativo";

type SeriesKey =
    | "revenueRealized"
    | "expensesRealized"
    | "revenueForecast"
    | "expensesForecast";

type ChartSeries = {
    key: SeriesKey;
    label: string;
    color: "income" | "expenses";
    dashed?: boolean;
};

type FlowData = {
    month: string;
    revenueRealized: number;
    expensesRealized: number;
    revenueForecast: number;
    expensesForecast: number;
};

// mock do fluxo financeiro
const chartData: FlowData[] = [
    {
        month: "Jun",
        revenueRealized: 14000,
        expensesRealized: 5000,
        revenueForecast: 16000,
        expensesForecast: 7000,
    },
    {
        month: "Jul",
        revenueRealized: 18000,
        expensesRealized: 6500,
        revenueForecast: 22500,
        expensesForecast: 9000,
    },
    {
        month: "Ago",
        revenueRealized: 15500,
        expensesRealized: 6000,
        revenueForecast: 19500,
        expensesForecast: 9000,
    },
    {
        month: "Set",
        revenueRealized: 23000,
        expensesRealized: 9500,
        revenueForecast: 28000,
        expensesForecast: 12000,
    },
    {
        month: "Out",
        revenueRealized: 21000,
        expensesRealized: 8000,
        revenueForecast: 33000,
        expensesForecast: 14000,
    },
    {
        month: "Nov",
        revenueRealized: 38000,
        expensesRealized: 8500,
        revenueForecast: 45000,
        expensesForecast: 18000,
    },
];

// limites e posições do gráfico
const chartTop = 30;
const chartBottom = 190;
const chartMaxValue = 50000;

// posições horizontais dos meses
const chartPositions = [90, 196, 302, 408, 514, 620];

// posições e valores das linhas horizontais
const chartTicks = [5, 4, 3, 2, 1, 0].map((level) => ({
    value: 10000 * level,
    y: chartTop + ((5 - level) / 5) * (chartBottom - chartTop),
}));

// opções de visualização do gráfico
const chartViews: { label: string; value: ChartView }[] = [
    { label: "Realizado", value: "realizado" },
    { label: "Previsto", value: "previsto" },
    { label: "Comparativo", value: "comparativo" },
];

// séries exibidas em cada visualização
const seriesByView: Record<ChartView, ChartSeries[]> = {
    realizado: [
        {
            key: "revenueRealized",
            label: "Receitas realizadas",
            color: "income",
        },
        {
            key: "expensesRealized",
            label: "Despesas realizadas",
            color: "expenses",
        },
    ],

    previsto: [
        {
            key: "revenueForecast",
            label: "Receitas previstas",
            color: "income",
        },
        {
            key: "expensesForecast",
            label: "Despesas previstas",
            color: "expenses",
        },
    ],

    comparativo: [
        {
            key: "revenueForecast",
            label: "Receitas previstas",
            color: "income",
            dashed: true,
        },
        {
            key: "revenueRealized",
            label: "Receitas realizadas",
            color: "income",
        },
        {
            key: "expensesForecast",
            label: "Despesas previstas",
            color: "expenses",
            dashed: true,
        },
        {
            key: "expensesRealized",
            label: "Despesas realizadas",
            color: "expenses",
        },
    ],
};

// converte os valores financeiros em posições verticais
function getY(value: number) {
    return chartBottom - (
        (value / chartMaxValue) * (chartBottom - chartTop)
    );
}

// cria os pontos de cada linha
function getPoints(key: SeriesKey) {
    return chartData.map((item, index) => ({
        x: chartPositions[index],
        y: getY(item[key]),
    }));
}

// conecta os pontos para formar as linhas do gráfico
function getLine(points: { x: number; y: number }[]) {
    return points
        .map((point) => `${point.x},${point.y}`)
        .join(" ");
}

// cria a área preenchida abaixo da linha
function getArea(points: { x: number; y: number }[]) {
    return [
        `M ${points[0].x} ${chartBottom}`,
        ...points.map((point) => `L ${point.x} ${point.y}`),
        `L ${points[points.length - 1].x} ${chartBottom}`,
        "Z",
    ].join(" ");
}

export default function FlowChart() {

    // visualização selecionada
    const [selectedView, setSelectedView] =
        useState<ChartView>("realizado");

    // séries correspondentes à visualização selecionada
    const visibleSeries = seriesByView[selectedView];

    // encontra a série de receitas para preencher a área do gráfico
    const revenueSeries = visibleSeries.find(
        (series) => series.color === "income"
    );

    const revenuePoints = revenueSeries
        ? getPoints(revenueSeries.key)
        : [];

    const showRevenueArea = selectedView !== "comparativo";

    return (
        <section className="flow-chart-card">

            {/* cabeçalho do gráfico */}
            <div className="flow-chart-header">

                <h2 className="flow-chart-title">
                    <TrendingUp size={24} strokeWidth={1.8} />
                    Fluxo financeiro
                </h2>

                {/* botões de visualização */}
                <div
                    className="flow-chart-tabs"
                    role="group"
                    aria-label="Visualização do fluxo financeiro"
                >
                    {chartViews.map((view) => (
                        <button
                            key={view.value}
                            type="button"
                            className={`flow-chart-tab ${
                                selectedView === view.value
                                    ? "active"
                                    : ""
                            }`}
                            aria-pressed={selectedView === view.value}
                            onClick={() => setSelectedView(view.value)}
                        >
                            {view.label}
                        </button>
                    ))}
                </div>

            </div>

            {/* gráfico */}
            <div className="flow-chart-content">

                <svg
                    className="flow-chart-graphic"
                    viewBox="0 0 660 235"
                    role="img"
                    aria-label={`Gráfico de fluxo financeiro na visualização ${selectedView}.`}
                >
                    <defs>
                        <linearGradient
                            id="flow-revenue-gradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="#C8974B"
                                stopOpacity="0.18"
                            />

                            <stop
                                offset="100%"
                                stopColor="#C8974B"
                                stopOpacity="0.01"
                            />
                        </linearGradient>
                    </defs>

                    {/* linhas horizontais do gráfico */}
                    <g className="flow-chart-grid">
                        {chartTicks.map((tick, index) => (
                            <line
                                key={index}
                                x1="70"
                                y1={tick.y}
                                x2="645"
                                y2={tick.y}
                            />
                        ))}
                    </g>

                    {/* valores do eixo vertical */}
                    <g className="flow-chart-axis-label">
                        {chartTicks.map((tick, index) => (
                            <text
                                key={index}
                                x="65"
                                y={tick.y + 4}
                            >
                                R$ {tick.value.toLocaleString("pt-BR")}
                            </text>
                        ))}
                    </g>

                    {/* área preenchida das receitas */}
                    {showRevenueArea && (
                        <path
                            className="flow-chart-revenue-area"
                            d={getArea(revenuePoints)}
                        />
                    )}

                    {/* linhas e pontos das séries financeiras */}
                    {visibleSeries.map((series) => {

                        const points = getPoints(series.key);

                        return (
                            <g key={series.key}>

                                {/* linha da série */}
                                <polyline
                                    className={`flow-chart-line ${series.color} ${
                                        series.dashed ? "forecast" : ""
                                    }`}
                                    points={getLine(points)}
                                />

                                {/* pontos das linhas contínuas (valores) */}
                                {!series.dashed && points.map((point, index) => (
                                    <circle
                                        key={index}
                                        className={`flow-chart-point ${series.color}`}
                                        cx={point.x}
                                        cy={point.y}
                                        r="4.5"
                                    >
                                        <title>
                                            {chartData[index][series.key].toLocaleString("pt-BR", {
                                                style: "currency",
                                                currency: "BRL",
                                            })}
                                        </title>
                                    </circle>
                                ))}

                            </g>
                        );
                    })}

                    {/* meses do eixo horizontal */}
                    <g className="flow-chart-month-label">
                        {chartData.map((item, index) => (
                            <text
                                key={item.month}
                                x={chartPositions[index]}
                                y="222"
                            >
                                {item.month}
                            </text>
                        ))}
                    </g>

                </svg>

                {/* legenda dinâmica */}
                <div className="flow-chart-legend">

                    {visibleSeries.map((series) => (
                        <div
                            className="flow-chart-legend-item"
                            key={series.key}
                        >
                            <span
                                className={`flow-chart-legend-line ${series.color} ${
                                    series.dashed ? "forecast" : ""
                                }`}
                            />

                            <span>{series.label}</span>
                        </div>
                    ))}

                </div>

            </div>

        </section>
    );
}