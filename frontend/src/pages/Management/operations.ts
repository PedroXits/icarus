type Field = {
    name: string;
    label: string;
    type?: "number" | "date" | "email" | "password";
    optional?: boolean;
    options?: string[];
};

export type Operation = {
    label: string;
    path: string;
    method?: "POST" | "PUT" | "PATCH";
    inputs?: Field[];
    query?: Field[];
    body?: Field[];
};

const id: Field = { name: "id", label: "ID", type: "number" };
const name: Field = { name: "nome", label: "Nome" };
const email: Field = { name: "email", label: "E-mail", type: "email" };
const notes: Field = { name: "observacoes", label: "Observações", optional: true };
const description: Field = { name: "descricao", label: "Descrição", optional: true };
const movement: Field = { name: "tipoMovimento", label: "Movimento", options: ["entrada", "saida"] };
const category: Field = { name: "categoriaId", label: "ID da categoria", type: "number" };
const contract: Field = { name: "contratacaoId", label: "ID da contratação", type: "number", optional: true };
const origin: Field = { name: "origemDestino", label: "Origem ou destino", optional: true };
const dates: Field[] = [{ name: "inicio", label: "Início", type: "date" }, { name: "fim", label: "Fim", type: "date" }];
const status: Field = { name: "status", label: "Situação", options: ["em_andamento", "concluida", "cancelada"] };
const password = (name: string, label: string): Field => ({ name, label, type: "password" });

const update = (path: string, body: Field[]): Operation => ({
    label: "Editar", path: path + "/{id}", method: "PUT", inputs: [id], body,
});
const create = (path: string, body: Field[]): Operation => ({ label: "Cadastrar", path, method: "POST", body });
const byId = (path: string, label = "Consultar por ID"): Operation => ({
    label, path: path.includes("{id}") ? path : path + "/{id}", inputs: [id],
});
const activation = (path: string): Operation[] => ["desativar", "reativar"].map((action) => ({
    label: action === "desativar" ? "Desativar" : "Reativar",
    path: path + "/{id}/" + action,
    inputs: [id],
    method: "PATCH",
}));
const named = (path: string): Operation => ({ label: "Pesquisar por nome", path, query: [name] });

const partnerFields: Field[] = [name, { name: "telefone", label: "Telefone", optional: true }, { ...email, optional: true }, notes];
const contractFields: Field[] = [
    { name: "clienteId", label: "ID do cliente", type: "number" },
    { name: "parceiroId", label: "ID do parceiro", type: "number", optional: true },
    { name: "tipoAcao", label: "Tipo de ação" },
    { name: "dataFechamento", label: "Data de fechamento", type: "date", optional: true },
    { name: "valorContratado", label: "Valor contratado", type: "number", optional: true },
    { name: "formaPagamento", label: "Forma de pagamento", optional: true },
    { name: "dataPrimeiroPagamento", label: "Primeiro pagamento", type: "date", optional: true },
    notes,
];
const categoryFields: Field[] = [name, { ...movement, options: [...movement.options!, "ambas"] }, description];
const userFields: Field[] = [name, email, { name: "perfil", label: "Perfil", options: ["ADMIN", "ASSISTENTE"] }];

export const sections: { title: string; operations: Operation[] }[] = [
    { title: "Clientes", operations: [
        byId("/clientes"),
        { label: "Consultar por CPF", path: "/clientes/cpf/{cpf}", inputs: [{ name: "cpf", label: "CPF" }] },
        named("/clientes/buscar"),
        { label: "Consultar por período de cadastro", path: "/clientes/periodo", query: dates },
    ] },
    { title: "Parceiros", operations: [
        { label: "Listar", path: "/parceiros" }, named("/parceiros"), byId("/parceiros"),
        create("/parceiros", partnerFields), update("/parceiros", partnerFields), ...activation("/parceiros"),
    ] },
    { title: "Contratações", operations: [
        { label: "Listar", path: "/contratacoes", query: [{ ...status, optional: true }] },
        byId("/contratacoes"), create("/contratacoes", contractFields), update("/contratacoes", contractFields),
        { label: "Alterar situação", path: "/contratacoes/{id}/status", method: "PATCH", inputs: [id], body: [status] },
    ] },
    { title: "Categorias financeiras", operations: [
        { label: "Listar", path: "/categorias-financeiras" }, named("/categorias-financeiras"), byId("/categorias-financeiras"),
        create("/categorias-financeiras", categoryFields), update("/categorias-financeiras", categoryFields), ...activation("/categorias-financeiras"),
    ] },
    { title: "Lançamentos e pagamentos", operations: [
        { label: "Pesquisar lançamentos", path: "/lancamentos", query: [
            ...dates.map((field) => ({ ...field, optional: true })), { ...movement, name: "tipo", optional: true },
        ] },
        byId("/lancamentos"), byId("/lancamentos/{id}/situacao", "Consultar situação do lançamento"),
        { label: "Listar situações por período", path: "/lancamentos/situacoes", query: dates },
        { label: "Listar pagamentos", path: "/pagamentos", query: dates.map((field) => ({ ...field, optional: true })) },
        byId("/pagamentos", "Consultar pagamento por ID"),
        byId("/pagamentos/lancamento/{id}", "Histórico de pagamentos do lançamento"),
        { label: "Registrar pagamento ou recebimento avulso", path: "/pagamentos", method: "POST", body: [
            category, movement, { name: "valor", label: "Valor", type: "number" },
            { name: "dataPagamento", label: "Data do pagamento", type: "date" },
            { name: "meioPagamento", label: "Meio de pagamento", optional: true }, origin, description, notes,
        ] },
        { label: "Consultar resumo financeiro", path: "/dashboard/financeiro", query: dates },
        { label: "Consultar evolução mensal", path: "/dashboard/financeiro/evolucao", query: dates },
    ] },
    { title: "Parcelamentos", operations: [
        { label: "Listar", path: "/parcelamentos" }, byId("/parcelamentos"),
        create("/parcelamentos", [
            contract, category, movement, origin, description,
            { name: "valorTotal", label: "Valor total", type: "number" },
            { name: "quantidadeParcelas", label: "Quantidade de parcelas", type: "number" },
            { name: "dataPrimeiroVencimento", label: "Primeiro vencimento", type: "date" },
        ]),
    ] },
    { title: "Minha conta", operations: [
        { label: "Alterar senha", path: "/conta/senha", method: "PUT", body: [
            password("senhaAtual", "Senha atual"), password("novaSenha", "Nova senha"),
        ] },
    ] },
    { title: "Usuários", operations: [
        { label: "Listar ativos", path: "/usuarios/ativos" }, byId("/usuarios"),
        named("/usuarios/nome"), { label: "Pesquisar por e-mail", path: "/usuarios/email", query: [email] },
        create("/usuarios", [...userFields, password("senha", "Senha inicial")]),
        update("/usuarios", userFields), ...activation("/usuarios"),
    ] },
];
