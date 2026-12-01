import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { X, ChevronDown, Check } from "lucide-react";

import "./NewFinancialLaunchModal.css";

// tipos de movimentação e situação
export type MovementType = "entrada" | "saida";

export type LaunchStatus = "pending" | "partial" | "paid" | "cancelled";

export type FinancialLaunch = {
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
    installmentNumber: string;
    description: string;
};

interface NewFinancialLaunchModalProps {
    onClose: () => void;
    onSave: (newLaunch: Omit<FinancialLaunch, "id">) => void;
}

// mock categorias
const MOCK_CATEGORIES: Record<MovementType, string[]> = {
    entrada: ["Honorários"],
    saida: ["Aluguel"],
};

export default function NewFinancialLaunchModal({
    onClose,
    onSave,
}: NewFinancialLaunchModalProps) {

    const [formData, setFormData] = useState<NewFinancialLaunchData>({
        type: "entrada",
        category: "",
        relatedContract: "",
        plannedAmount: "",
        date: "",
        originDestination: "",
        installmentNumber: "",
        description: "",
    });

    const [categoryError, setCategoryError] = useState(false);
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);

    const categoryDropdownRef = useRef<HTMLDivElement>(null);

    // categorias tipo de movimentação
    const availableCategories = MOCK_CATEGORIES[formData.type];

    // fecha o modal e o menu de categorias
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                if (isCategoryOpen) {
                    setIsCategoryOpen(false);
                    return;
                }

                onClose();
            }
        }

        function handleClickOutside(event: MouseEvent) {
            if (
                categoryDropdownRef.current &&
                !categoryDropdownRef.current.contains(event.target as Node)
            ) {
                setIsCategoryOpen(false);
            }
        }

        window.addEventListener("keydown", handleEscape);
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [onClose, isCategoryOpen]);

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
            plannedAmount: Number(formData.plannedAmount),
            date: formData.date,
            originDestination: formData.originDestination.trim(),
            installmentNumber: formData.installmentNumber,
            description: formData.description.trim(),
            status: "pending",
        });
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
                                    onClick={() =>
                                        setIsCategoryOpen((current) => !current)
                                    }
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

                            <button
                                type="button"
                                className="financial-create-select"
                                aria-label="Selecionar contratação relacionada"
                                aria-haspopup="listbox"
                                aria-expanded="false"
                            >
                                <span className="placeholder">
                                    Selecione uma contratação
                                </span>

                                <ChevronDown size={18} />
                            </button>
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
                        <div className="financial-create-field">
                            <label htmlFor="financial-create-date">
                                Data prevista
                            </label>

                            <input
                                id="financial-create-date"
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
                                Nº da parcela (opcional)
                            </label>

                            <input
                                id="financial-create-installment"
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
                            type="submit"
                            className="financial-create-save"
                        >
                            Salvar lançamento
                        </button>

                    </div>

                </form>

            </section>
        </div>
    );
}