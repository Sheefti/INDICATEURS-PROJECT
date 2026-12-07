function formatFiltreSupp(filtre) {
    if (!filtre) return "";
    let temp = filtre.trim();
    const forbidden = /ORDER\s+BY|;|--|\/\*|\*\//i;
    if (forbidden.test(temp)) {
        throw new Error("Filtre contains forbidden SQL keywords or characters.");
    }

    if (/^and\s+/i.test(temp)) {
        temp = temp.replace(/^and\s+/i, 'AND (');
    } else {
        temp = 'AND (' + temp;
    }

    temp += ')';
    return temp;
}

export { formatFiltreSupp };