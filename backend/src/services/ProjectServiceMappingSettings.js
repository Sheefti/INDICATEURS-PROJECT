import ProjectDAO from "../DAO/ProjectDAO.js";
import ProjectDAOMappingSettings from "../DAO/ProjectDAOMappingSettings.js";
import ProjectResponseMapper from "../mappers/ProjectResponseMapper.js";
import AuditLogService from "./AuditLogService.js";
import { DONE_COLUMN_ID, WORKFLOW_STAGES, DEFAULT_WORKFLOW_COLUMN_ORDER } from "../constants/WorkflowConstants.js";
import { createWorkflow } from "./WorkflowResolver.js";

// Ordonne les identifiants des colonnes afin de valider les bornes du Cycle Time selon le workflow sauvegardé.
function getOrderedMappingColumnIds(columnLabels) {
    return createWorkflow(columnLabels).codes;
}

// Vérifie que les colonnes possèdent un identifiant, un libellé et une position uniques.
function validateMappingColumns(columnLabels) {
    if (!Array.isArray(columnLabels) || columnLabels.length === 0) {
        throw new Error("La configuration des colonnes est obligatoire");
    }

    const columnIds = new Set();
    const columnPositions = new Set();
    columnLabels.forEach((column) => {
        const columnId = String(column?.id ?? "").trim();
        const columnLabel = String(column?.label ?? "").trim();
        const columnPosition = Number(column?.position);
        if (!columnId) {
            throw new Error("Chaque colonne doit posséder un identifiant");
        }

        if (!columnLabel) {
            throw new Error(`La colonne ${columnId} doit posséder un libellé`);
        }

        if (!Number.isInteger(columnPosition) || columnPosition < 0) {
            throw new Error(`La position de la colonne ${columnId} est invalide`);
        }

        if (columnIds.has(columnId)) {
            throw new Error(`La colonne ${columnId} est définie plusieurs fois`);
        }

        if (columnPositions.has(columnPosition)) {
            throw new Error(`La position ${columnPosition} est utilisée par plusieurs colonnes`);
        }

        columnIds.add(columnId);
        columnPositions.add(columnPosition);
    });

    const orderedPositions = [...columnPositions].sort((positionA, positionB) => positionA - positionB);
    const hasInvalidPositionSequence = orderedPositions.some((position, index) => position !== index);
    if (hasInvalidPositionSequence) {
        throw new Error("Les positions des colonnes doivent être consécutives à partir de 0");
    }

    validateColumnHierarchy(columnLabels);
}

// Vérifie les sous-catégories : parent existant, un seul niveau, et sous-catégories placées juste après leur parent.
function validateColumnHierarchy(columnLabels) {
    const workflow = createWorkflow(columnLabels);
    workflow.columns.forEach((column) => {
        if (!column.parentCode) {return;}
        if (column.parentCode === column.code) {
            throw new Error(`La colonne ${column.code} ne peut pas être sa propre colonne parente`);
        }

        const parentColumn = workflow.getColumn(column.parentCode);
        if (!parentColumn) {
            throw new Error(`La colonne ${column.code} référence une colonne parente inexistante (${column.parentCode})`);
        }

        if (parentColumn.parentCode) {
            throw new Error(`La colonne ${column.code} ne peut pas être rattachée à ${column.parentCode}, qui est déjà une sous-catégorie`);
        }

        // Une étape de référence ne peut devenir sous-catégorie que de l'étape qui la précède (ex. 1.1 sous 1) :
        // sinon ses métriques historiques seraient rattachées à une autre étape.
        const referenceRank = DEFAULT_WORKFLOW_COLUMN_ORDER.indexOf(column.code);
        if (referenceRank !== -1 && DEFAULT_WORKFLOW_COLUMN_ORDER[referenceRank - 1] !== column.parentCode) {
            throw new Error(`L'étape ${column.code} ne peut pas être une sous-catégorie de ${column.parentCode}`);
        }
    });

    // Une colonne racine suivie de ses sous-catégories forme un bloc continu dans l'ordre du workflow.
    let currentParentCode = null;
    const closedParentCodes = new Set();
    workflow.columns.forEach((column) => {
        if (!column.parentCode) {
            if (currentParentCode) {closedParentCodes.add(currentParentCode);}
            currentParentCode = column.code;
            return;
        }

        if (column.parentCode !== currentParentCode || closedParentCodes.has(column.parentCode)) {
            throw new Error(`La sous-catégorie ${column.code} doit être placée juste après sa colonne parente ${column.parentCode} ou ses autres sous-catégories`);
        }
    });
}

