import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, Check } from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import SummaryCards from "../../components/Financial/SummaryCards";
import FlowChart from "../../components/Financial/FlowChart";
import ExpenseCategoriesChart from "../../components/Financial/ExpenseCategoriesChart";
import FinancialTable from "../../components/Financial/FinancialTable";

import { loadFinancialOverview, type FinancialOverview } from "../../services/financialService";

import "./Financial.css";

// opções de mês e ano para consulta financeira
const monthNames = Array.from({ length: 12 }, (_, index) => {
    const month = new Date(2000, index, 1).toLocaleDateString("pt-BR", { month: "long" });
    return month.charAt(0).toUpperCase() + month.slice(1);
});
export default function Financial() {

    const [selectedPeriod, setSelectedPeriod] = useState(() => {
        const saved = sessionStorage.getItem("icarus.financeiro.periodo");
        const now = new Date();
        const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
        return saved && /^\d{4}-(0[1-9]|1[0-2])$/.test(saved) ? saved : `${now.getFullYear()}-${currentMonth}`;
    });
    useEffect(() => {
        sessionStorage.setItem("icarus.financeiro.periodo", selectedPeriod);
    }, [selectedPeriod]);
    const [overview, setOverview] = useState<FinancialOverview | null>(null);
    const [overviewError, setOverviewError] = useState("");
    const [revision, setRevision] = useState(0);
    const [count, setCount] = useState(0);
    const refreshOverview = useCallback(() => setRevision((current) => current + 1), []);

    useEffect(() => {
        let active = true;
        loadFinancialOverview(selectedPeriod).then((data) => {
            if (active) {
                setOverview(data);
                setOverviewError("");
            }
        }).catch((error: Error) => {
            if (active) {
                setOverview(null);
                setOverviewError(error.message);
            }
        });
        return () => { active = false; };
    }, [selectedPeriod, revision]);

    const [isPeriodOpen, setIsPeriodOpen] = useState(false);

    const [menuYear, setMenuYear] = useState(Number(selectedPeriod.slice(0, 4)));
    const monthOptions = monthNames.map((name, index) => ({
        value: `${menuYear}-${String(index + 1).padStart(2, "0")}`,
        label: `${name}/${menuYear}`,
    }));

    const periodRef = useRef<HTMLDivElement>(null);

    // identifica o período selecionado
    const selectedPeriodLabel = monthNames[Number(selectedPeriod.slice(5)) - 1] + "/" + selectedPeriod.slice(0, 4);

     useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                periodRef.current &&
                !periodRef.current.contains(event.target as Node)
            ) {
                setIsPeriodOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsPeriodOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <div className="financial-layout">

            <Sidebar />

            {/* área principal */}
            <main className="financial-main">

                <Header
                    title="Financeiro"
                    subtitle="Controle suas receitas, despesas e saldo do escritório."
                />

                <section className="financial-content">

                    {/* filtro de mês e ano */}
                    <div className="financial-period-bar">

                        <div
                            className="financial-month-filter-wrapper"
                            ref={periodRef}
                        >

                            {/* botão do período selecionado */}
                            <button
                                type="button"
                                className="financial-month-button"
                                onClick={() => {
                                    setMenuYear(Number(selectedPeriod.slice(0, 4)));
                                    setIsPeriodOpen((previous) => !previous);
                                }}
                                aria-haspopup="menu"
                                aria-expanded={isPeriodOpen}
                            >
                                <CalendarDays size={18} />

                                <span>{selectedPeriodLabel}</span>

                                <ChevronDown
                                    size={17}
                                    className={
                                        isPeriodOpen
                                            ? "financial-month-arrow-open"
                                            : ""
                                    }
                                />
                            </button>

                            {/* opções do período */}
                            {isPeriodOpen && (
                                <div
                                    className="financial-month-menu"
                                    role="menu"
                                >

                                    <div className="financial-year-nav">
                                        <button type="button" aria-label="Ano anterior" disabled={menuYear <= 1000}
                                            onClick={() => setMenuYear(menuYear - 1)}>‹</button>
                                        <strong aria-live="polite">{menuYear}</strong>
                                        <button type="button" aria-label="Próximo ano" disabled={menuYear >= 9999}
                                            onClick={() => setMenuYear(menuYear + 1)}>›</button>
                                    </div>
                                    {monthOptions.map((option) => {
                                        const isSelected =
                                            selectedPeriod === option.value;

                                        return (
                                            <button
                                                type="button"
                                                key={option.value}
                                                role="menuitemradio"
                                                aria-checked={isSelected}
                                                className={`financial-month-option ${
                                                    isSelected ? "selected" : ""
                                                }`}
                                                onClick={() => {
                                                    setSelectedPeriod(option.value);
                                                    setIsPeriodOpen(false);
                                                }}
                                            >
                                                <span>{option.label}</span>

                                                {/* marca a opção selecionada */}
                                                {isSelected && (
                                                    <Check size={16} />
                                                )}
                                            </button>
                                        );
                                    })}

                                </div>
                            )}

                        </div>
                    </div>

                    {/* cards de resumo financeiro */}
                    {overviewError && <p role="alert">{overviewError}</p>}
                    <SummaryCards overview={overview} count={count} />

                    {/* gráficos financeiros */}
                    <div className="financial-charts">
                        <FlowChart chartData={overview?.flow ?? []} />
                        <ExpenseCategoriesChart expenses={overview?.expenses ?? []} />
                    </div>

                    {/* tabela de lançamentos financeiros */}
                    <FinancialTable period={selectedPeriod} onPeriodChange={setSelectedPeriod} onChange={refreshOverview} onCount={setCount} />

                </section>
            </main>

        </div>
    );
}