import { useState, type Dispatch, type SetStateAction } from "react";
import { Eye, Pencil, Trash2, ChevronLeft, ChevronRight, Phone, Mail } from "lucide-react";

import { deleteClient, saveClient } from "../../services/clientService";
import type { Client } from "./Client";
import type { ClientStatusFilter } from "./ClientToolbar";
import ClientDetailsModal from "./ClientDetailsModal";
import EditModal from "./EditModal";
import DeleteModal from "./DeleteModal";
import NewClientModal from "./NewClientModal";

import "./ClientTable.css";

// propriedades recebidas da página de clientes
interface ClientTableProps {
    clients: Client[];
    setClients: Dispatch<SetStateAction<Client[]>>;
    searchTerm: string;
    statusFilter: ClientStatusFilter;
    isNewClientModalOpen: boolean;
    onCloseNewClientModal: () => void;
}

// quantidade de clientes exibidos por página
const ITEMS_PER_PAGE = 5;

// gera iniciais do cliente
function getInitials(name: string) {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
}

export default function ClientTable({
    clients,
    setClients,
    searchTerm,
    statusFilter,
    isNewClientModalOpen,
    onCloseNewClientModal,
}: ClientTableProps) {

    const [saveError, setSaveError] = useState("");
    const [saving, setSaving] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    // guarda o cliente selecionado para visualizar seus detalhes
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);

    // guarda o cliente selecionado para edição
    const [editingClient, setEditingClient] = useState<Client | null>(null);

    // guarda o cliente selecionado para exclusão
    const [deletingClient, setDeletingClient] = useState<Client | null>(null);

    // padroniza a pesquisa, removendo espaços extras, maiúsculas e acentos.
    const normalizedSearch = searchTerm
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    // pesquisar CPF e telefone mesmo sem pontuação.
    const searchNumbers = searchTerm.replace(/\D/g, "");

    // filtra os clientes pela pesquisa e pela situação.
    const filteredClients = clients.filter((client) => {

        const normalizedName = client.name
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

        const matchesNameOrEmail =
            normalizedName.includes(normalizedSearch) ||
            client.email.toLowerCase().includes(normalizedSearch);

        const matchesCpfOrPhone =
            searchNumbers.length > 0 &&
            (
                client.cpf.replace(/\D/g, "").includes(searchNumbers) ||
                client.phone.replace(/\D/g, "").includes(searchNumbers)
            );

        // verifica se o cliente corresponde ao texto pesquisado.
        const matchesSearch =
            normalizedSearch.length === 0 ||
            matchesNameOrEmail ||
            matchesCpfOrPhone;

        // verifica se o cliente corresponde ao filtro de situação selecionado.
        const matchesStatus =
            statusFilter === "all" ||
            client.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // volta para a primeira página quando a pesquisa ou o filtro mudam.
    const filterKey = JSON.stringify([searchTerm, statusFilter]);
    const [previousFilter, setPreviousFilter] = useState(filterKey);
    if (previousFilter !== filterKey) {
        setPreviousFilter(filterKey);
        setCurrentPage(1);
    }

    const totalPages = Math.max(
        1,
        Math.ceil(filteredClients.length / ITEMS_PER_PAGE)
    );

    const firstIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const currentClients = filteredClients.slice(
        firstIndex,
        firstIndex + ITEMS_PER_PAGE
    );

    const firstItem = filteredClients.length === 0 ? 0 : firstIndex + 1;

    const lastItem = Math.min(
        currentPage * ITEMS_PER_PAGE,
        filteredClients.length
    );

    // cadastra um novo cliente na lista
    async function handleCreateClient(newClient: Omit<Client, "id">) {

        // gera um ID para o novo cliente
        if (saving) return;
        setSaving(true);
        setSaveError("");
        try {
            const saved = await saveClient(newClient);
            setClients((current) => [saved, ...current]);
        } catch (error) {
            setSaveError((error as Error).message);
            return;
        } finally {
            setSaving(false);
        }

        onCloseNewClientModal();
        setCurrentPage(1);
    }

    // salva as alterações realizadas no cadastro do cliente
    async function handleSaveClient(updatedClient: Client) {

        if (saving) return;
        setSaving(true);
        setSaveError("");
        try {
        // atualiza a data da última alteração
            const clientUpdated = await saveClient(updatedClient, updatedClient.id);

        // atualiza os dados do cliente na lista
            setClients((current) => current.map((client) =>
                client.id === clientUpdated.id ? clientUpdated : client
            ));
        } catch (error) {
            setSaveError((error as Error).message);
            return;
        } finally {
            setSaving(false);
        }

        setEditingClient(null);
        setCurrentPage(1);
    }

    // exclui o cliente selecionado da lista
    async function handleDeleteClient() {
        if (!deletingClient || saving) return;
        setSaving(true);
        setSaveError("");
        try {
            await deleteClient(deletingClient.id);
            setClients((current) => current.filter((client) => client.id !== deletingClient.id));
            setDeletingClient(null);
            setCurrentPage(1);
        } catch (error) {
            setSaveError(error instanceof Error ? error.message : "Falha ao excluir cliente.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
            <section className="client-table-card">
                {saveError && <p role="alert">{saveError}</p>}

                {/* título e quantidade de registros */}
                <div className="client-table-header">
                    <h2>Lista de clientes</h2>

                    <span>
                        {filteredClients.length}{" "}
                        {filteredClients.length === 1 ? "registro" : "registros"}
                    </span>
                </div>

                {/* tabela de clientes */}
                <div className="client-table-wrapper">
                    <table className="client-table">

                        <thead>
                            <tr>
                                <th>Cliente</th>
                                <th>Contato</th>
                                <th>Processos</th>
                                <th>Situação</th>
                                <th>Cadastro</th>
                                <th>Ações</th>
                            </tr>
                        </thead>

                        <tbody>
                            {currentClients.length > 0 ? (
                                currentClients.map((client) => (
                                    <tr key={client.id}>

                                        {/* iniciais, nome e CPF */}
                                        <td>
                                            <div className="client-name-cell">
                                                <div className="client-avatar">
                                                    {getInitials(client.name)}
                                                </div>

                                                <div className="client-name-info">
                                                    <strong>{client.name}</strong>
                                                    <span>{client.cpf}</span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* telefone e e-mail */}
                                        <td>
                                            <div className="client-contact-cell">
                                                <div>
                                                    <Phone size={15} />
                                                    <span>{client.phone}</span>
                                                </div>

                                                <div>
                                                    <Mail size={15} />
                                                    <span>{client.email}</span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* quantidade de processos */}
                                        <td>
                                            <span className="client-process-count">
                                                {client.processCount === null ? "—" :
                                                    client.processCount + (client.processCount === 1 ? " processo" : " processos")}
                                            </span>
                                        </td>

                                        {/* situação do cliente */}
                                        <td>
                                            <span
                                                className={`client-status-badge ${client.status}`}
                                            >
                                                <span className="client-status-dot" />

                                                {client.status === "active"
                                                    ? "Ativo"
                                                    : client.status === "inactive" ? "Inativo" : "Não informado"}
                                            </span>
                                        </td>

                                        {/* data de cadastro */}
                                        <td>
                                            <span className="client-register-date">
                                                {client.registeredAt}
                                            </span>
                                        </td>

                                        {/* ações */}
                                        <td>
                                            <div className="client-actions">
                                                <button
                                                    type="button"
                                                    title="Visualizar cliente"
                                                    aria-label={`Visualizar ${client.name}`}
                                                    onClick={() => setSelectedClient(client)}
                                                >
                                                    <Eye size={19} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Editar cliente"
                                                    aria-label={`Editar ${client.name}`}
                                                    onClick={() => setEditingClient(client)}
                                                >
                                                    <Pencil size={19} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Excluir cliente"
                                                    aria-label={`Excluir ${client.name}`}
                                                    onClick={() => { setSaveError(""); setDeletingClient(client); }}
                                                >
                                                    <Trash2 size={19} />
                                                </button>
                                            </div>
                                        </td>

                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="client-empty-state">
                                        Nenhum cliente encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                    </table>
                </div>

                {/* rodapé e paginação */}
                <div className="client-table-footer">

                    <span className="client-table-showing">
                        Mostrando {firstItem}–{lastItem} de{" "}
                        {filteredClients.length} clientes
                    </span>

                    {filteredClients.length > 0 && (
                        <div className="client-pagination">

                            <button
                                type="button"
                                className="client-page-arrow"
                                onClick={() =>
                                    setCurrentPage((page) => Math.max(1, page - 1))
                                }
                                disabled={currentPage === 1}
                                aria-label="Página anterior"
                            >
                                <ChevronLeft size={17} />
                            </button>

                            {/* números das páginas */}
                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((page) => (
                                <button
                                    key={page}
                                    type="button"
                                    className={`client-page-number ${
                                        currentPage === page ? "active" : ""
                                    }`}
                                    onClick={() => setCurrentPage(page)}
                                    aria-current={
                                        currentPage === page ? "page" : undefined
                                    }
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                className="client-page-arrow"
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.min(totalPages, page + 1)
                                    )
                                }
                                disabled={currentPage === totalPages}
                                aria-label="Próxima página"
                            >
                                <ChevronRight size={17} />
                            </button>

                        </div>
                    )}
                </div>

            </section>

            {/* modal para cadastrar um novo cliente */}
            {isNewClientModalOpen && (
                <NewClientModal
                    onClose={onCloseNewClientModal}
                    onSave={handleCreateClient}
                    serverError={saveError}
                    saving={saving}
                />
            )}

            {/* modal com os detalhes do cliente */}
            {selectedClient && (
                <ClientDetailsModal
                    client={selectedClient}
                    onClose={() => setSelectedClient(null)}
                />
            )}

            {/* modal para editar os dados do cliente */}
            {editingClient && (
                <EditModal
                    key={editingClient.id}
                    client={editingClient}
                    onClose={() => setEditingClient(null)}
                    onSave={handleSaveClient}
                    serverError={saveError}
                    saving={saving}
                />
            )}

            {/* modal para confirmar a exclusão do cliente */}
            {deletingClient && (
                <DeleteModal
                    client={deletingClient}
                    onClose={() => { if (!saving) { setSaveError(""); setDeletingClient(null); } }}
                    saving={saving}
                    error={saveError}
                    onConfirm={handleDeleteClient}
                />
            )}
            
        </>
    );
}