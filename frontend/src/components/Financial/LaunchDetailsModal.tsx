import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { listLaunchPayments, type LaunchPayment } from "../../services/financialService";
import type { FinancialLaunch } from "./NewFinancialLaunchModal";

import "./LaunchDetailsModal.css";

interface LaunchDetailsModalProps {
    launch: FinancialLaunch;
    contractLabel?: string;
    onClose: () => void;
}

// opções de situação
const statusLabels: Record<FinancialLaunch["status"], string> = {
    pending: "Pendente",
    partial: "Parcial",
    paid: "Pago",
    cancelled: "Cancelado",
    overdue: "Atrasado",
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
    contractLabel,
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
                    {launch.status === "partial" && <PartialPayment launch={launch} />}
                </div>

                {/* informações do lançamento */}
                <div className="launch-details-grid">

                    <div className="launch-details-field">
                        <span>Data prevista</span>

                        <strong>
                            {launch.date ? displayDate(launch.date) : "Não informada"}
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
                        {contractLabel || launch.relatedContract || "Nenhuma contratação vinculada"}
                    </strong>

                </div>
                {(launch.status === "paid" || launch.status === "partial") && <PaymentCards key={launch.id} launch={launch} />}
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

function PartialPayment({ launch }: { launch: FinancialLaunch }) {
    if (launch.settledAmount == null || launch.remainingAmount == null) return null;
    return (
        <div className="launch-details-grid">
            <div className="launch-details-field">
                <span>{launch.type === "entrada" ? "Valor recebido" : "Valor pago"}</span>
                <strong>{formatCurrency(launch.settledAmount)}</strong>
            </div>
            <div className="launch-details-field">
                <span>Saldo pendente</span>
                <strong>{formatCurrency(launch.remainingAmount)}</strong>
            </div>
        </div>
    );
}

function displayDate(date: string) {
    return date.split("-").reverse().join("/");
}

function PaymentCards({ launch }: { launch: FinancialLaunch }) {
    const [payments, setPayments] = useState<LaunchPayment[]>();
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const received = launch.type === "entrada";

    useEffect(() => {
        const controller = new AbortController();
        listLaunchPayments(launch.id, controller.signal).then(items => {
            if (!controller.signal.aborted) setPayments(items);
        }).catch((cause: Error) => {
            if (!controller.signal.aborted) setError(cause.message);
        });
        return () => controller.abort();
    }, [launch.id, attempt]);

    return <section className="launch-details-contract" aria-label={received ? "Recebimentos" : "Pagamentos"}>
        <strong>{received ? "Recebimentos" : "Pagamentos"}</strong>
        {error ? <div role="alert">{error} <button type="button" onClick={() => {
            setError("");
            setAttempt(value => value + 1);
        }}>Tentar novamente</button></div> : !payments ? <span role="status">Carregando…</span>
            : payments.length === 0 && <span>Nenhum registro encontrado para este lançamento.</span>}
        {payments?.map(payment => <details className="launch-payment-card" key={payment.id}>
            <summary>
                {received ? "Recebido em " : "Pago em "}<time dateTime={payment.dataPagamento}>{displayDate(payment.dataPagamento)}</time>
                {" · "}{formatCurrency(payment.valor)}
                <span>Ver {received ? "recebimento" : "pagamento"}</span>
            </summary>
            <div className="launch-details-grid">
                <div className="launch-details-field"><span>Meio de pagamento</span><strong>{payment.meioPagamento || "Não informado"}</strong></div>
                <div className="launch-details-field"><span>Observações</span><strong>{payment.observacoes || "Nenhuma"}</strong></div>
            </div>
        </details>)}
    </section>;
}
