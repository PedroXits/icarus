import { useEffect, useState } from "react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import SummaryCards from "../../components/Clients/SummaryCards";
import ClientToolbar, { type ClientStatusFilter, } from "../../components/Clients/ClientToolbar";
import ClientTable from "../../components/Clients/ClientTable";
import type { Client } from "../../components/Clients/Client";
import { listClients } from "../../services/clientService";

import "./Clients.css";

export default function Clients() {

    const [clients, setClients] = useState<Client[]>([]);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        let active = true;
        listClients().then((data) => {
            if (active) setClients(data);
        }).catch((error: Error) => {
            if (active) setLoadError(error.message);
        });
        return () => { active = false; };
    }, []);

    const [searchTerm, setSearchTerm] = useState("");

    const [statusFilter, setStatusFilter] =
        useState<ClientStatusFilter>("all");

    const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);

    return (
        <div className="clients-layout">

            <Sidebar />

            {/* área principal */}
            <main className="clients-main">

                <Header
                    title="Clientes"
                    subtitle="Gerencie os clientes do escritório."
                />

                <section className="clients-content">
                    {loadError && <p role="alert">{loadError}</p>}

                    {/* cards de resumo dos clientes */}
                    <SummaryCards clients={clients} />

                    {/* pesquisa, filtro e cadastro de clientes */}
                    <ClientToolbar
                        searchTerm={searchTerm}
                        onSearchChange={setSearchTerm}
                        statusFilter={statusFilter}
                        onStatusFilterChange={setStatusFilter}
                        onNewClientClick={() => setIsNewClientModalOpen(true)}
                    />

                    {/* tabela de clientes */}
                    <ClientTable 
                        clients={clients}
                        setClients={setClients}
                        searchTerm={searchTerm}
                        statusFilter={statusFilter}
                        isNewClientModalOpen={isNewClientModalOpen}
                        onCloseNewClientModal={() => setIsNewClientModalOpen(false)}
                    />
                </section>
            </main>

        </div>
    );
}