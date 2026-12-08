import { DEFAULT_WORKFLOW_COLUMN_ORDER } from "../constants/WorkflowConstants.js";

// Point d'entrée unique pour lire la structure du workflow d'un projet.
// Aucune logique ne doit déduire la hiérarchie du code d'une colonne (ex. "3.2") :
// la colonne parente est toujours lue dans parentCode.

const workflowCache = new WeakMap();

// Normalise un code de colonne afin de comparer des valeurs venant de la base, du JSON ou de Jira.
export function normalizeColumnCode(value) {
    if (value === undefined || value === null) {return "";}
    return String(value).trim();
}

// Construit la liste ordonnée des colonnes ; sans configuration, retourne le workflow historique à plat.
function buildOrderedColumns(columnLabels) {
    if (!Array.isArray(columnLabels) || columnLabels.length === 0) {
        return DEFAULT_WORKFLOW_COLUMN_ORDER.map((code, position) => ({code, label: "", position, parentCode: null}));
    }

    return columnLabels
        .filter((column) => normalizeColumnCode(column?.id ?? column?.code) !== "")
        .map((column) => ({
            code: normalizeColumnCode(column.id ?? column.code),
            label: String(column.label ?? ""),
            position: Number(column.position ?? 0),
            parentCode: normalizeColumnCode(column.parentCode ?? column.parent_code) || null
        }))
        .sort((columnA, columnB) => columnA.position - columnB.position);
}

// Crée un objet de lecture du workflow (ordre, étapes, sous-catégories) à partir des colonnes configurées.
export function createWorkflow(columnLabels) {
    const columns = buildOrderedColumns(columnLabels);
    const columnByCode = new Map(columns.map((column) => [column.code, column]));
    const childrenByCode = new Map();
    columns.forEach((column) => {
        if (!column.parentCode) {return;}
        if (!childrenByCode.has(column.parentCode)) {childrenByCode.set(column.parentCode, []);}
        childrenByCode.get(column.parentCode).push(column.code);
    });

    // Retourne l'étape (colonne racine) d'une colonne ; un code inconnu est considéré comme sa propre étape.
    const getStage = (code) => {
        const normalizedCode = normalizeColumnCode(code);
        return columnByCode.get(normalizedCode)?.parentCode ?? normalizedCode;
    };

    // Rang d'étape dans l'ordre de référence : une sous-catégorie prend le rang de sa colonne parente.
    // Une colonne racine hors référence garde -1, comme avant : elle n'est alors comparable à rien.
    const getStageRank = (code) => DEFAULT_WORKFLOW_COLUMN_ORDER.indexOf(getStage(code));
    const compareStageRank = (code, stage, predicate) => {
        const rank = getStageRank(code);
        const stageRank = DEFAULT_WORKFLOW_COLUMN_ORDER.indexOf(normalizeColumnCode(stage));
        return rank !== -1 && stageRank !== -1 && predicate(rank, stageRank);
    };

    const getChildren = (code) => [...(childrenByCode.get(normalizeColumnCode(code)) ?? [])];

    return {
        columns,
        codes: columns.map((column) => column.code),
        hasColumn: (code) => columnByCode.has(normalizeColumnCode(code)),
        getColumn: (code) => columnByCode.get(normalizeColumnCode(code)) ?? null,
        getStage,
        getChildren,
        hasChildren: (code) => getChildren(code).length > 0,
        // Colonne et ses sous-catégories, dans l'ordre du workflow.
        getSubtreeCodes: (code) => [normalizeColumnCode(code), ...getChildren(code)],
        // Toutes les colonnes rattachées à une étape (la racine et ses sous-catégories).
        // Si le code de l'étape est lui-même devenu une sous-catégorie (ex. 1.1 rangée sous 1), l'étape n'existe plus
        // dans ce workflow : la liste est vide, ce qui évite de compter ce temps une seconde fois.
        getStageCodes: (stage) => {
            const normalizedStage = normalizeColumnCode(stage);
            if (columnByCode.get(normalizedStage)?.parentCode) {return [];}
            return [normalizedStage, ...getChildren(normalizedStage)];
        },
        getRootCodes: () => columns.filter((column) => !column.parentCode).map((column) => column.code),
        getStageRank,
        isInStage: (code, stage) => getStage(code) === normalizeColumnCode(stage),
        isStageAtOrAfter: (code, stage) => compareStageRank(code, stage, (rank, stageRank) => rank >= stageRank),
        isStageAfter: (code, stage) => compareStageRank(code, stage, (rank, stageRank) => rank > stageRank),
        isStageAtOrBefore: (code, stage) => compareStageRank(code, stage, (rank, stageRank) => rank <= stageRank),
        isStageBefore: (code, stage) => compareStageRank(code, stage, (rank, stageRank) => rank < stageRank)
    };
}

// Retourne le workflow d'un projet en le mémorisant, le même projet étant relu pour chaque ticket.
export function getProjectWorkflow(project) {
    if (!project || typeof project !== "object") {return createWorkflow(undefined);}
    const cached = workflowCache.get(project);
    if (cached && cached.source === project.columnLabels) {return cached.workflow;}
    const workflow = createWorkflow(project.columnLabels);
    workflowCache.set(project, {source: project.columnLabels, workflow});
    return workflow;
}

// Conserve l'ancienne API : codes des colonnes dans l'ordre du workflow.
export function getOrderedColumnCodes(columnLabels) {
    return createWorkflow(columnLabels).codes;
}
