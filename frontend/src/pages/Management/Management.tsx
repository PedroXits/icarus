import { useState, type ReactNode, type SubmitEvent } from "react";
import { useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import { api } from "../../services/api";
import { sections, type Operation } from "./operations";
import "../Clients/Clients.css";
import "./Management.css";

function labelFor(key: string) {
    const label = key.replace(/([a-z])([A-Z])/g, "$1 $2");
    return label.charAt(0).toUpperCase() + label.slice(1);
}

function showResult(value: unknown): ReactNode {
    if (value == null) return "—";
    if (typeof value === "boolean") return value ? "Sim" : "Não";
    if (Array.isArray(value)) return value.length ? (
        <ol>{value.map((item, index) => <li key={index}>{showResult(item)}</li>)}</ol>
    ) : "Nenhum registro encontrado.";
    if (typeof value === "object") return (
        <dl>{Object.entries(value).map(([key, item]) => (
            <div key={key}><dt>{labelFor(key)}</dt><dd>{showResult(item)}</dd></div>
        ))}</dl>
    );
    return String(value);
}

function OperationForm({ operation, initialId }: { operation: Operation; initialId: string }) {
    const [result, setResult] = useState<unknown>();
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        const value = (name: string) => String(data.get(name) ?? "");
        const path = operation.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(value(name)));
        const query = new URLSearchParams();
        for (const field of operation.query ?? []) {
            if (value(field.name)) query.set(field.name, value(field.name));
        }
        const body = operation.body && Object.fromEntries(operation.body.map((field) => {
            const input = value(field.name);
            return [field.name, input === "" ? null : field.type === "number" ? Number(input) : input];
        }));
        setPending(true);
        setError("");
        setResult(undefined);
        try {
            const response = await api<unknown>("/api" + path + (query.size ? "?" + query : ""), {
                method: operation.method,
                body: body && JSON.stringify(body),
            });
            setResult(response ?? "Operação concluída.");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Falha ao executar a operação.");
        } finally {
            form.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach((input) => {
                input.value = "";
            });
            setPending(false);
        }
    }

    const fields = [...operation.inputs ?? [], ...operation.query ?? [], ...operation.body ?? []];
    return (
        <>
            <form onSubmit={submit} className="management-form">
                {fields.map((field) => (
                    <label key={field.name}>{field.label}
                        {field.options ? (
                            <select name={field.name} required={!field.optional} defaultValue="">
                                <option value="">{field.optional ? "Todos" : "Selecione"}</option>
                                {field.options.map((option) => <option key={option}>{option}</option>)}
                            </select>
                        ) : (
                            <input name={field.name} defaultValue={field.name === "id" ? initialId : undefined} type={field.type ?? "text"} required={!field.optional}
                                autoComplete={field.type === "password" ? (field.name === "senhaAtual" ? "current-password" : "new-password") : undefined}
                                min={field.type === "number" ? (field.name.startsWith("valor") ? 0 : 1) : undefined}
                                step={field.type === "number" ? (field.name.startsWith("valor") ? "0.01" : "1") : undefined} />
                        )}
                    </label>
                ))}
                <button type="submit" disabled={pending}>{pending ? "Aguarde…" : operation.label}</button>
            </form>
            {error && <p role="alert">{error}</p>}
            {result !== undefined && <section aria-label="Resultado" aria-live="polite" className="management-result">{showResult(result)}</section>}
        </>
    );
}

export default function Management() {
    const [params, setParams] = useSearchParams();
    const sectionIndex = Math.max(0, sections.findIndex((section) => section.title === params.get("area")));
    const current = sections[sectionIndex];
    const operationIndex = Math.max(0, current.operations.findIndex((operation) => operation.label === params.get("operacao")));
    return (
        <div className="clients-layout">
            <Sidebar />
            <main className="clients-main">
                <Header title="Gestão" subtitle="Consultas e operações do escritório." />
                <section className="clients-content">
                    <div className="management-panel">
                        <div className="management-form">
                            <label>Área
                                <select value={sectionIndex} onChange={(event) => {
                                    setParams({ area: sections[Number(event.target.value)].title });
                                }}>
                                    {sections.map((section, index) => <option key={section.title} value={index}>{section.title}</option>)}
                                </select>
                            </label>
                            <label>Operação
                                <select value={operationIndex} onChange={(event) => setParams({
                                    area: current.title,
                                    operacao: current.operations[Number(event.target.value)].label,
                                })}>
                                    {current.operations.map((operation, index) => <option key={operation.label} value={index}>{operation.label}</option>)}
                                </select>
                            </label>
                        </div>
                        <OperationForm key={params.toString()} operation={current.operations[operationIndex]} initialId={params.get("id") ?? ""} />
                    </div>
                </section>
            </main>
        </div>
    );
}
