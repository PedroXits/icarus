import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, TriangleAlert, X } from "lucide-react";
import { limparAccessToken, sessionUser } from "../../services/api";
import { changeAccess, createUser, deleteUser, profileLabels, updateUser, type Profile, type User } from "../../services/userService";

export type UserAction = { mode: "create" } | { mode: "view" | "edit" | "access" | "delete"; user: User };
const dateTime = (date: string) => new Date(date).toLocaleString("pt-BR");

export default function UserDialog({ action, close, saved }: {
    action: UserAction; close: () => void; saved: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const user = "user" in action ? action.user : undefined;
    const self = user?.id === sessionUser()?.usuarioId;
    const [profile, setProfile] = useState<Profile>(user?.perfil ?? "ASSISTENTE");
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const accessLabel = user?.ativo ? "Desativar" : "Reativar";
    const title = { create: "Novo usuário", view: "Detalhes do usuário", edit: "Editar usuário",
        delete: "Excluir usuário?", access: accessLabel + " acesso?" }[action.mode];
    const submitLabel = { create: "Cadastrar usuário", edit: "Salvar alterações", delete: "Excluir usuário",
        access: accessLabel, view: "Fechar" }[action.mode];
    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const data = new FormData(event.currentTarget);
        const fields = { nome: String(data.get("nome") ?? "").trim(), email: String(data.get("email") ?? "").trim(), perfil: profile };
        setError("");
        setBusy(true);
        try {
            switch (action.mode) {
                case "create": await createUser(fields, String(data.get("senha"))); break;
                case "edit":
                    await updateUser(action.user.id, fields);
                    if (self && fields.email.toLowerCase() !== action.user.email.toLowerCase()) {
                        limparAccessToken();
                        return;
                    }
                    break;
                case "access": await changeAccess(action.user); break;
                case "delete": await deleteUser(action.user.id); break;
                default: return;
            }
            saved();
        } catch (cause) {
            setError((cause as Error).message);
            setBusy(false);
        }
    }

    return <dialog ref={dialog} className="client-create-modal user-dialog" aria-labelledby="user-dialog-title"
        onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
        <div className="client-create-header">
            <div><span>USUÁRIOS</span><h2 id="user-dialog-title">{title}</h2></div>
            <button type="button" className="client-create-close" disabled={busy} onClick={close} aria-label="Fechar"><X size={20}/></button>
        </div>
        <form onSubmit={submit}>
            {(action.mode === "create" || action.mode === "edit") && <>
                <div className="client-create-section"><h3>Dados do usuário</h3>
                    <div className="client-create-grid">
                        <div className="client-create-field"><label htmlFor="user-name">Nome</label>
                            <input id="user-name" name="nome" defaultValue={user?.nome} maxLength={120} required /></div>
                        <div className="client-create-field"><label htmlFor="user-email">E-mail</label>
                            <input id="user-email" name="email" type="email" defaultValue={user?.email} maxLength={254} required /></div>
                        {action.mode === "create" && <div className="client-create-field"><label htmlFor="user-password">Senha inicial</label>
                            <div className="user-password-field">
                                <input id="user-password" name="senha" type={showPassword ? "text" : "password"}
                                    autoComplete="new-password" minLength={8} maxLength={64} required placeholder="8 a 64 caracteres" />
                                <button type="button" aria-controls="user-password" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                                    onClick={() => setShowPassword(visible => !visible)}>
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div></div>}
                    </div>
                </div>
                <div className="client-create-section"><h3>Perfil de acesso</h3>
                    <div className="client-create-status-options" role="radiogroup" aria-label="Perfil de acesso">
                        {(["ASSISTENTE", "ADMIN"] as const).map(item => <label key={item} className={item === profile ? "selected" : ""}>
                            <input type="radio" name="perfil" disabled={self} checked={profile === item} onChange={() => setProfile(item)} />
                            {profileLabels[item]}</label>)}
                    </div>
                </div>
            </>}
            {action.mode === "view" && <dl className="client-create-grid user-details">
                {Object.entries({ Nome: action.user.nome, "E-mail": action.user.email, Perfil: profileLabels[action.user.perfil],
                    Situação: action.user.ativo ? "Ativo" : "Inativo", Cadastro: dateTime(action.user.criadoEm),
                    Atualização: dateTime(action.user.atualizadoEm) }).map(([key,value]) =>
                    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
            </dl>}
            {(action.mode === "delete" || action.mode === "access") && <div className="client-delete-content">
                <span className="client-delete-icon"><TriangleAlert /></span><strong>{action.user.nome}</strong>
                <p>{action.mode === "delete" ? "A exclusão desta conta é permanente." : action.user.ativo
                    ? "Este usuário perderá o acesso ao sistema." : "Este usuário poderá acessar o sistema novamente."}</p>
            </div>}
            {error && <p role="alert">{error}</p>}
            <div className="client-create-footer">
                <button type="button" className="client-create-cancel" disabled={busy} onClick={close}>{action.mode === "view" ? "Fechar" : "Cancelar"}</button>
                {action.mode !== "view" && <button className={action.mode === "delete" ? "client-delete-confirm" : "client-create-save"}
                    disabled={busy} type="submit">{submitLabel}</button>}
            </div>
        </form>
    </dialog>;
}
