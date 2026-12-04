import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Clock3, FileText, Scale, ArrowRight, X } from "lucide-react";

import type { Client } from "../Clients/Client";
import type { Contract } from "../../services/contractService";
import "./RecentActivities.css";

// mock atividades do sistema
const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default function RecentActivities({ clients, contracts }: { clients?: Client[]; contracts?: Contract[] }) {
    const [showAll, setShowAll] = useState(false);
    const activities = [
        ...(clients ?? []).flatMap((client) => events(
            "client-" + client.id,
            client.registeredTimestamp,
            client.updatedTimestamp,
            "Novo cliente cadastrado: " + client.name,
            "Cliente atualizado: " + client.name,
            FileText,
        )),

        ...(contracts ?? []).flatMap((contract) => events(
            "contract-" + contract.id,
            contract.criadoEm,
            contract.atualizadoEm,
            "Novo caso: " + contract.tipoAcao,
            "Caso atualizado: " + contract.tipoAcao,
            Scale,
        )),
    ].filter(({ date }) => Number.isFinite(date)).sort((a, b) => b.date - a.date);
    const visibleActivities = showAll ? activities : activities.slice(0, 2);
    const [showActivitiesToast, setShowActivitiesToast] = useState(false);

    // faz a notificação desaparecer após 4 segundos
    useEffect(() => {
        if (!showActivitiesToast) return;

        const timeoutId = window.setTimeout(() => {
            setShowActivitiesToast(false);
        }, 4000);

        return () => window.clearTimeout(timeoutId);
    }, [showActivitiesToast]);

    return (
        <section className="recent-activities-card">

            {/* cabeçalho do painel */}
            <div className="recent-activities-header">

                <h2>
                    <Clock3 size={25} strokeWidth={1.8} />
                    Atividades recentes
                </h2>

                {/* botão para consultar todas as atividades */}
                <button
                    type="button"
                    className="view-activities"
                    aria-expanded={showAll}
                    aria-haspopup="dialog"
                    onClick={() => {
                        setShowAll(true);
                        setShowActivitiesToast(true);
                    }}
                >
                    Ver todas
                    <ArrowRight size={17} />
                </button>

            </div>

            {/* lista de atividades */}
            <ActivityList open={showAll} onClose={() => setShowAll(false)}>

                {!activities.length && <p>{clients && contracts ? "Nenhuma atividade registrada." : "Sem atividades disponíveis."}</p>}
                {visibleActivities.map((activity) => {
                    const Icon = activity.icon;

                    return(
                        <article
                            className="activity-item"
                            key={activity.id}
                        >
                            {/* ícone da atividade */}
                            <div className="activity-icon">
                                <Icon size={25} strokeWidth={1.8} />
                            </div>

                            {/* descrição e horário */}
                            <div className="activity-details">
                                <p>{activity.title}</p>
                            </div>

                            <span className="activity-date">
                                {dateFormat.format(activity.date)}
                            </span>

                        </article>

                    );
                })}
            </ActivityList>

            {/* notificação temporária */}
            {showActivitiesToast && (
                <div className="activities-toast" role="status" aria-live="polite">
                    <Clock3
                        size={25}
                        className="activities-toast-icon"
                    />

                    <div>
                        <strong>Atividades recentes</strong>

                        <p>
                            Exibindo {activities.length} atividades disponíveis.
                        </p>
                    </div>
                </div>
            )}

        </section>
    );
}
function events(id: string, createdAt: string | null | undefined, updatedAt: string | null | undefined,
    createdTitle: string, updatedTitle: string, icon: typeof FileText) {
    const created = Date.parse(createdAt ?? "");
    const updated = Date.parse(updatedAt ?? "");
    const result = [{ id, title: createdTitle, date: created, icon }];
    if (updated > created) result.push({ id: id + "-update", title: updatedTitle, date: updated, icon });
    return result;
}

function ActivityList({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        if (open) dialog.current?.showModal();
        else dialog.current?.close();
    }, [open]);

    return (
        <>
            <div className="activities-list">{Children.toArray(children).slice(0, 2)}</div>
            <dialog ref={dialog} className="activities-dialog" aria-labelledby="activities-dialog-title"
                onClose={onClose} onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
                <div className="activities-dialog-content">
                    <div className="recent-activities-header">
                        <h2 id="activities-dialog-title"><Clock3 size={25} />Todas as atividades</h2>
                        <button type="button" aria-label="Fechar" onClick={() => dialog.current?.close()}>
                            <X size={20} />
                        </button>
                    </div>
                    <div className="activities-list">{open && children}</div>
                </div>
            </dialog>
        </>
    );
}
