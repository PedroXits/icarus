import { useEffect, useRef, useState } from "react";
import { Clock3, Search, Plus, ListFilter, ChevronDown, ChevronLeft, ChevronRight, Eye, MoreVertical, Check, Pencil, WalletCards, X } from "lucide-react";

import NewFinancialLaunchModal, { type FinancialLaunch, type MovementType } from "./NewFinancialLaunchModal";
import LaunchDetailsModal from "./LaunchDetailsModal";
import LaunchEditModal from "./LaunchEditModal";
import RegisterPaymentModal, { type RegisterPaymentData } from "./RegisterPaymentModal";
import CancelLaunchModal from "./CancelLaunchModal";

import { cancelLaunch as cancelLaunchRequest, listLaunches, loadFinancialLookups, registerPayment, saveLaunch, type FinancialLookups } from "../../services/financialService";

import "./FinancialTable.css";

type MovementTypeFilter = "all" | MovementType;

// mock dos lançamentos financeiros
const initialFinancialLaunches: FinancialLaunch[] = [];

// opções de filtro por tipo de movimentação
const typeOptions: {
    value: MovementTypeFilter;
    label: string;
}[] = [
    { value: "all", label: "Todos os tipos" },
    { value: "entrada", label: "Entradas" },
    { value: "saida", label: "Saídas" },
];

// quantidade de lançamentos exibidos por página
const ITEMS_PER_PAGE = 5;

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

function normalizeText(value: string) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

