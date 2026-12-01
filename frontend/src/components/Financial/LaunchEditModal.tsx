import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { X, ChevronDown, Check } from "lucide-react";

import type { FinancialLaunch, MovementType } from "./NewFinancialLaunchModal";

import "./LaunchEditModal.css";

type EditFinancialLaunchData = {
    type: MovementType;
    category: string;
    relatedContract: string;
    plannedAmount: string;
    date: string;
    originDestination: string;
    installmentNumber: string;
    description: string;
};

interface LaunchEditModalProps {
    launch: FinancialLaunch;
    onClose: () => void;
    onSave: (updatedLaunch: FinancialLaunch) => void;
}

// mock categorias
const MOCK_CATEGORIES: Record<MovementType, string[]> = {
    entrada: ["Honorários"],
    saida: ["Aluguel"],
};

// mock contratações relacionadas
const MOCK_CONTRACTS = [
    {
        value: "João Santos - Honorários contratuais",
        clientName: "João Santos",
        description: "Honorários contratuais",
    },
    {
        value: "Carla Souza - Honorários de consulta",
        clientName: "Carla Souza",
        description: "Honorários de consulta",
    },
];

// opções de situação
const statusLabels: Record<FinancialLaunch["status"], string> = {
    pending: "Pendente",
    partial: "Parcial",
    paid: "Pago",
    cancelled: "Cancelado",
};

