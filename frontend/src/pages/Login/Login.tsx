import { useNavigate } from "react-router-dom";
import { login } from "../../services/authService";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { Mail, LockKeyhole, Eye, EyeOff, ShieldCheck } from "lucide-react";

import logoIcarus from "../../assets/images/logo-icarus.png";

import "./Login.css";

export default function Login() {
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [lembrar, setLembrar] = useState(false);
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [emailError, setEmailError] = useState("");
    const [senhaError, setSenhaError] = useState("");

    const navigate = useNavigate();
    const [pending, setPending] = useState(false);
    const [loginError, setLoginError] = useState("");

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

        const novoEmailError = !email.trim()
            ? "Digite seu e-mail."
            : !emailValido
                ? "Digite um e-mail válido."
                : "";

        const novaSenhaError = !senha.trim() ? "Digite sua senha." : "";

        setEmailError(novoEmailError);
        setSenhaError(novaSenhaError);

        if (novoEmailError || novaSenhaError) {
            return;
        }

        if (pending) return;
        setPending(true);
        setLoginError("");
        try {
            await login(email.trim(), senha, lembrar);
            navigate("/dashboard", { replace: true });
        } catch (error) {
            setLoginError(error instanceof Error ? error.message : "Falha ao entrar.");
        } finally {
            setPending(false);
        }
    }

    return (
        <main className="login-page">

            {/* lado esquerdo (logo) */}
            <section className="login-brand">
                <div className="login-brand-content">
                    <img
                        src={logoIcarus}
                        alt="Icarus Gestão Jurídica"
                        className="login-logo"
                    />

                    <span className="login-brand-divider" />

                    <span className="login-brand-office">SSB ADVOCACIA</span>
                </div>
            </section>

            {/* lado direito - formulário */}
            <section className="login-content">
                <div className="login-form-container">
                    <span className="login-eyebrow">BEM-VINDO AO ICARUS</span>

                    <h1>Acesse sua conta</h1>

                    <p className="login-description">
                        Entre para continuar gerenciando os clientes, casos e financeiro
                        do escritório.
                    </p>

                    <form noValidate onSubmit={handleSubmit}>
                        {/* e-mail */}
                        <div className="login-field">
                            <label htmlFor="login-email">E-mail</label>

                            <div
                                className={`login-input-group ${emailError ? "has-error" : ""}`}
                            >
                                <Mail size={20} aria-hidden="true" />

                                <input
                                    id="login-email"
                                    type="email"
                                    placeholder="seuemail@escritorio.com"
                                    value={email}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        setEmail(value);

                                        if (emailError) {
                                            const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                                                value.trim()
                                            );

                                            setEmailError(
                                                !value.trim()
                                                    ? "Digite seu e-mail."
                                                    : emailValido
                                                        ? ""
                                                        : "Digite um e-mail válido."
                                            );
                                        }
                                    }}
                                    autoComplete="username"
                                    required
                                    aria-invalid={Boolean(emailError)}
                                    aria-describedby={
                                        emailError ? "login-email-error" : undefined
                                    }
                                />
                            </div>

                            {emailError && (
                                <p
                                    className="login-field-error"
                                    id="login-email-error"
                                    role="alert"
                                >
                                    {emailError}
                                </p>
                            )}
                        </div>

                        {/* senha */}
                        <div className="login-field">
                            <label htmlFor="login-password">Senha</label>

                            <div
                                className={`login-input-group ${senhaError ? "has-error" : ""}`}
                            >
                                <LockKeyhole size={20} aria-hidden="true" />

                                <input
                                    id="login-password"
                                    type={mostrarSenha ? "text" : "password"}
                                    placeholder="Digite sua senha"
                                    value={senha}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        setSenha(value);

                                        if (senhaError && value.trim()) {
                                            setSenhaError("");
                                        }
                                    }}
                                    autoComplete="current-password"
                                    required
                                    aria-invalid={Boolean(senhaError)}
                                    aria-describedby={
                                        senhaError ? "login-password-error" : undefined
                                    }
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setMostrarSenha(!mostrarSenha)}
                                    aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                                >
                                    {mostrarSenha ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>

                            {senhaError && (
                                <p
                                    className="login-field-error"
                                    id="login-password-error"
                                    role="alert"
                                >
                                    {senhaError}
                                </p>
                            )}
                        </div>

                        {/* opções do login */}
                        <div className="login-options">
                            <label className="remember-me">
                                <input
                                    type="checkbox"
                                    checked={lembrar}
                                    onChange={(event) => setLembrar(event.target.checked)}
                                />
                                <span>Lembrar de mim</span>
                            </label>

                            <button type="button" className="forgot-password">
                                Esqueceu a senha?
                            </button>
                        </div>

                        {/* botão de entrar */}
                        {loginError && <p className="login-field-error" role="alert">{loginError}</p>}
                        <button type="submit" className="login-button" disabled={pending}>
                            {pending ? "Entrando…" : "Entrar"}
                        </button>
                    </form>

                    {/* informações de acesso */}
                    <div className="login-security-area">
                        <p className="login-security-note">
                            <ShieldCheck size={18} aria-hidden="true" />
                            <span>Acesso restrito a usuários autorizados.</span>
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}