// Vérifie que chaque statut possède un code et référence une colonne existante qui n'est pas divisée.
function validateMappingStatuses(enumStatus, columnLabels) {
    if (!Array.isArray(enumStatus)) {
        throw new Error("La configuration des statuts doit être une liste");
    }

    const workflow = createWorkflow(columnLabels);
    const statusCodes = new Set();
    enumStatus.forEach((status) => {
        const statusCode = String(status?.code ?? "").trim();
        const columnId = String(status?.etat ?? "").trim();
        const enumTime = Number(status?.enumTime ?? 0);
        if (!statusCode) {
            throw new Error("Chaque statut doit posséder un code");
        }

        if (!Number.isInteger(enumTime) || enumTime < 0) {
            throw new Error(`La valeur enumTime du statut ${statusCode} est invalide`);
        }

        if (!workflow.hasColumn(columnId)) {
            throw new Error(`Le statut ${statusCode} référence une colonne inexistante`);
        }

        // Une colonne divisée devient une catégorie : ses statuts doivent être rangés dans ses sous-catégories.
        if (workflow.hasChildren(columnId)) {
            throw new Error(`Le statut ${statusCode} doit être rattaché à une sous-catégorie de la colonne ${columnId}, qui est divisée`);
        }

        if (statusCodes.has(statusCode)) {
            throw new Error(`Le statut ${statusCode} est défini plusieurs fois`);
        }

        statusCodes.add(statusCode);
    });
}

// Vérifie que les bornes existent, respectent l'ordre du workflow et n'utilisent pas l'étape terminale.
function validateCycleTimeBounds(columnLabels, cycleTimeStart, cycleTimeEnd) {
    if (!cycleTimeStart || !cycleTimeEnd) {
        throw new Error("Les deux bornes du Cycle Time sont obligatoires");
    }

    const workflow = createWorkflow(columnLabels);
    const normalizedCycleTimeStart = String(cycleTimeStart).trim();
    const normalizedCycleTimeEnd = String(cycleTimeEnd).trim();
    if (workflow.isInStage(normalizedCycleTimeStart, DONE_COLUMN_ID) || workflow.isInStage(normalizedCycleTimeEnd, DONE_COLUMN_ID)) {
        throw new Error("La colonne Terminée ne peut pas être utilisée dans le Cycle Time");
    }

    const orderedColumnIds = getOrderedMappingColumnIds(columnLabels);
    const startIndex = orderedColumnIds.indexOf(normalizedCycleTimeStart);
    const endIndex = orderedColumnIds.indexOf(normalizedCycleTimeEnd);
    if (startIndex === -1 || endIndex === -1) {
        throw new Error("Les bornes du Cycle Time doivent correspondre à des colonnes existantes");
    }

    if (startIndex > endIndex) {
        throw new Error("La borne de début du Cycle Time doit précéder la borne de fin");
    }
}

// Vérifie que la fin du sprint se situe après le début du développement : toute colonne placée après la colonne
// En cours (ses sous-catégories 1.1, 1.2... comprises), ou à partir de la première colonne d'une étape suivante.
function validateStopSprint(columnLabels, stopSprint) {
    if (!stopSprint) {
        throw new Error("La colonne de fin du sprint est obligatoire");
    }

    const workflow = createWorkflow(columnLabels);
    const orderedColumnIds = workflow.codes;
    const developmentIndex = orderedColumnIds.indexOf(WORKFLOW_STAGES.EN_COURS);
    const firstEligibleIndex = developmentIndex !== -1
        ? developmentIndex + 1
        : orderedColumnIds.findIndex((columnId) => workflow.isStageAfter(columnId, WORKFLOW_STAGES.EN_COURS));
    const eligibleColumnIds = firstEligibleIndex === -1 ? [] : orderedColumnIds.slice(firstEligibleIndex);
    if (!eligibleColumnIds.includes(String(stopSprint).trim())) {
        throw new Error("La fin du sprint doit correspondre à une colonne autorisée du workflow");
    }
}

