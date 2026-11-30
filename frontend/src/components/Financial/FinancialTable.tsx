import { useState } from "react";
import { Clock3, Search, Plus, ListFilter, ChevronDown } from "lucide-react";

import "./FinancialTable.css";

export default function FinancialTable() {

    const [searchTerm, setSearchTerm] = useState("");

    return (
        <section className="financial-launch-table-card">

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
                        <Search size={19} strokeWidth={1.8} />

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
                    <button
                        type="button"
                        className="financial-launch-filter-button"
                    >
                        <ListFilter size={18} strokeWidth={1.8} />

                        <span>Todos os tipos</span>

                        <ChevronDown
                            className="financial-launch-filter-arrow"
                            size={17}
                        />
                    </button>

                    {/* filtro de categoria */}
                    <button
                        type="button"
                        className="financial-launch-filter-button category"
                    >
                        <ListFilter size={18} strokeWidth={1.8} />

                        <span>Todas as categorias</span>

                        <ChevronDown
                            className="financial-launch-filter-arrow"
                            size={17}
                        />
                    </button>

                    {/* botão de novo lançamento */}
                    <button
                        type="button"
                        className="financial-new-launch-button"
                    >
                        <Plus size={20} strokeWidth={2} />
                        Novo lançamento
                    </button>

                </div>
            </div>

        </section>
    );
}