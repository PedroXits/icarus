import { ChartPie } from "lucide-react";
import type { Contract } from "../../services/contractService";

import "./CasesChart.css";

// mock dados dos casos por status
const caseStatuses = [
    {
        title: "Em andamento",
        status: "em_andamento",
        fill: "#5A151B",
        color: "in-progress",
    },
    {
        title: "Cancelados",
        status: "cancelada",
        fill: "#D9A653",
        color: "waiting",
    },
    {
        title: "Concluídos",
        status: "concluida",
        fill: "#F0DEC7",
        color: "completed",
    },
];

export default function CasesChart({ contracts }: { contracts?: Contract[] }) {
    const total = contracts?.length;
    const statuses = caseStatuses.map((item) => {
        const count = contracts?.filter(({ status }) => status === item.status).length ?? 0;
        const percentage = total ? count / total * 100 : 0;
        return { ...item, percentage };
    });
    const segments = statuses.flatMap(({ fill, percentage }, index) => {
        const start = statuses.slice(0, index).reduce((sum, item) => sum + item.percentage, 0);
        return percentage > 0 ? [`${fill} ${start}% ${start + percentage}%`] : [];
    });
    const background = total ? `conic-gradient(${segments.join(", ")})` : "#F0DEC7";
    return (
        <section className="cases-chart-card">

            {/* título do painel */}
            <h2 className="cases-chart-title">
                <ChartPie size={24} strokeWidth={1.8} />
                Casos por status
            </h2>

            <div className="cases-chart-content">

                {/* gráfico circular */}
                <div
                    className="cases-chart-donut"
                    role="img"
                    aria-label={total === undefined ? "Dados de casos indisponíveis" : `${total} casos`}
                    style={{ background }}
                >
                    {/* informações exibidas no centro do gráfico */}
                    <div className="cases-chart-center">
                        <strong>{total ?? "—"}</strong>
                        <span>Casos</span>
                    </div>
                </div>

                {/* legenda do gráfico */}
                <ul className="cases-chart-legend">
                    {statuses.map((status) => (
                        <li key={status.title}>

                            <span
                                className={`cases-chart-dot ${status.color}`}
                            ></span>

                            <span className="cases-chart-label">
                                {status.title} ({total === undefined ? "—" : Math.round(status.percentage) + "%"})
                            </span>

                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}