export default function FinancialTable({ period, onPeriodChange, onChange, onCount }: {
    period: string;
    onChange: () => void;
    onCount: (count: number) => void;
    onPeriodChange: (period: string) => void;
}) {
    const savedLaunchId = useRef<number | null>(null);
    const [requestedPage, setCurrentPage] = useState(() => {
        const saved = Number(sessionStorage.getItem("icarus.financeiro.pagina"));
        return Number.isSafeInteger(saved) && saved > 0 ? saved : 1;
    });
    useEffect(() => {
        sessionStorage.setItem("icarus.financeiro.pagina", String(requestedPage));
    }, [requestedPage]);
    const [lookups, setLookups] = useState<FinancialLookups | null>(null);
    const [revision, setRevision] = useState(0);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const [financialLaunches, setFinancialLaunches] =
        useState<FinancialLaunch[]>(initialFinancialLaunches);

    useEffect(() => {
        let active = true;
        loadFinancialLookups().then((data) => {
            if (active) setLookups(data);
        }).catch((cause: Error) => {
            if (active) setError(cause.message);
        });
        return () => { active = false; };
    }, [revision]);

    useEffect(() => {
        if (!lookups) return;
        let active = true;
        listLaunches(period, lookups).then((data) => {
            if (active) {
                setFinancialLaunches(data);
                onCount(data.length);
                if (savedLaunchId.current !== null) {
                    const index = data.findIndex((launch) => launch.id === savedLaunchId.current);
                    if (index >= 0) {
                        setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
                        savedLaunchId.current = null;
                    }
                }
            }
        }).catch((cause: Error) => {
            if (active) {
                setFinancialLaunches([]);
                setError(cause.message);
            }
        });
        return () => { active = false; };
    }, [lookups, period, onCount]);


    const [searchTerm, setSearchTerm] = useState("");

    const [typeFilter, setTypeFilter] =
        useState<MovementTypeFilter>("all");

    const [isTypeFilterOpen, setIsTypeFilterOpen] = useState(false);

    const [categoryFilter, setCategoryFilter] = useState("all");

    const [isCategoryFilterOpen, setIsCategoryFilterOpen] = useState(false);

    const [isNewLaunchModalOpen, setIsNewLaunchModalOpen] = useState(false);

    const [selectedLaunch, setSelectedLaunch] =
        useState<FinancialLaunch | null>(null);

    const [editingLaunch, setEditingLaunch] =
        useState<FinancialLaunch | null>(null);

    const [paymentLaunch, setPaymentLaunch] =
        useState<FinancialLaunch | null>(null);

    const [cancelLaunch, setCancelLaunch] =
        useState<FinancialLaunch | null>(null);

    const [openActionMenuId, setOpenActionMenuId] =
        useState<number | null>(null);

    const typeFilterRef = useRef<HTMLDivElement>(null);

    const categoryFilterRef = useRef<HTMLDivElement>(null);

    const actionMenuRef = useRef<HTMLDivElement>(null);

    // opções de filtro por categoria
    const categoryOptions = [
        { value: "all", label: "Todas as categorias" },
        ...Array.from(
            new Set(financialLaunches.map((launch) => launch.category))
        ).map((category) => ({
            value: category,
            label: category,
        })),
    ];

    const selectedType = typeOptions.find(
        (option) => option.value === typeFilter
    )?.label ?? "Todos os tipos";

    const selectedCategory = categoryOptions.find(
        (option) => option.value === categoryFilter
    )?.label ?? "Todas as categorias";

    const normalizedSearch = normalizeText(searchTerm);

    const filteredLaunches = financialLaunches.filter((launch) => {

        const matchesSearch =
            normalizedSearch.length === 0 ||
            normalizeText(launch.description).includes(normalizedSearch) ||
            normalizeText(launch.category).includes(normalizedSearch) ||
            normalizeText(launch.originDestination).includes(normalizedSearch);

        // verifica se o lançamento corresponde ao tipo selecionado
        const matchesType =
            typeFilter === "all" ||
            launch.type === typeFilter;

        // verifica se o lançamento corresponde à categoria selecionada
        const matchesCategory =
            categoryFilter === "all" ||
            launch.category === categoryFilter;

        return matchesSearch && matchesType && matchesCategory;
    });

    // fecha os menus ao clicar fora deles ou pressionar esc
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (
                typeFilterRef.current &&
                !typeFilterRef.current.contains(target)
            ) {
                setIsTypeFilterOpen(false);
            }

            if (
                categoryFilterRef.current &&
                !categoryFilterRef.current.contains(target)
            ) {
                setIsCategoryFilterOpen(false);
            }

            if (
                event.target instanceof Element &&
                !event.target.closest(".financial-launch-more-actions")
            ) {
                setOpenActionMenuId(null);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsTypeFilterOpen(false);
                setIsCategoryFilterOpen(false);
                setOpenActionMenuId(null);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    const filterKey = JSON.stringify([searchTerm, typeFilter, categoryFilter, period]);
    const [previousFilter, setPreviousFilter] = useState(filterKey);
    if (previousFilter !== filterKey) {
        setPreviousFilter(filterKey);
        setCurrentPage(1);
    }

    // ajusta a rolagem para deixar as opções do menu visíveis ao abri-lo
    useEffect(() => {
        if (openActionMenuId === null) {
            return;
        }

        actionMenuRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
            inline: "nearest",
        });
    }, [openActionMenuId]);

    async function persist<T>(action: () => Promise<T>, close: (result: T) => void) {
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            const result = await action();
            close(result);
            setRevision((current) => current + 1);
            onChange();
        } catch (cause) {
            setError((cause as Error).message);
        } finally {
            setSaving(false);
        }
    }

    // cadastra um novo lançamento na tabela
    function handleCreateLaunch(launch: Omit<FinancialLaunch, "id">, installmentCount: number) {
        // gera um ID para o novo lançamento
        if (lookups) void persist(() => saveLaunch(launch, lookups, undefined, installmentCount), (saved) => {
            savedLaunchId.current = saved.id;
            onPeriodChange(saved.dataPrevista.slice(0, 7));
            setSearchTerm("");
            setTypeFilter("all");
            setCategoryFilter("all");
            setIsNewLaunchModalOpen(false);
            setCurrentPage(1);
        });
    }

    // atualiza um lançamento existente na tabela
    function handleUpdateLaunch(launch: FinancialLaunch) {
        if (lookups) void persist(() => saveLaunch(launch, lookups, launch.id), () => setEditingLaunch(null));
    }

    // registra um pagamento ou recebimento do lançamento
    function handleRegisterPayment(payment: RegisterPaymentData) {
        if (!paymentLaunch) return;
        // calcula os pagamentos registrados
        void persist(() => registerPayment(paymentLaunch.id, payment), () => {
        // atualiza a situação quando o histórico de pagamentos é conhecido
            setPaymentLaunch(null);
        });
    }

    // cancela um lançamento pendente ou parcial na tabela
    function handleCancelLaunch(reason: string) {
        if (cancelLaunch) void persist(() => cancelLaunchRequest(cancelLaunch.id, reason), () => setCancelLaunch(null));
    }

    const totalPages = Math.max(
        1,
        Math.ceil(filteredLaunches.length / ITEMS_PER_PAGE)
    );

    const currentPage = Math.min(requestedPage, totalPages);
    const firstIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const currentLaunches = filteredLaunches.slice(
        firstIndex,
        firstIndex + ITEMS_PER_PAGE
    );

    const firstItem =
        filteredLaunches.length === 0 ? 0 : firstIndex + 1;

    const lastItem = Math.min(
        currentPage * ITEMS_PER_PAGE,
        filteredLaunches.length
    );

    return (
        <>
            <section className="financial-launch-table-card">
                {error && !paymentLaunch && <p role="alert">{error}</p>}

                {/* cabeçalho da tabela */}
                <div className="financial-launch-table-header">

                    <h2>
                        <Clock3 size={24} strokeWidth={1.8} />
                        Lançamentos
                    </h2>

                    {/* pesquisa, filtros e botão de novo lançamento */}
                    <div className="financial-launch-toolbar">

                        {/* campo de pesquisa */}
                        <div className="financial-launch-search">
                            <Search size={19} strokeWidth={1.6} />

                            <input
                                type="search"
                                placeholder="Buscar por descrição, categoria ou cliente..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                                aria-label="Buscar lançamentos"
                            />
                        </div>

                        {/* filtro de tipo */}
                        <div
                            className="financial-launch-type-filter"
                            ref={typeFilterRef}
                        >

                            {/* botão que abre a caixinha do menu */}
                            <button
                                type="button"
                                className="financial-launch-filter-button"
                                onClick={() => {
                                    setIsTypeFilterOpen((current) => !current);
                                    setIsCategoryFilterOpen(false);
                                }}
                                aria-haspopup="menu"
                                aria-expanded={isTypeFilterOpen}
                            >
                                <ListFilter size={18} strokeWidth={1.8} />

                                <span>{selectedType}</span>

                                <ChevronDown
                                    className={`financial-launch-filter-arrow ${
                                        isTypeFilterOpen ? "open" : ""
                                    }`}
                                    size={17}
                                />
                            </button>

                            {/* opções do filtro */}
                            {isTypeFilterOpen && (
                                <div
                                    className="financial-launch-type-filter-menu"
                                    role="menu"
                                >

                                    {typeOptions.map((option) => {
                                        const isSelected =
                                            typeFilter === option.value;

                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                role="menuitemradio"
                                                aria-checked={isSelected}
                                                className={`financial-launch-type-option ${
                                                    isSelected ? "selected" : ""
                                                }`}
                                                onClick={() => {
                                                    setTypeFilter(option.value);
                                                    setIsTypeFilterOpen(false);
                                                }}
                                            >
                                                <span>{option.label}</span>

                                                {isSelected && (
                                                    <Check size={16} />
                                                )}
                                            </button>
                                        );
                                    })}

                                </div>
                            )}
                        </div>

                        {/* filtro de categoria */}
                        <div
                            className="financial-launch-category-filter"
                            ref={categoryFilterRef}
                        >

                            {/* botão que abre a caixinha do menu */}
                            <button
                                type="button"
                                className="financial-launch-filter-button category"
                                onClick={() => {
                                    setIsCategoryFilterOpen((current) => !current);
                                    setIsTypeFilterOpen(false);
                                }}
                                aria-haspopup="menu"
                                aria-expanded={isCategoryFilterOpen}
                            >
                                <ListFilter size={18} strokeWidth={1.8} />

                                <span>{selectedCategory}</span>

                                <ChevronDown
                                    className={`financial-launch-filter-arrow ${
                                        isCategoryFilterOpen ? "open" : ""
                                    }`}
                                    size={17}
                                />
                            </button>

                            {/* opções do filtro */}
                            {isCategoryFilterOpen && (
                                <div
                                    className="financial-launch-category-filter-menu"
                                    role="menu"
                                >

                                    {categoryOptions.map((option) => {
                                        const isSelected =
                                            categoryFilter === option.value;

                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                role="menuitemradio"
                                                aria-checked={isSelected}
                                                className={`financial-launch-category-option ${
                                                    isSelected ? "selected" : ""
                                                }`}
                                                onClick={() => {
                                                    setCategoryFilter(option.value);
                                                    setIsCategoryFilterOpen(false);
                                                }}
                                            >
                                                <span>{option.label}</span>

                                                {isSelected && (
                                                    <Check size={16} />
                                                )}
                                            </button>
                                        );
                                    })}

                                </div>
                            )}
                        </div>

                        {/* botão de novo lançamento */}
                        <button
                            type="button"
                            className="financial-new-launch-button"
                            disabled={!lookups}
                            onClick={() => setIsNewLaunchModalOpen(true)}
                        >
                            <Plus size={20} strokeWidth={2} />
                            Novo lançamento
                        </button>

                    </div>
                </div>

                {/* tabela de lançamentos */}
                <div className="financial-launch-table-wrapper">

                    <table className="financial-launch-table">

                        <thead>
                            <tr>
                                <th>Data prevista</th>
                                <th>Descrição</th>
                                <th>Categoria</th>
                                <th>Origem/Destino</th>
                                <th>Tipo</th>
                                <th>Valor previsto</th>
                                <th>Situação</th>
                                <th>Ações</th>
                            </tr>
                        </thead>

                        <tbody>
                            {currentLaunches.length > 0 ? (
                                currentLaunches.map((launch) => (
                                    <tr key={launch.id}>

                                        {/* data prevista */}
                                        <td>
                                            <span className="financial-launch-date">
                                                {launch.date.split("-").reverse().join("/")}
                                            </span>
                                        </td>

                                        {/* descrição */}
                                        <td>
                                            <span className="financial-launch-description">
                                                {launch.description}
                                            </span>
                                        </td>

                                        {/* categoria */}
                                        <td>
                                            <span>{launch.category}</span>
                                        </td>

                                        {/* origem ou destino */}
                                        <td>
                                            <span className="financial-launch-origin">
                                                {launch.originDestination}
                                            </span>
                                        </td>

                                        {/* tipo de movimentação */}
                                        <td>
                                            <span
                                                className={`financial-launch-type ${
                                                    launch.type === "entrada"
                                                        ? "entry"
                                                        : "expense"
                                                }`}
                                            >
                                                {launch.type === "entrada"
                                                    ? "Entrada"
                                                    : "Saída"}
                                            </span>
                                        </td>

                                        {/* valor previsto */}
                                        <td>
                                            <span className="financial-launch-value">
                                                {formatCurrency(launch.plannedAmount)}
                                            </span>
                                        </td>

                                        {/* situação do lançamento */}
                                        <td>
                                            <span
                                                className={`financial-launch-status ${launch.status}`}
                                            >
                                                {statusLabels[launch.status]}
                                            </span>
                                        </td>

                                        {/* ações */}
                                        <td>
                                            <div className="financial-launch-actions">

                                                {/* botão para visualizar lançamento */}
                                                <button
                                                    type="button"
                                                    title="Visualizar lançamento"
                                                    aria-label={`Visualizar lançamento: ${launch.description}`}
                                                    onClick={() => setSelectedLaunch(launch)}
                                                >
                                                    <Eye size={18} />
                                                </button>

                                                {/* botão de mais ações */}
                                                <div className="financial-launch-more-actions">

                                                    <button
                                                        type="button"
                                                        title="Mais ações"
                                                        aria-label={`Mais ações para ${launch.description}`}
                                                        aria-haspopup="menu"
                                                        aria-expanded={openActionMenuId === launch.id}
                                                        onClick={() =>
                                                            setOpenActionMenuId((current) =>
                                                                current === launch.id
                                                                    ? null
                                                                    : launch.id
                                                            )
                                                        }
                                                    >
                                                        <MoreVertical size={19} />
                                                    </button>

                                                    {/* opções de mais ações */}
                                                    {openActionMenuId === launch.id && (
                                                        <div
                                                            className="financial-launch-more-menu"
                                                            role="menu"
                                                            ref={actionMenuRef}
                                                        >

                                                            <button
                                                                type="button"
                                                                role="menuitem"
                                                                className="financial-launch-more-option"
                                                                onClick={() => {
                                                                    setEditingLaunch(launch);
                                                                    setOpenActionMenuId(null);
                                                                }}
                                                            >
                                                                <Pencil size={17} />

                                                                <span>Editar lançamento</span>
                                                            </button>

                                                            {launch.status !== "paid" && launch.status !== "cancelled" && (
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    className="financial-launch-more-option"
                                                                    onClick={() => {
                                                                        setError("");
                                                                        setPaymentLaunch(launch); setOpenActionMenuId(null);
                                                                    }}
                                                                >
                                                                    <WalletCards size={17} />

                                                                    <span>
                                                                        {launch.type === "entrada"
                                                                            ? "Registrar recebimento"
                                                                            : "Registrar pagamento"}
                                                                    </span>
                                                                </button>
                                                            )}

                                                            {(launch.status === "pending" || launch.status === "partial" || launch.status === "overdue") && (
                                                                <button
                                                                    type="button"
                                                                    role="menuitem"
                                                                    className="financial-launch-more-option cancel"
                                                                    onClick={() => {
                                                                        setCancelLaunch(launch);
                                                                        setOpenActionMenuId(null);
                                                                    }}
                                                                >
                                                                    <X size={18} />

                                                                    <span>Cancelar lançamento</span>
                                                                </button>
                                                            )}

                                                        </div>
                                                    )}

                                                </div>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="financial-launch-empty-state"
                                    >
                                        Nenhum lançamento encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                    </table>
                </div>

                {/* rodapé da tabela e paginação */}
                <div className="financial-launch-table-footer">

                    <span className="financial-launch-table-showing">
                        Mostrando {firstItem}–{lastItem} de{" "}
                        {filteredLaunches.length} lançamentos
                    </span>

                    {filteredLaunches.length > 0 && (
                        <div className="financial-launch-pagination">

                            <button
                                type="button"
                                className="financial-launch-page-arrow"
                                onClick={() =>
                                    setCurrentPage(Math.max(1, currentPage - 1))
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
                                    className={`financial-launch-page-number ${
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
                                className="financial-launch-page-arrow"
                                onClick={() =>
                                    setCurrentPage(Math.min(totalPages, currentPage + 1))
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

            {/* modal para cadastrar novo lançamento */}
            {isNewLaunchModalOpen && lookups && (
                <NewFinancialLaunchModal
                    lookups={lookups}
                    error={error}
                    saving={saving}
                    onClose={() => setIsNewLaunchModalOpen(false)}
                    onSave={handleCreateLaunch}
                />
            )}

            {/* modal para visualizar lançamento */}
            {selectedLaunch && (
                <LaunchDetailsModal
                    launch={selectedLaunch}
                    contractLabel={lookups?.contracts.find((contract) => contract.value === selectedLaunch.relatedContract)?.description}
                    onClose={() => setSelectedLaunch(null)}
                />
            )}

            {/* modal para editar lançamento */}
            {editingLaunch && lookups && (
                <LaunchEditModal
                    lookups={lookups}
                    error={error}
                    saving={saving}
                    launch={editingLaunch}
                    onClose={() => setEditingLaunch(null)}
                    onSave={handleUpdateLaunch}
                />
            )}

            {/* modal para registrar pagamento ou recebimento */}
            {paymentLaunch && (
                <RegisterPaymentModal
                    launch={paymentLaunch} onReview={() => setError("")}
                    error={error}
                    saving={saving}
                    onClose={() => setPaymentLaunch(null)}
                    onSave={handleRegisterPayment}
                />
            )}

            {/* modal para confirmar o cancelamento do lançamento */}
            {cancelLaunch && (
                <CancelLaunchModal
                    launch={cancelLaunch}
                    error={error}
                    saving={saving}
                    onClose={() => setCancelLaunch(null)}
                    onConfirm={handleCancelLaunch}
                />
            )}

        </>
    );
}
