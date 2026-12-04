const reais = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function displayAmount(value: number) {
    return reais.format(value);
}

export function maskAmount(input: string, previous: string) {
    const cents = input.replace(/\D/g, "").replace(/^0+/, "");
    if (!cents) return "";
    if (cents.length > 12) return previous;
    return displayAmount(Number(cents) / 100);
}

export function amountForApi(input: string) {
    return Number(input.replace(/\./g, "").replace(",", "."));
}

export function maskDate(input: string) {
    const local = input.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
    return local.replace(/\D/g, "").slice(0, 8)
        .replace(/^(\d{2})(\d)/, "$1/$2")
        .replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");
}

export function dateForApi(input: string) {
    const [day, month, year] = input.split("/");
    return year + "-" + month + "-" + day;
}

export function invalidDate(input: string) {
    if (input.length !== 10) return false;
    const iso = dateForApi(input);
    const date = new Date(iso + "T00:00:00Z");
    return !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso;
}