export default function LaunchEditModal({
    launch,
    onClose,
    onSave,
}: LaunchEditModalProps) {

    const [formData, setFormData] = useState<EditFinancialLaunchData>({
        type: launch.type,
        category: launch.category,
        relatedContract: launch.relatedContract ?? "",
        plannedAmount: String(launch.plannedAmount),
        date: launch.date,
        originDestination: launch.originDestination,
        installmentNumber: launch.installmentNumber ?? "",
        description: launch.description,
    });

    const [categoryError, setCategoryError] = useState(false);
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [isContractOpen, setIsContractOpen] = useState(false);

    const categoryDropdownRef = useRef<HTMLDivElement>(null);
    const contractDropdownRef = useRef<HTMLDivElement>(null);

    // categorias tipo de movimentação
    const availableCategories = MOCK_CATEGORIES[formData.type];

    // contratação selecionada
    const selectedContract = MOCK_CONTRACTS.find(
        (contract) => contract.value === formData.relatedContract
    );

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
        field: keyof EditFinancialLaunchData,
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

    // salva as alterações do lançamento
    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        // verifica se uma categoria foi selecionada
        if (!formData.category) {
            setCategoryError(true);
            return;
        }

        onSave({
            ...launch,
            type: formData.type,
            category: formData.category,
            relatedContract: formData.relatedContract,
            plannedAmount: Number(formData.plannedAmount),
            date: formData.date,
            originDestination: formData.originDestination.trim(),
            installmentNumber: formData.installmentNumber,
            description: formData.description.trim(),
        });
    }

    return (
        <div
            className="financial-edit-overlay"
            onClick={onClose}
        >
            <section
                className="financial-edit-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="financial-edit-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* cabeçalho */}
                <div className="financial-edit-header">

                    <div>
                        <span>FINANCEIRO</span>

                        <h2 id="financial-edit-title">
                            Editar lançamento
                        </h2>

                        <p>
                            Altere as informações do lançamento selecionado.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="financial-edit-close"
                        onClick={onClose}
                        aria-label="Fechar edição"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* situação atual do lançamento */}
                <div className="financial-edit-current-status">
                    <span>Situação atual:</span>

                    <span className={`financial-edit-status ${launch.status}`}>
                        {statusLabels[launch.status]}
                    </span>
                </div>

                {/* formulário de edição */}
                <form onSubmit={handleSubmit}>

                    {/* tipo de movimentação */}
                    <div className="financial-edit-section">

                        <h3>Tipo de movimentação</h3>

                        <div className="financial-edit-type-options">

                            <label
                                className={
                                    formData.type === "entrada"
                                        ? "selected"
                                        : ""
                                }
                            >
                                <input
                                    type="radio"
                                    name="financial-edit-type"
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
                                    name="financial-edit-type"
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
                    <div className="financial-edit-grid">

                        <div className="financial-edit-field">
                            <label>Categoria</label>

                            <div
                                className="financial-edit-category-wrapper"
                                ref={categoryDropdownRef}
                            >
                                <button
                                    type="button"
                                    className={`financial-edit-select ${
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
                                        className="financial-edit-category-menu"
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
                                                className={`financial-edit-category-option ${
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
                                <span className="financial-edit-error">
                                    Selecione uma categoria.
                                </span>
                            )}
                        </div>

                        <div className="financial-edit-field">
                            <label>Contratação relacionada (opcional)</label>

                            <div
                                className="financial-edit-contract-wrapper"
                                ref={contractDropdownRef}
                            >
                                <button
                                    type="button"
                                    className="financial-edit-select"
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
                                        {selectedContract
                                            ? selectedContract.value
                                            : formData.relatedContract ||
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
                                        className="financial-edit-contract-menu"
                                        role="menu"
                                        aria-label="Contratações disponíveis"
                                    >
                                        {MOCK_CONTRACTS.map((contract) => {
                                            const isSelected =
                                                formData.relatedContract === contract.value;

                                            return (
                                                <button
                                                    key={contract.value}
                                                    type="button"
                                                    role="menuitemradio"
                                                    aria-checked={isSelected}
                                                    className={`financial-edit-contract-option ${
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
                                                    <span className="financial-edit-contract-option-text">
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
                        <div className="financial-edit-field">
                            <label htmlFor="financial-edit-value">
                                Valor previsto
                            </label>

                            <div className="financial-edit-currency">
                                <span>R$</span>

                                <input
                                    id="financial-edit-value"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.plannedAmount}
                                    onChange={(event) =>
                                        handleChange(
                                            "plannedAmount",
                                            event.target.value
                                        )
                                    }
                                    placeholder="0,00"
                                    required
                                />
                            </div>
                        </div>

                        {/* data prevista */}
                        <div className="financial-edit-field">
                            <label htmlFor="financial-edit-date">
                                Data prevista
                            </label>

                            <input
                                id="financial-edit-date"
                                type="text"
                                inputMode="numeric"
                                value={formData.date}
                                onChange={(event) =>
                                    handleChange("date", event.target.value)
                                }
                                placeholder="dd/mm/aaaa"
                                pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
                                maxLength={10}
                                title="Informe a data no formato dd/mm/aaaa"
                                required
                            />
                        </div>

                        {/* origem ou destino */}
                        <div className="financial-edit-field">
                            <label htmlFor="financial-edit-origin">
                                Origem/Destino (opcional)
                            </label>

                            <input
                                id="financial-edit-origin"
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
                        <div className="financial-edit-field">
                            <label htmlFor="financial-edit-installment">
                                Nº da parcela (opcional)
                            </label>

                            <input
                                id="financial-edit-installment"
                                type="number"
                                min="1"
                                value={formData.installmentNumber}
                                onChange={(event) =>
                                    handleChange(
                                        "installmentNumber",
                                        event.target.value
                                    )
                                }
                                placeholder="Ex.: 1"
                            />
                        </div>

                    </div>

                    {/* descrição do lançamento */}
                    <div className="financial-edit-section">
                        <div className="financial-edit-field">

                            <label htmlFor="financial-edit-description">
                                Descrição (opcional)
                            </label>

                            <textarea
                                id="financial-edit-description"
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
                    <div className="financial-edit-footer">

                        <button
                            type="button"
                            className="financial-edit-cancel"
                            onClick={onClose}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="financial-edit-save"
                        >
                            Salvar alterações
                        </button>

                    </div>

                </form>

            </section>
        </div>
    );
}