// Vérifie la structure des colonnes d'un projet importé ou créé, avec les mêmes règles que l'écran de mapping.
export function validateImportedMapping(columnLabels, enumStatus) {
    if (!Array.isArray(columnLabels) || columnLabels.length === 0) {return;}
    validateMappingColumns(columnLabels);
    const workflow = createWorkflow(columnLabels);
    (Array.isArray(enumStatus) ? enumStatus : []).forEach((status) => {
        const columnId = String(status?.etat ?? "").trim();
        if (workflow.hasChildren(columnId)) {
            throw new Error(`Le statut ${status.code} doit être rattaché à une sous-catégorie de la colonne ${columnId}, qui est divisée`);
        }
    });
}

// Normalise la configuration du mapping après sa validation afin de garantir un format stable au DAO.
function normalizeMappingSettings(mappingSettings) {
    const workflow = createWorkflow(mappingSettings.columnLabels);
    return {
        enumStatus: mappingSettings.enumStatus.map((status) => {
            const columnId = String(status.etat).trim();
            return {
                code: String(status.code).trim(),
                etat: columnId,
                enumTime: Number(status.enumTime ?? 0),
                ignoreDebit: workflow.isInStage(columnId, DONE_COLUMN_ID) ? Boolean(status.ignoreDebit) : false
            };
        }),
        withDivisionDEV: Boolean(mappingSettings.withDivisionDEV),
        columnLabels: mappingSettings.columnLabels.map((column) => ({
            id: String(column.id).trim(),
            label: String(column.label).trim(),
            position: Number(column.position),
            parentCode: String(column.parentCode ?? "").trim() || null
        })).sort((columnA, columnB) => columnA.position - columnB.position),
        cycleTimeStart: String(mappingSettings.cycleTimeStart).trim(),
        cycleTimeEnd: String(mappingSettings.cycleTimeEnd).trim(),
        stopSprint: String(mappingSettings.stopSprint).trim()
    };
}

class ProjectServiceMappingSettings {
    // Valide, normalise puis sauvegarde la configuration complète du mapping et du Cycle Time.
    async updateMappingSettings(projectKey, mappingSettings) {
        if (!projectKey) {
            throw new Error("La clé du projet est obligatoire");
        }

        if (!mappingSettings || typeof mappingSettings !== "object") {
            throw new Error("La configuration du mapping est obligatoire");
        }

        if (typeof mappingSettings.withDivisionDEV !== "boolean") {
            throw new Error("La configuration de la division DEV doit être un booléen");
        }

        validateMappingColumns(mappingSettings.columnLabels);
        validateMappingStatuses(mappingSettings.enumStatus, mappingSettings.columnLabels);
        validateCycleTimeBounds(mappingSettings.columnLabels, mappingSettings.cycleTimeStart, mappingSettings.cycleTimeEnd);
        validateStopSprint(mappingSettings.columnLabels, mappingSettings.stopSprint);
        const normalizedMappingSettings = normalizeMappingSettings(mappingSettings);
        const projectId = ProjectDAOMappingSettings.updateMappingSettings(projectKey, normalizedMappingSettings);
        if (!projectId) {return null;}
        const updatedProject = ProjectDAO.findByKey(projectKey);
        if (!updatedProject) {return null;}
        AuditLogService.log("PROJECT_MAPPING_UPDATE", projectKey);
        return ProjectResponseMapper.map(updatedProject);
    }
}

export default new ProjectServiceMappingSettings();