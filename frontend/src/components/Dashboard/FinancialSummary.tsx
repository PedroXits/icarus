import { useEffect, useRef, useState } from "react";
import { ChartNoAxesColumn, TrendingUp, TrendingDown, Equal, ChevronDown, Check } from "lucide-react";

import { loadFinancialSummary, periodQuery } from "../../services/financialService";
import "./FinancialSummary.css";

// mock valores financeiros para cada período
const financialPeriods = {
    currentMonth: { label: "Este mês", offset: 0 },
    previousMonth: { label: "Mês anterior", offset: -1 },
    lastThreeMonths: { label: "Últimos 3 meses", offset: -2 },
    currentYear: { label: "Este ano", offset: 0 },
};

// opções disponíveis no filtro
type PeriodKey = keyof typeof financialPeriods;

const periodOptions: { value: PeriodKey; label: string }[] = [
    { value: "currentMonth", label: "Este mês" },
    { value: "previousMonth", label: "Mês anterior" },
    { value: "lastThreeMonths", label: "Últimos 3 meses" },
    { value: "currentYear", label: "Este ano" }
];

export default function FinancialSummary({ onMonthlyRevenue }: { onMonthlyRevenue: (value: number) => void }) {
    const [currentMonth, setCurrentMonth] = useState<Awaited<ReturnType<typeof loadFinancialSummary>>>();
    const [result, setResult] = useState<{ period: PeriodKey; data: Awaited<ReturnType<typeof loadFinancialSummary>> }>();
    const [loadError, setLoadError] = useState("");


    const [selectedPeriod, setSelectedPeriod] =
        useState<PeriodKey>("currentMonth");

    const [isPeriodOpen, setIsPeriodOpen] = useState(false);

    const periodWrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                periodWrapperRef.current &&
                !periodWrapperRef.current.contains(event.target as Node)
            ) {
                setIsPeriodOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    useEffect(() => {
        let active = true;
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const query = periodQuery(month);
        void loadFinancialSummary(month + "-01", query.get("fim")!).then((data) => {
            if (active) {
                setCurrentMonth(data);
                onMonthlyRevenue(data.entradas);
            }
        }).catch((error: Error) => { if (active) setLoadError(error.message); });
        return () => { active = false; };
    }, [onMonthlyRevenue]);

    useEffect(() => {
        if (selectedPeriod === "currentMonth") return;
        let active = true;
        const now = new Date();
        const start = selectedPeriod === "currentYear"
            ? new Date(now.getFullYear(), 0, 1)
            : new Date(now.getFullYear(), now.getMonth() + financialPeriods[selectedPeriod].offset, 1);
        const end = selectedPeriod === "previousMonth" ? start : now;
        const key = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const bounds = periodQuery(key(end));
        void loadFinancialSummary(key(start) + "-01", bounds.get("fim")!).then((data) => {
            if (active) {
                setResult({ period: selectedPeriod, data });
                setLoadError("");
            }
        }).catch((error: Error) => { if (active) setLoadError(error.message); });
        return () => { active = false; };
    }, [selectedPeriod]);

    const currentData = financialPeriods[selectedPeriod];
    const totals = selectedPeriod === "currentMonth" ? currentMonth :
        result?.period === selectedPeriod ? result.data : undefined;
    const currency = (value?: number) =>
        value?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) ?? "—";

    const financialItems = [
        {
            title: "Receitas",
            value: currency(totals?.entradas),
            icon: TrendingUp,
            color: "income",
        },
        {
            title: "Despesas",
            value: currency(totals?.saidas),
            icon: TrendingDown,
            color: "expense",
        },
        {
            title: "Saldo",
            value: currency(totals?.resultadoPeriodo),
            icon: Equal,
            color: "balance",
        },
    ];

    return (
        <section className="financial-summary-card">

            {/* cabeçalho do painel */}
            <div className="financial-summary-header">

                <h2>
                    <ChartNoAxesColumn size={25} strokeWidth={1.8} />
                    Resumo financeiro
                </h2>

                {/* filtro de período */}
                <div className="financial-period-wrapper" ref={periodWrapperRef}>

                    <button
                        type="button"
                        className="financial-period"
                        onClick={() => setIsPeriodOpen((previous) => !previous)}
                        aria-expanded={isPeriodOpen}
                    >
                        {currentData.label}

                        <ChevronDown
                            size={17}
                            className={isPeriodOpen ? "period-arrow-open" : ""}
                        />
                    </button>

                    {/* opções do filtro */}
                    {isPeriodOpen && (
                        <div className="financial-period-menu">

                            {periodOptions.map((period) => (
                                <button
                                    type="button"
                                    key={period.value}
                                    className={`financial-period-option ${
                                        selectedPeriod === period.value ? "selected" : ""
                                    }`}
                                    onClick={() => {
                                        setSelectedPeriod(period.value);
                                        setIsPeriodOpen(false);
                                    }}
                                >
                                    <span>{period.label}</span>

                                    {/* marca a opção selecionada */}
                                    {selectedPeriod === period.value && (
                                        <Check size={17} />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                </div>
            </div>

            {/* indicadores financeiros */}
            <div className="financial-summary-content">
                {loadError && <p role="alert">{loadError}</p>}

                {financialItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div className="financial-item" key={item.title}
                        >
                            {/* ícone e nome */}
                            <div className="financial-item-title">
                                <Icon
                                    size={20}
                                    strokeWidth={2.5}
                                    className={item.color}
                                />

                                <span>{item.title}</span>
                            </div>

                            {/* valor financeiro */}
                            <strong className="financial-item-value">
                                {item.value}
                            </strong>

                        </div>
                    );

                })}

            </div>
        </section>
    );
}