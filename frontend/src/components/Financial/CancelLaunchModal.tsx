import { useState, useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

import type { FinancialLaunch } from "./NewFinancialLaunchModal";

import "./CancelLaunchModal.css";

interface CancelLaunchModalProps {
    launch: FinancialLaunch;
    error: string;
    saving: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => void;
}

export default function CancelLaunchModal({
    launch,
    error,
    saving,
    onClose,
    onConfirm,
}: CancelLaunchModalProps) {
    const [reason, setReason] = useState("");

    // formata os valores financeiros em reais
    function formatCurrency(value: number) {
        return value.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
        });
    }

    const statusLabels: Record<FinancialLaunch["status"], string> = {
        pending: "Pendente",
        partial: "Parcial",
        paid: "Pago",
        cancelled: "Cancelado",
        overdue: "Atrasado",
    };

    // fecha o modal ao pressionar esc
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("keydown", handleEscape);
        };
    }, [onClose]);

    return (
        <div
            className="financial-cancel-overlay"
            onClick={onClose}
        >
            <section
                className="financial-cancel-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="financial-cancel-title"
                aria-describedby="financial-cancel-description"
                onClick={(event) => event.stopPropagation()}
            >

                {/* cabeçalho do modal */}
                <div className="financial-cancel-header">
                    <span>CANCELAMENTO DE LANÇAMENTO</span>

                    <button
                        type="button"
                        className="financial-cancel-close"
                        onClick={onClose}
                        aria-label="Fechar confirmação de cancelamento"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* ícone e mensagem de confirmação */}
                <div className="financial-cancel-content">

                    <div className="financial-cancel-icon">
                        <AlertTriangle size={27} />
                    </div>

                    <h2 id="financial-cancel-title">
                        Cancelar lançamento?
                    </h2>

                    <p id="financial-cancel-description">
                        Tem certeza de que deseja cancelar este lançamento?
                        Ele não será excluído, apenas marcado como Cancelado
                        no histórico financeiro.
                    </p>

                </div>

                {/* identificação do lançamento */}
                <div className="financial-cancel-launch">

                    <div className="financial-cancel-launch-info">
                        <strong>{launch.description}</strong>
                        <span>{launch.originDestination}</span>
                    </div>

                    <span className={`financial-cancel-status ${launch.status}`}>
                        {statusLabels[launch.status]}
                    </span>

                    <div className="financial-cancel-details">

                        <div>
                            <span>Tipo</span>
                            <strong>
                                {launch.type === "entrada" ? "Entrada" : "Saída"}
                            </strong>
                        </div>

                        <div>
                            <span>Categoria</span>
                            <strong>{launch.category}</strong>
                        </div>

                        <div>
                            <span>Data prevista</span>
                            <strong>{launch.date}</strong>
                        </div>

                        <div>
                            <span>Valor previsto</span>
                            <strong>{formatCurrency(launch.plannedAmount)}</strong>
                        </div>

                    </div>

                </div>

                {/* botões */}
                <div className="financial-cancel-footer">

                    <button
                        type="button"
                        className="financial-cancel-back"
                        onClick={onClose}
                    >
                        Voltar
                    </button>

                    {error && <p role="alert">{error}</p>}
                    <label>
                        Motivo do cancelamento
                        <input value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
                    </label>
                    <button
                        type="button"
                        className="financial-cancel-confirm"
                        onClick={() => onConfirm(reason.trim())}
                        disabled={saving || !reason.trim()}
                    >
                        Cancelar lançamento
                    </button>

                </div>

            </section>
        </div>
    );
}
