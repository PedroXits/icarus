import { maskAmount, amountForApi, maskDate, dateForApi, invalidDate } from "./launchFields";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { X, ChevronDown, Check } from "lucide-react";

import { categoriesFor, type FinancialLookups } from "../../services/financialService";

import "./NewFinancialLaunchModal.css";

// tipos de movimentação e situação
export type MovementType = "entrada" | "saida";

export type LaunchStatus = "pending" | "partial" | "paid" | "cancelled" | "overdue";

export type FinancialLaunch = Partial<LaunchSettlement> & {
    id: number;
    date: string;
    description: string;
    category: string;
    originDestination: string;
    type: MovementType;
    plannedAmount: number;
    status: LaunchStatus;
    relatedContract?: string;
    installmentNumber?: string;
};

type NewFinancialLaunchData = {
    type: MovementType;
    category: string;
    relatedContract: string;
    plannedAmount: string;
    date: string;
    originDestination: string;
    installmentCount: string;
    description: string;
};

interface NewFinancialLaunchModalProps {
    lookups: FinancialLookups;
    error: string;
    saving: boolean;
    onClose: () => void;
    onSave: (newLaunch: Omit<FinancialLaunch, "id">, installmentCount: number) => void;
}

// mock categorias

// mock contratações relacionadas


