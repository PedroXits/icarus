import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, ShieldCheck, Trash2, UserCheck, Users, UserX } from "lucide-react";
import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import { sessionUser } from "../../services/api";
import { listUsers, profileLabels, type User } from "../../services/userService";
import UserDialog, { type UserAction } from "./UserDialog";
import "../Clients/Clients.css";
import "../../components/Clients/ClientTable.css";
import "../../components/Clients/ClientToolbar.css";
import "../../components/Clients/SummaryCards.css";
import "../../components/Clients/NewClientModal.css";
import "../../components/Clients/DeleteModal.css";
import "./Users.css";

export default function UsersPage() {
    const account = sessionUser();
    return account?.perfil === "ADMIN" ? <Directory accountId={account.usuarioId} /> : <Navigate to="/dashboard" replace />;
}

function Directory({ accountId }: { accountId: number }) {
    const [users, setUsers] = useState<User[]>([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [action, setAction] = useState<UserAction | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        listUsers(controller.signal).then(data => {
            if (!controller.signal.aborted) setUsers(data);
        }).catch((cause: Error) => {
            if (!controller.signal.aborted) setError(cause.message);
        }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [revision]);

    function reload() {
        setAction(null);
        setError("");
        setLoading(true);
        setRevision(value => value + 1);
    }
    const query = search.trim().toLocaleLowerCase("pt-BR");
    const filtered = users.filter(user => (status === "all" || user.ativo === (status === "active"))
        && [user.nome, user.email].some(value => value.toLocaleLowerCase("pt-BR").includes(query)));
    const pages = Math.max(1, Math.ceil(filtered.length / 10));
    const current = Math.min(page, pages);
    const offset = (current - 1) * 10;
    const active = users.filter(user => user.ativo).length;
    const cards = [
        { label: "Total de usuários", count: users.length, icon: Users },
        { label: "Administradores", count: users.filter(user => user.perfil === "ADMIN").length, icon: ShieldCheck },
        { label: "Usuários ativos", count: active, icon: UserCheck },
        { label: "Usuários inativos", count: users.length - active, icon: UserX },
    ];
    return <div className="clients-layout"><Sidebar /><main className="clients-main">
        <Header key={revision} title="Usuários" subtitle="Gerencie os usuários e seus perfis de acesso." />
        <section className="clients-content">
            <div className="client-summary-cards">{cards.map(({ label, count, icon: Icon }) =>
                <div className="client-summary-card" key={label}>
                    <div className="client-summary-card-header"><Icon className="client-summary-card-icon" size={37} strokeWidth={1.8}/>
                        <span className="client-summary-card-title">{label}</span></div>
                    <strong className="client-summary-card-value">{loading || error ? "—" : count}</strong>
                    <Icon className="client-summary-card-decoration" size={75} aria-hidden="true"/>
                </div>)}</div>
            <div className="client-toolbar">
                <div className="client-search"><Search size={18} className="client-search-icon"/>
                    <input aria-label="Pesquisar usuários" placeholder="Pesquisar usuário por nome ou e-mail..."
                        value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/></div>
                <select aria-label="Filtrar por situação" className="client-status-filter-button" value={status}
                    onChange={e => { setStatus(e.target.value); setPage(1); }}>
                    <option value="all">Todas as situações</option><option value="active">Ativos</option><option value="inactive">Inativos</option>
                </select>
                <button type="button" className="client-new-button" onClick={() => setAction({ mode: "create" })}><Plus size={18}/>Novo usuário</button>
            </div>
            <section className="client-table-card">
                <div className="client-table-header"><h2>Lista de usuários</h2>
                    {!loading && !error && <span>{filtered.length} {filtered.length === 1 ? "registro" : "registros"}</span>}</div>
                {error && <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>}
                <div className="client-table-wrapper"><table className="client-table">
                    <thead><tr>{["Usuário", "E-mail", "Perfil", "Situação", "Cadastro", "Ações"].map(label => <th key={label}>{label}</th>)}</tr></thead>
                    <tbody>{!loading && !error && filtered.slice(offset, offset + 10).map(user => {
                        const access = user.ativo ? "Desativar" : "Reativar";
                        const AccessIcon = user.ativo ? UserX : UserCheck;
                        return <tr key={user.id}>
                            <td><div className="client-name-cell"><span className="client-avatar">{user.nome.split(/\s+/).slice(0,2).map(n => n[0]).join("").toUpperCase()}</span>
                                <strong>{user.nome}</strong></div></td>
                            <td>{user.email}</td><td>{profileLabels[user.perfil]}</td>
                            <td><span className={"client-status-badge " + (user.ativo ? "active" : "inactive")}><span className="client-status-dot"/>
                                {user.ativo ? "Ativo" : "Inativo"}</span></td>
                            <td>{new Date(user.criadoEm).toLocaleDateString("pt-BR")}</td>
                            <td><div className="client-actions">
                                <button aria-label={"Visualizar " + user.nome} onClick={() => setAction({ mode: "view", user })}><Eye size={17}/></button>
                                <button aria-label={"Editar " + user.nome} onClick={() => setAction({ mode: "edit", user })}><Pencil size={17}/></button>
                                <button disabled={user.id === accountId} aria-label={access + " " + user.nome} title={access}
                                    onClick={() => setAction({ mode: "access", user })}><AccessIcon size={17}/></button>
                                <button disabled={user.id === accountId} aria-label={"Excluir " + user.nome} onClick={() => setAction({ mode: "delete", user })}><Trash2 size={17}/></button>
                            </div></td>
                        </tr>;
                    })}</tbody></table>
                    {loading && <p className="client-empty-state" role="status">Carregando usuários…</p>}
                    {!loading && !error && !filtered.length && <p className="client-empty-state">Nenhum usuário encontrado.</p>}
                </div>
                <div className="client-table-footer"><span className="client-table-showing">Página {current} de {pages}</span>
                    <div className="client-pagination"><button className="client-page-arrow" aria-label="Página anterior" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={16}/></button>
                        <span className="client-page-number active">{current}</span>
                        <button className="client-page-arrow" aria-label="Próxima página" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={16}/></button></div></div>
            </section>
        </section></main>
        {action && <UserDialog action={action} close={() => setAction(null)} saved={reload}/>}
    </div>;
}
