export function formatCpf(value: string) {
    return value.replace(/\D/g, "").slice(0, 11)
        .replace(/^(\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
        .replace(/(\.\d{3})(\d{1,2})$/, "$1-$2");
}

export function formatPhone(value: string) {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "";
    const hasCountryCode = value.startsWith("+55") ||
        (digits.startsWith("55") && (digits.length === 12 || digits.length === 13));
    if (value.startsWith("+") && !hasCountryCode) return value;
    const national = hasCountryCode ? digits.slice(2) : digits;
    if (national.length > 11) return value;
    const prefix = hasCountryCode ? "+55 " : "";
    if (!national.length) return "+55";
    if (national.length <= 2) return prefix + "(" + national;
    const local = national.slice(2);
    const split = local.length > 8 ? 5 : 4;
    const number = local.length > split ? local.slice(0, split) + "-" + local.slice(split) : local;
    return prefix + "(" + national.slice(0, 2) + ") " + number;
}