export default function NewFinancialLaunchModal({
    onClose,
    onSave,
    lookups,
    error,
    saving,
}: NewFinancialLaunchModalProps) {

    const [formData, setFormData] = useState<NewFinancialLaunchData>({
        type: "entrada",
        category: "",
        relatedContract: "",
        plannedAmount: "",
        date: "",
        originDestination: "",
        installmentCount: "",
        description: "",
    });

    const [categoryError, setCategoryError] = useState(false);
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [isContractOpen, setIsContractOpen] = useState(false);

    const categoryDropdownRef = useRef<HTMLDivElement>(null);
    const contractDropdownRef = useRef<HTMLDivElement>(null);

    // categorias tipo de movimentação
    const availableCategories = categoriesFor(lookups, formData.type);

    // fecha o modal e os menus
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                if (isCategoryOpen || isContractOpen) {
                    setIsCategoryOpen(false);
                    setIsContractOpen(false);
                    return;
                }

                onClose();
            }
        }

        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (
                categoryDropdownRef.current &&
                !categoryDropdownRef.current.contains(target)
            ) {
                setIsCategoryOpen(false);
            }

            if (
                contractDropdownRef.current &&
                !contractDropdownRef.current.contains(target)
            ) {
                setIsContractOpen(false);
            }
        }

        window.addEventListener("keydown", handleEscape);
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [onClose, isCategoryOpen, isContractOpen]);

    // atualiza os campos do form
    function handleChange(
        field: keyof NewFinancialLaunchData,
        value: string
    ) {
        if (field === "type") {
            setFormData((current) => ({
                ...current,
                type: value as MovementType,
                category: "",
            }));

            setIsCategoryOpen(false);
            setCategoryError(false);
            return;
        }

        setFormData((current) => ({
            ...current,
            [field]: value,
        }));

        if (field === "category") {
            setCategoryError(false);
        }
    }

    // cadastra o novo lançamento
    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        // verifica se uma categoria foi selecionada
        if (!formData.category) {
            setCategoryError(true);
            return;
        }

        onSave({
            type: formData.type,
            category: formData.category,
            relatedContract: formData.relatedContract,
            plannedAmount: amountForApi(formData.plannedAmount),
            date: dateForApi(formData.date),
            originDestination: formData.originDestination.trim(),
            description: formData.description.trim(),
            status: "pending",
        }, Number(formData.installmentCount || 1));
    }

    return (
        <div
            className="financial-create-overlay"
            onClick={onClose}
        >
            <section
                className="financial-create-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="financial-create-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* cabeçalho */}
                <div className="financial-create-header">

                    <div>
                        <span>FINANCEIRO</span>

                        <h2 id="financial-create-title">
                            Novo lançamento
                        </h2>

                        <p>
                            Cadastre uma entrada ou saída prevista para manter
                            o controle financeiro do escritório.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="financial-create-close"
                        onClick={onClose}
                        aria-label="Fechar cadastro"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* formulário de cadastro */}
                <form onSubmit={handleSubmit}>

                    {/* tipo de movimentação */}
                    <div className="financial-create-section">

                        <h3>Tipo de movimentação</h3>

                        <div className="financial-create-type-options">

                            <label
                                className={
                                    formData.type === "entrada"
                                        ? "selected"
                                        : ""
                                }
                            >
                                <input
                                    type="radio"
                                    name="financial-launch-type"
                                    value="entrada"
                                    checked={formData.type === "entrada"}
                                    onChange={() =>
                                        handleChange("type", "entrada")
                                    }
                                />

                                Entrada
                            </label>

                            <label
                                className={
                                    formData.type === "saida"
                                        ? "selected"
                                        : ""
                                }
                            >
                                <input
                                    type="radio"
                                    name="financial-launch-type"
                                    value="saida"
                                    checked={formData.type === "saida"}
                                    onChange={() =>
                                        handleChange("type", "saida")
                                    }
                                />

                                Saída
                            </label>

                        </div>
                    </div>

                    {/* categoria e contratação relacionada */}
                    <div className="financial-create-grid">

                        <div className="financial-create-field">
                            <label>Categoria</label>

                            <div
                                className="financial-create-category-wrapper"
                                ref={categoryDropdownRef}
                            >
                                <button
                                    type="button"
                                    className={`financial-create-select ${
                                        categoryError ? "invalid" : ""
                                    }`}
                                    aria-label="Selecionar categoria"
                                    aria-haspopup="listbox"
                                    aria-expanded={isCategoryOpen}
                                    onClick={() => {
                                        setIsCategoryOpen((current) => !current);
                                        setIsContractOpen(false);
                                    }}
                                >
                                    <span
                                        className={
                                            formData.category
                                                ? "value"
                                                : "placeholder"
                                        }
                                    >
                                        {formData.category ||
                                            "Selecione uma categoria"}
                                    </span>

                                    <ChevronDown
                                        size={18}
                                        className={
                                            isCategoryOpen ? "rotated" : ""
                                        }
                                    />
                                </button>

                                {isCategoryOpen && (
                                    <div
                                        className="financial-create-category-menu"
                                        role="listbox"
                                        aria-label="Categorias disponíveis"
                                    >
                                        {availableCategories.map((category) => (
                                            <button
                                                key={category}
                                                type="button"
                                                role="option"
                                                aria-selected={
                                                    formData.category === category
                                                }
                                                className={`financial-create-category-option ${
                                                    formData.category === category
                                                        ? "selected"
                                                        : ""
                                                }`}
                                                onClick={() => {
                                                    handleChange(
                                                        "category",
                                                        category
                                                    );
                                                    setIsCategoryOpen(false);
                                                }}
                                            >
                                                <span>{category}</span>

                                                {formData.category === category && (
                                                    <Check size={16} />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {categoryError && (
                                <span className="financial-create-error">
                                    Selecione uma categoria.
                                </span>
                            )}
                        </div>

                        <div className="financial-create-field">
                            <label>Contratação relacionada (opcional)</label>

                            <div
                                className="financial-create-contract-wrapper"
                                ref={contractDropdownRef}
                            >
                                <button
                                    type="button"
                                    className="financial-create-select"
                                    aria-label="Selecionar contratação relacionada"
                                    aria-haspopup="menu"
                                    aria-expanded={isContractOpen}
                                    onClick={() => {
                                        setIsContractOpen((current) => !current);
                                        setIsCategoryOpen(false);
                                    }}
                                >
                                    <span
                                        className={
                                            formData.relatedContract
                                                ? "value"
                                                : "placeholder"
                                        }
                                    >
                                        {formData.relatedContract ||
                                            "Selecione uma contratação"}
                                    </span>

                                    <ChevronDown
                                        size={18}
                                        className={
                                            isContractOpen ? "rotated" : ""
                                        }
                                    />
                                </button>

                                {isContractOpen && (
                                    <div
                                        className="financial-create-contract-menu"
                                        role="menu"
                                        aria-label="Contratações disponíveis"
                                    >
                                        {lookups.contracts.map((contract) => {
                                            const isSelected =
                                                formData.relatedContract === contract.value;

                                            return (
                                                <button
                                                    key={contract.value}
                                                    type="button"
                                                    role="menuitemradio"
                                                    aria-checked={isSelected}
                                                    className={`financial-create-contract-option ${
                                                        isSelected ? "selected" : ""
                                                    }`}
                                                    onClick={() => {
                                                        handleChange(
                                                            "relatedContract",
                                                            contract.value
                                                        );
                                                        setIsContractOpen(false);
                                                    }}
                                                >
                                                    <span className="financial-create-contract-option-text">
                                                        <strong>
                                                            {contract.clientName}
                                                        </strong>

                                                        <small>
                                                            {contract.description}
                                                        </small>
                                                    </span>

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

                        {/* valor previsto */}
                        <div className="financial-create-field">
                            <label htmlFor="financial-create-value">
                                Valor previsto
                            </label>

                            <div className="financial-create-currency">
                                <span>R$</span>

                                <input
                                    id="financial-create-value"
                                    type="text"
                                    inputMode="numeric"
                                    value={formData.plannedAmount}
                                    onChange={(event) =>
                                        handleChange(
                                            "plannedAmount",
                                            maskAmount(event.target.value, formData.plannedAmount)
                                        )
                                    }
                                    placeholder="0,00"
                                    required
                                />
                            </div>
                        </div>

                        {/* data prevista */}
                        <div className="financial-create-field">
                            <label htmlFor="financial-create-date">
                                Data prevista
                            </label>

                            <input
                                id="financial-create-date"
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

                        {/* origem ou destino */}
                        <div className="financial-create-field">
                            <label htmlFor="financial-create-origin">
                                Origem/Destino (opcional)
                            </label>

                            <input
                                id="financial-create-origin"
                                type="text"
                                value={formData.originDestination}
                                onChange={(event) =>
                                    handleChange(
                                        "originDestination",
                                        event.target.value
                                    )
                                }
                                placeholder="Informe a origem ou destino"
                            />
                        </div>

                        {/* número da parcela */}
                        <div className="financial-create-field">
                            <label htmlFor="financial-create-installment">
                                Número de parcelas (opcional)
                            </label>

                            <input
                                id="financial-create-installment"
                                type="number"
                                min="1"
                                value={formData.installmentCount}
                                max="120"
                                step="1"
                                placeholder="1"
                                onChange={(event) => handleChange("installmentCount", event.target.value)}
                            />
                        </div>

                    </div>

                    {/* descrição do lançamento */}
                    <div className="financial-create-section">
                        <div className="financial-create-field">

                            <label htmlFor="financial-create-description">
                                Descrição (opcional)
                            </label>

                            <textarea
                                id="financial-create-description"
                                value={formData.description}
                                onChange={(event) =>
                                    handleChange(
                                        "description",
                                        event.target.value
                                    )
                                }
                                placeholder="Adicione detalhes sobre este lançamento..."
                                rows={3}
                            />

                        </div>
                    </div>

                    {/* botões */}
                    <div className="financial-create-footer">

                        <button
                            type="button"
                            className="financial-create-cancel"
                            onClick={onClose}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit" disabled={saving}
                            className="financial-create-save"
                        >
                            Salvar lançamento
                        </button>

                    </div>

                    {error && <p role="alert">{error}</p>}
                </form>

            </section>
        </div>
    );
}

type LaunchSettlement = { settledAmount: number; remainingAmount: number };
