import { useEffect, useState } from "react";
import type { Client } from "../../components/Clients/Client";
import { listClients } from "../../services/clientService";
import { listContracts, type Contract } from "../../services/contractService";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import SummaryCards from "../../components/Dashboard/SummaryCards";
import CasesChart from "../../components/Dashboard/CasesChart";
import UpcomingHearings from "../../components/Dashboard/UpcomingHearings";
import RecentActivities from "../../components/Dashboard/RecentActivities";
import FinancialSummary from "../../components/Dashboard/FinancialSummary";

import "./Dashboard.css";

export default function Dashboard() {
    const [clients, setClients] = useState<Client[]>();
    const [contracts, setContracts] = useState<Contract[]>();
    const contractCount = contracts?.filter(({ status }) => status === "em_andamento").length;
    const [revenue, setRevenue] = useState<number>();
    const [dataError, setDataError] = useState(false);

    useEffect(() => {
        let active = true;
        void listClients().then((clients) => {
            if (active) setClients(clients);
        }).catch(() => { if (active) setDataError(true); });
        void listContracts().then((contracts) => {
            if (active) setContracts(contracts);
        }).catch(() => { if (active) setDataError(true); });
        return () => { active = false; };
    }, []);

    return (
        <div className="dashboard-layout">

            {/* menu lateral */}
            <Sidebar />

            {/* área principal */}
            <main className="dashboard-main">

                {/* cabeçalho */}
                <Header
                    title="Dashboard"
                />

                <section className="dashboard-content">

                    {/* cards de resumo */}
                    {dataError && <p role="alert">Falha ao carregar indicadores do dashboard.</p>}
                    <SummaryCards clientCount={clients?.length} contractCount={contractCount} revenue={revenue} />

                    {/* gráfico de casos por status e próximas audiências */}
                    <div className="dashboard-middle-row">
                        <CasesChart contracts={contracts} />
                        <UpcomingHearings />
                    </div>

                    {/* atividades recentes e resumo financeiro */}
                    <div className="dashboard-bottom-row">
                        <RecentActivities clients={clients} contracts={contracts} />
                        <FinancialSummary onMonthlyRevenue={setRevenue} />
                    </div>
                    
                </section>

            </main>
        </div>
    );
}