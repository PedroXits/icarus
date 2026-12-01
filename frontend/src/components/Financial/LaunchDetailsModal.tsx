import { useEffect } from "react";
import { X } from "lucide-react";

import type { FinancialLaunch } from "./NewFinancialLaunchModal";

import "./LaunchDetailsModal.css";

interface LaunchDetailsModalProps {
    launch: FinancialLaunch;
    onClose: () => void;
}

// opções de situação
const statusLabels: Record<FinancialLaunch["status"], string> = {
    pending: "Pendente",
    partial: "Parcial",
    paid: "Pago",
    cancelled: "Cancelado",
};

// formata os valores financeiros em reais
function formatCurrency(value: number) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}

export default function LaunchDetailsModal({
    launch,
    onClose,
}: LaunchDetailsModalProps) {

    // fecha o modal ao pressionar a tecla esc
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [onClose]);

    return (
        <div
            className="launch-details-overlay"
            onClick={onClose}
        >
            <section
                className="launch-details-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="launch-details-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* cabeçalho */}
                <div className="launch-details-header">

                    <div>
                        <span>FINANCEIRO</span>

                        <h2 id="launch-details-title">
                            Detalhes do lançamento
                        </h2>

                        <p>
                            Confira as informações deste lançamento.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="launch-details-close"
                        onClick={onClose}
                        aria-label="Fechar detalhes"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* identificação do lançamento */}
                <div className="launch-details-summary">

                    <span className="launch-details-label">
                        DESCRIÇÃO
                    </span>

                    <h3>
                        {launch.description || "Lançamento sem descrição"}
                    </h3>

                    <div className="launch-details-badges">

                        <span
                            className={`launch-details-type ${
                                launch.type === "entrada"
                                    ? "entry"
                                    : "expense"
                            }`}
                        >
                            {launch.type === "entrada" ? "Entrada" : "Saída"}
                        </span>

                        <span
                            className={`launch-details-status ${launch.status}`}
                        >
                            {statusLabels[launch.status]}
                        </span>

                    </div>

                </div>

                {/* valor previsto */}
                <div className="launch-details-value">

                    <span>VALOR PREVISTO</span>

                    <strong>
                        {formatCurrency(launch.plannedAmount)}
                    </strong>

                </div>

                {/* informações do lançamento */}
                <div className="launch-details-grid">

                    <div className="launch-details-field">
                        <span>Data prevista</span>

                        <strong>
                            {launch.date || "Não informada"}
                        </strong>
                    </div>

                    <div className="launch-details-field">
                        <span>Categoria</span>

                        <strong>
                            {launch.category || "Não informada"}
                        </strong>
                    </div>

                    <div className="launch-details-field">
                        <span>Origem/Destino</span>

                        <strong>
                            {launch.originDestination || "Não informado"}
                        </strong>
                    </div>

                    <div className="launch-details-field">
                        <span>Nº da parcela</span>

                        <strong>
                            {launch.installmentNumber || "Não informada"}
                        </strong>
                    </div>

                </div>

                {/* contratação relacionada */}
                <div className="launch-details-contract">

                    <span>Contratação relacionada</span>

                    <strong>
                        {launch.relatedContract || "Nenhuma contratação vinculada"}
                    </strong>

                </div>

                {/* botões */}
                <div className="launch-details-footer">

                    <button
                        type="button"
                        className="launch-details-close-button"
                        onClick={onClose}
                    >
                        Fechar
                    </button>

                </div>

            </section>
        </div>
    );
}
