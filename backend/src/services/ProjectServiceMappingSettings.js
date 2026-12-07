import ProjectDAO from "../DAO/ProjectDAO.js";
import ProjectDAOMappingSettings from "../DAO/ProjectDAOMappingSettings.js";
import ProjectResponseMapper from "../mappers/ProjectResponseMapper.js";
import AuditLogService from "./AuditLogService.js";
import { DONE_COLUMN_ID } from "../constants/WorkflowConstants.js";

// Ordonne les identifiants des colonnes afin de valider les bornes du Cycle Time selon le workflow sauvegardé.
function getOrderedMappingColumnIds(columnLabels) {
    return [...columnLabels].sort((columnA, columnB) => Number(columnA.position) - Number(columnB.position)).map((column) => String(column.id).trim());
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
}

// Vérifie que chaque statut possède un code et référence une colonne existante.
function validateMappingStatuses(enumStatus, columnLabels) {
    if (!Array.isArray(enumStatus)) {
        throw new Error("La configuration des statuts doit être une liste");
    }

    const columnIds = new Set(columnLabels.map((column) => String(column.id).trim()));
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

        if (!columnIds.has(columnId)) {
            throw new Error(`Le statut ${statusCode} référence une colonne inexistante`);
        }

        if (statusCodes.has(statusCode)) {
            throw new Error(`Le statut ${statusCode} est défini plusieurs fois`);
        }

        statusCodes.add(statusCode);
    });
}

// Vérifie que les bornes existent, respectent l'ordre du workflow et n'utilisent pas la colonne terminale.
function validateCycleTimeBounds(columnLabels, cycleTimeStart, cycleTimeEnd) {
    if (!cycleTimeStart || !cycleTimeEnd) {
        throw new Error("Les deux bornes du Cycle Time sont obligatoires");
    }

    const normalizedCycleTimeStart = String(cycleTimeStart).trim();
    const normalizedCycleTimeEnd = String(cycleTimeEnd).trim();
    if (normalizedCycleTimeStart === DONE_COLUMN_ID || normalizedCycleTimeEnd === DONE_COLUMN_ID) {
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

// Vérifie que la fin du sprint correspond à une colonne autorisée à partir de la première étape 1.x.
function validateStopSprint(columnLabels, stopSprint) {
    if (!stopSprint) {
        throw new Error("La colonne de fin du sprint est obligatoire");
    }

    const normalizedStopSprint = String(stopSprint).trim();
    const orderedColumnIds = getOrderedMappingColumnIds(columnLabels);
    const firstEligibleIndex = orderedColumnIds.findIndex((columnId) => columnId.startsWith("1.") || ["2", "3", "4", "5"].includes(columnId));
    const eligibleColumnIds = firstEligibleIndex === -1 ? [] : orderedColumnIds.slice(firstEligibleIndex);
    if (!eligibleColumnIds.includes(normalizedStopSprint)) {
        throw new Error("La fin du sprint doit correspondre à une colonne autorisée du workflow");
    }
}

// Normalise la configuration du mapping après sa validation afin de garantir un format stable au DAO.
function normalizeMappingSettings(mappingSettings) {
    return {
        enumStatus: mappingSettings.enumStatus.map((status) => {
            const columnId = String(status.etat).trim();
            return {
                code: String(status.code).trim(),
                etat: columnId,
                enumTime: Number(status.enumTime ?? 0),
                ignoreDebit: columnId === DONE_COLUMN_ID ? Boolean(status.ignoreDebit) : false
            };
        }),
        withDivisionDEV: Boolean(mappingSettings.withDivisionDEV),
        columnLabels: mappingSettings.columnLabels.map((column) => ({
            id: String(column.id).trim(),
            label: String(column.label).trim(),
            position: Number(column.position)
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