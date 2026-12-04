import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { X, ChevronDown, Check, TriangleAlert } from "lucide-react";

import type { FinancialLaunch } from "./NewFinancialLaunchModal";

import { maskAmount, amountForApi, maskDate, dateForApi, invalidDate } from "./launchFields";
import "./RegisterPaymentModal.css";
import "../Clients/DeleteModal.css";
export type RegisterPaymentData = {
    value: number;
    date: string;
    paymentMethod: string;
    observations: string;
};

interface RegisterPaymentModalProps {
    onReview: () => void;
    launch: FinancialLaunch;
    error: string;
    saving: boolean;
    onClose: () => void;
    onSave: (payment: RegisterPaymentData) => void;
}
const PAYMENT_METHODS = [
    "PIX",
    "Boleto",
    "Cartão",
];

export default function RegisterPaymentModal({
    launch,
    error,
    saving,
    onClose,
    onSave, onReview,
}: RegisterPaymentModalProps) {

    const [formData, setFormData] = useState({
        value: "",
        date: "",
        paymentMethod: "",
        observations: "",
    });

    const [isPaymentMethodOpen, setIsPaymentMethodOpen] = useState(false);

    const valueInput = useRef<HTMLInputElement>(null);
    const paymentMethodDropdownRef = useRef<HTMLDivElement>(null);
    // define o título conforme o tipo de movimentação
    const isEntry = launch.type === "entrada";

    const paymentTitle = isEntry
        ? "Registrar recebimento"
        : "Registrar pagamento";

    const paymentAction = isEntry
        ? "recebimento"
        : "pagamento";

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

    // fecha o modal e o menu de meios de pagamento
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                if (isPaymentMethodOpen) {
                    setIsPaymentMethodOpen(false);
                    return;
                }

                onClose();
            }
        }

        function handleClickOutside(event: MouseEvent) {
            if (
                paymentMethodDropdownRef.current &&
                !paymentMethodDropdownRef.current.contains(event.target as Node)
            ) {
                setIsPaymentMethodOpen(false);
            }
        }

        window.addEventListener("keydown", handleEscape);
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [onClose, isPaymentMethodOpen]);

    // atualiza os campos do formulário
    function handleChange(
        field: keyof typeof formData,
        value: string
    ) {
        setFormData((current) => ({
            ...current,
            [field]: value,
        }));
    }

    // registra o pagamento ou recebimento
    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const paymentValue = amountForApi(formData.value);

        if (!paymentValue || paymentValue <= 0) {
            return;
        }

        onSave({
            value: paymentValue,
            date: dateForApi(formData.date),
            paymentMethod: formData.paymentMethod,
            observations: formData.observations.trim(),
        });
    }

    return (
        <div
            className="financial-payment-overlay"
            onClick={onClose}
        >
            <section
                className="financial-payment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="financial-payment-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* cabeçalho */}
                <div className="financial-payment-header">

                    <div>
                        <span>FINANCEIRO</span>

                        <h2 id="financial-payment-title">
                            {paymentTitle}
                        </h2>

                        <p>
                            Informe os dados do {paymentAction} realizado.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="financial-payment-close"
                        onClick={onClose}
                        aria-label="Fechar registro de pagamento"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* lançamento relacionado */}
                <div className="financial-payment-section">

                    <h3>Lançamento relacionado</h3>

                    <div className="financial-payment-launch">

                        <div className="financial-payment-launch-header">

                            <strong className="financial-payment-description">
                                {launch.description}
                            </strong>

                            <span className={`financial-payment-status ${launch.status}`}>
                                {statusLabels[launch.status]}
                            </span>

                        </div>

                        <span className="financial-payment-origin">
                            {launch.originDestination || "Origem/Destino não informado"}
                            {" · "}
                            {launch.category}
                        </span>

                        <div className="financial-payment-launch-value">
                            <span>Valor previsto</span>

                            <strong>
                                {formatCurrency(launch.plannedAmount)}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* formulário de pagamento */}
                <form onSubmit={handleSubmit}>

                    {/* dados do pagamento */}
                    <div className="financial-payment-section">

                        <h3>Dados do {paymentAction}</h3>

                        <div className="financial-payment-grid">

                            {/* valor pago ou recebido */}
                            <div className="financial-payment-field">
                                <label htmlFor="financial-payment-value">
                                    Valor {isEntry ? "recebido" : "pago"}
                                </label>

                                <div className="financial-payment-currency">
                                    <span>R$</span>

                                    <input
                                        id="financial-payment-value" ref={valueInput}
                                        type="text"
                                        inputMode="numeric"
                                        value={formData.value}
                                        onChange={(event) =>
                                            handleChange(
                                                "value",
                                                maskAmount(event.target.value, formData.value)
                                            )
                                        }
                                        placeholder="0,00"
                                        required
                                    />
                                </div>
                            </div>

                            {/* data do pagamento */}
                            <div className="financial-payment-field">
                                <label htmlFor="financial-payment-date">
                                    Data do {paymentAction}
                                </label>

                                <input
                                    id="financial-payment-date"
                                    type="text"
                                    inputMode="numeric"
                                    value={formData.date}
                                    onChange={(event) => {
                                        const date = maskDate(event.target.value);
                                        event.currentTarget.setCustomValidity(invalidDate(date) ? "Informe uma data válida." : "");
                                        handleChange("date", date);
                                    }}
                                    placeholder="dd/mm/aaaa"
                                    pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
                                    maxLength={10}
                                    title="Informe a data no formato dd/mm/aaaa"
                                    required
                                />
                            </div>

                            {/* meio de pagamento */}
                            <div className="financial-payment-field full-width">
                                <label>Meio de pagamento (opcional)</label>

                                <div
                                    className="financial-payment-method-wrapper"
                                    ref={paymentMethodDropdownRef}
                                >
                                    <button
                                        type="button"
                                        className="financial-payment-select"
                                        aria-label="Selecionar meio de pagamento"
                                        aria-haspopup="menu"
                                        aria-expanded={isPaymentMethodOpen}
                                        onClick={() =>
                                            setIsPaymentMethodOpen((current) => !current)
                                        }
                                    >
                                        <span
                                            className={
                                                formData.paymentMethod
                                                    ? "value"
                                                    : "placeholder"
                                            }
                                        >
                                            {formData.paymentMethod ||
                                                "Selecione um meio de pagamento"}
                                        </span>

                                        <ChevronDown
                                            size={18}
                                            className={
                                                isPaymentMethodOpen ? "rotated" : ""
                                            }
                                        />
                                    </button>

                                    {isPaymentMethodOpen && (
                                        <div
                                            className="financial-payment-method-menu"
                                            role="menu"
                                            aria-label="Meios de pagamento disponíveis"
                                        >
                                            {PAYMENT_METHODS.map((method) => {
                                                const isSelected =
                                                    formData.paymentMethod === method;

                                                return (
                                                    <button
                                                        key={method}
                                                        type="button"
                                                        role="menuitemradio"
                                                        aria-checked={isSelected}
                                                        className={`financial-payment-method-option ${
                                                            isSelected ? "selected" : ""
                                                        }`}
                                                        onClick={() => {
                                                            handleChange(
                                                                "paymentMethod",
                                                                method
                                                            );
                                                            setIsPaymentMethodOpen(false);
                                                        }}
                                                    >
                                                        <span>{method}</span>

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

                        </div>
                    </div>

                    {/* observações do pagamento */}
                    <div className="financial-payment-section">
                        <div className="financial-payment-field">

                            <label htmlFor="financial-payment-observations">
                                Observações (opcional)
                            </label>

                            <textarea
                                id="financial-payment-observations"
                                value={formData.observations}
                                onChange={(event) =>
                                    handleChange(
                                        "observations",
                                        event.target.value
                                    )
                                }
                                placeholder={`Adicione informações sobre o ${paymentAction}...`}
                                rows={3}
                            />

                        </div>
                    </div>

                    {/* botões */}
                    <div className="financial-payment-footer">

                        <button
                            type="button"
                            className="financial-payment-cancel"
                            onClick={onClose}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit" disabled={saving}
                            className="financial-payment-save"
                        >
                            Registrar {paymentAction}
                        </button>

                    </div>

                    {error === "O valor informado ultrapassa o saldo pendente" ? (
                        <BalanceAlert message={error} onReview={() => {
                            onReview();
                            valueInput.current?.focus();
                            valueInput.current?.select();
                        }} />
                    ) : error && <p role="alert">{error}</p>}
                </form>

            </section>
        </div>
    );
}

function BalanceAlert({ message, onReview }: { message: string; onReview: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    function review() {
        dialog.current?.close();
        onReview();
    }

    return (
        <dialog ref={dialog} className="client-delete-modal payment-balance-alert" role="alertdialog"
            aria-labelledby="payment-balance-title" aria-describedby="payment-balance-message"
            onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
            onCancel={(event) => { event.preventDefault(); review(); }}>
            <div className="client-delete-content">
                <span className="client-delete-icon"><TriangleAlert size={26} aria-hidden="true" /></span>
                <h2 id="payment-balance-title">Revise o valor</h2>
                <p id="payment-balance-message">{message}</p>
            </div>
            <div className="client-delete-footer">
                <button type="button" className="client-delete-confirm" onClick={review}>Revisar</button>
            </div>
        </dialog>
    );
}
