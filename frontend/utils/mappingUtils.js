export const UNMAPPED_COLUMN_ID = "unmapped";
export const DONE_COLUMN_ID = "5";
export const DEV_COLUMN_PREFIX = "1.";

// Construit un identifiant technique stable pour permettre à React et dnd-kit de suivre un statut entre les rendus.
export function buildMappingStateId(statusCode, columnId) {
    return `status-${encodeURIComponent(String(statusCode))}-${encodeURIComponent(String(columnId))}`;
}

// Construit un identifiant technique stable pour un statut Jira qui n'est associé à aucune colonne.
export function buildUnmappedStateId(statusCode) {
    return `unmapped-${encodeURIComponent(String(statusCode))}`;
}

// Construit une représentation métier stable des colonnes afin de détecter les modifications du mapping.
export function getMappingSignature(columnsToCompare = []) {
    return columnsToCompare.map((column) => ({
        id: column.id,
        label: column.label,
        states: column.states.filter(Boolean).map((state) => ({code: state.label, enumTime: state.enumTime ?? null, ignoreDebit: column.id === DONE_COLUMN_ID ? Boolean(state.ignoreDebit) : false}))
    }));
}

// Retrouve la colonne contenant le statut identifié par stateId.
export function findColumnByStateId(columns = [], stateId) {
    return columns.find((column) => column.states.filter(Boolean).some((state) => state.id === stateId));
}


// Retrouve la colonne ciblée par le drag, que la cible soit une colonne ou l'un de ses statuts.
export function findTargetColumn(columns = [], targetId) {
    const normalizedTargetId = String(targetId);
    if (normalizedTargetId.startsWith("column-")) {
        return columns.find((column) => `column-${column.id}` === normalizedTargetId);
    }
    return findColumnByStateId(columns, targetId);
}

// Déplace un statut entre deux colonnes et l'insère avant ou après le statut survolé.
export function moveStateBetweenColumns(columns, activeId, overId, insertAfter = false) {
    const sourceColumn = findColumnByStateId(columns, activeId);
    const targetColumn = findTargetColumn(columns, overId);

    // Aucun déplacement n'est possible si la source ou la destination est introuvable.
    if (!sourceColumn || !targetColumn) {return columns;}
    // Le réordonnancement dans une même colonne est géré séparément par MappingBoard.
    if (sourceColumn.id === targetColumn.id) {return columns;}

    // Clone les colonnes afin de conserver une mise à jour immuable de l'état React.
    const nextColumns = structuredClone(columns);
    const source = nextColumns.find(column => column.id === sourceColumn.id);
    const target = nextColumns.find(column => column.id === targetColumn.id);
    if (!source || !target) {return columns;}
    const sourceIndex = source.states.findIndex(state => state?.id === activeId);
    if (sourceIndex < 0) {return columns;}
    // Retire le statut de sa colonne d'origine avant de l'insérer dans la destination.
    const [movedState] = source.states.splice(sourceIndex, 1);
    if (!movedState) {return columns;}
    // Un dépôt sur la zone générale d'une colonne ajoute le statut en dernière position.
    if (String(overId).startsWith("column-")) {
        target.states.push(movedState);
    } else {
        const targetIndex = target.states.findIndex(state => state?.id === overId);
        // Ajoute le statut en fin de colonne si la cible précise n'est plus disponible.
        if (targetIndex === -1) {
            target.states.push(movedState);
        } else {
            // La position du pointeur détermine si l'insertion se fait avant ou après le statut survolé.
            const insertionIndex = targetIndex + (insertAfter ? 1 : 0);
            target.states.splice(insertionIndex, 0, movedState);
        }
    }

    return nextColumns;
}

// Transforme les colonnes métier du board en liste de statuts conforme au payload attendu par l'API.
export function buildEnumStatus(columns = []) {
    return columns.flatMap((column) =>
        column.states.filter(Boolean).map((state) => ({
            code: state.label,
            etat: column.id,
            enumTime: state.enumTime ?? 0,
            ignoreDebit: column.id === DONE_COLUMN_ID ? Boolean(state.ignoreDebit) : false
        }))
    );
}

// Extrait, normalise, déduplique et trie les statuts Jira signalés comme non mappés dans les tickets.
export function getUnmappedJiraStatuses(tickets = []) {
    const statuses = new Set();
    tickets.forEach((ticket) => {
        const mappingErrors = Array.isArray(ticket?.errorMappingStatus) ? ticket.errorMappingStatus: [];
        mappingErrors.forEach((status) => {
            const normalizedStatus = String(status ?? "").trim();
            if (normalizedStatus) {
                statuses.add(normalizedStatus);
            }
        });
    });
    return [...statuses].sort((statusA, statusB) => statusA.localeCompare(statusB, "fr"));
}

// Transforme un statut sauvegardé en état exploitable par le board.
function buildBoardState(status, columnId) {
    return {
        id: buildMappingStateId(status.code, columnId),
        label: status.code,
        enumTime: status.enumTime,
        ignoreDebit:
            columnId === DONE_COLUMN_ID
                ? Boolean(status.ignoreDebit)
                : false
    };
}

// Construit une colonne du board à partir de sa configuration et des statuts sauvegardés du projet.
function buildBoardColumn({id, label, position, enumStatus}) {
    const columnId = String(id);
    return {
        id: columnId,
        label,
        position,
        states: enumStatus.filter((status) => String(status.etat) === columnId).map((status) => buildBoardState(status, columnId))
    };
}

// Construit l'état initial complet du board à partir du projet, des colonnes configurées et des statuts Jira non mappés.
export function buildInitialMappingColumns(project, etats, unmappedStatuses = []) {
    const enumStatus = Array.isArray(project?.enumStatus) ? project.enumStatus : [];
    const savedColumns = Array.isArray(project?.columnLabels) ? project.columnLabels : [];
    const savedColumnById = new Map(savedColumns.map((column) => [String(column.id), column]));
    const defaultColumnIds = new Set(etats.map((etat) => String(etat.code)));
    const defaultColumns = etats.map((etat, index) => {
        const columnId = String(etat.code);
        const savedColumn = savedColumnById.get(columnId);
        return buildBoardColumn({
            id: columnId,
            label: savedColumn?.label ?? etat.label,
            position: savedColumn?.position ?? index,
            enumStatus
        });
    });

    const dynamicColumns = savedColumns.filter((column) => {
        const columnId = String(column.id);
        return (columnId !== UNMAPPED_COLUMN_ID && !defaultColumnIds.has(columnId));
    }).map((column) => buildBoardColumn({id: column.id, label: column.label ?? "", position: column.position ?? defaultColumns.length, enumStatus}));

    const unmappedColumn = {
        id: UNMAPPED_COLUMN_ID,
        label: "États Jira non mappés",
        technical: true,
        states: unmappedStatuses.map((statusCode) => ({
            id: buildUnmappedStateId(statusCode),
            label: statusCode,
            enumTime: 0,
            ignoreDebit: false
        }))
    };

    const businessColumns = [...defaultColumns, ...dynamicColumns].sort((columnA, columnB) => columnA.position - columnB.position).map(({position, ...column}) => column);
    return [unmappedColumn, ...businessColumns];
}