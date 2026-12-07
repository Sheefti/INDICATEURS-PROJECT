import RatingIndicatorDAO from "../DAO/RatingIndicatorDAO.js";

const ALLOWED_TYPES = ["USERS", "TEAM"];
const MAX_RATING_ENTRY_DECIMAL_PLACES = 2;
const RATING_ENTRY_DECIMAL_FACTOR = 10 ** MAX_RATING_ENTRY_DECIMAL_PLACES;

class RatingIndicatorService {

    normalizeText(value) {
        return String(value).trim().replace(/\s+/g, " ").toLocaleLowerCase("fr-FR");
    }

    validatePositiveId(value, fieldLabel) {
        const parsedValue = Number(value);
        if (!Number.isSafeInteger(parsedValue) || parsedValue <= 0) {
            throw this.createError(`${fieldLabel} est invalide`, 400);
        }
        return parsedValue;
    }

    validateTitle(title) {
        if (typeof title !== "string" || title.trim() === "") {
            throw this.createError("Le titre de l'indicateur est obligatoire", 400);
        }

        const cleanedTitle = title.trim().replace(/\s+/g, " ");
        if (cleanedTitle.length > 255) {
            throw this.createError("Le titre de l'indicateur ne peut pas dépasser 255 caractères", 400);
        }

        return {title: cleanedTitle, normalizedTitle: this.normalizeText(cleanedTitle)};
    }

    validateType(type) {
        if (!ALLOWED_TYPES.includes(type)) {
            throw this.createError("Le type doit être USERS ou TEAM", 400);
        }
        return type;
    }

    validateEntryDate(entryDate) {
        if (typeof entryDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
            throw this.createError("La date du relevé doit respecter le format YYYY-MM-DD", 400);
        }

        const [year, month, day] = entryDate.split("-").map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        const isValidDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
        if (!isValidDate) {
            throw this.createError("La date du relevé est invalide", 400);
        }

        return entryDate;
    }

    validateAxes(axes) {
        if (!Array.isArray(axes) || axes.length === 0) {
            throw this.createError("L'indicateur doit contenir au moins un axe", 400);
        }

        const normalizedAxes = axes.map((axis, index) => {
            if (!axis || typeof axis !== "object" || Array.isArray(axis)) {
                throw this.createError(`L'axe ${index + 1} est invalide`, 400);
            }

            const label = typeof axis.label === "string" ? axis.label.trim().replace(/\s+/g, " ") : "";
            if (!label) {
                throw this.createError(`Le libellé de l'axe ${index + 1} est obligatoire`, 400);
            }

            if (label.length > 255) {
                throw this.createError(`Le libellé de l'axe ${index + 1} ne peut pas dépasser 255 caractères`, 400);
            }

            return {label, normalizedLabel: this.normalizeText(label)};
        });

        const uniqueLabels = new Set(normalizedAxes.map((axis) => axis.normalizedLabel));
        if (uniqueLabels.size !== normalizedAxes.length) {
            throw this.createError("Les axes d'un indicateur ne peuvent pas avoir le même libellé", 400);
        }

        return normalizedAxes;
    }

    areAxesEquivalent(existingAxes, nextAxes) {
        if (!Array.isArray(existingAxes) || !Array.isArray(nextAxes) || existingAxes.length !== nextAxes.length) {
            return false;
        }

        return existingAxes.every((existingAxis, index) => {
            const nextAxis = nextAxes[index];
            return (nextAxis && this.normalizeText(existingAxis.label) === nextAxis.normalizedLabel);
        });
    }

    validateIndicatorData(data) {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw this.createError("Les données de l'indicateur sont invalides", 400);
        }

        const {title, normalizedTitle} = this.validateTitle(data.title);
        const type = this.validateType(data.type);
        const axes = this.validateAxes(data.axes);
        return {title, normalizedTitle, type, axes};
    }

    validateEntryValues(values, indicator) {
        if (!Array.isArray(values)) {
            throw this.createError("Les valeurs du relevé doivent être fournies sous forme de tableau", 400);
        }

        const expectedAxes = indicator.axes;
        if (!Array.isArray(expectedAxes) || expectedAxes.length === 0) {
            throw this.createError("L'indicateur ne contient aucun axe de notation", 400);
        }

        if (values.length !== expectedAxes.length) {
            throw this.createError(`Le relevé doit contenir exactement ${expectedAxes.length} valeur(s)`, 400);
        }

        const expectedAxesById = new Map(expectedAxes.map((axis) => [axis.id, axis]));
        const receivedAxisIds = new Set();
        const validatedValues = values.map((axisValue, index) => {
            if (!axisValue || typeof axisValue !== "object" || Array.isArray(axisValue)) {
                throw this.createError(`La valeur ${index + 1} est invalide`, 400);
            }

            const axisId = this.validatePositiveId(axisValue.axisId, `L'identifiant de l'axe ${index + 1}`);
            const expectedAxis = expectedAxesById.get(axisId);
            if (!expectedAxis) {
                throw this.createError(`L'axe ${axisId} n'appartient pas à cet indicateur`, 400);
            }

            if (receivedAxisIds.has(axisId)) {
                throw this.createError(`L'axe ${axisId} est présent plusieurs fois dans le relevé`, 400);
            }

            const rawValue = axisValue.value;
            if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
                throw this.createError(`La valeur de l'axe « ${expectedAxis.label} » doit être un nombre`, 400);
            }

            const normalizedValue = Math.round(rawValue * RATING_ENTRY_DECIMAL_FACTOR) / RATING_ENTRY_DECIMAL_FACTOR;
            const decimalDifference = Math.abs(rawValue - normalizedValue);
            if (decimalDifference > 1e-10) {
                throw this.createError(`La valeur de l'axe « ${expectedAxis.label} » ne peut pas contenir plus de ${MAX_RATING_ENTRY_DECIMAL_PLACES} décimales`, 400);
            }

            if (normalizedValue < 0) {
                throw this.createError(`La valeur de l'axe « ${expectedAxis.label} » doit être supérieure ou égale à 0`, 400);
            }

            receivedAxisIds.add(axisId);
            return {axisId, value: normalizedValue};
        });

        const missingAxis = expectedAxes.find((axis) => !receivedAxisIds.has(axis.id));
        if (missingAxis) {
            throw this.createError(`Une valeur est obligatoire pour l'axe « ${missingAxis.label} »`, 400);
        }

        return validatedValues;
    }

    async createIndicator(projectKey, data) {
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const indicatorData = this.validateIndicatorData(data);

        try {
            return RatingIndicatorDAO.create(project.id, indicatorData);

        } catch (error) {
            if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.message?.includes("UNIQUE constraint failed")) {
                throw this.createError("Un indicateur avec ce nom et ce type existe déjà pour ce projet", 409);
            }

            if (error.code === "SQLITE_CONSTRAINT_CHECK" || error.message?.includes("CHECK constraint failed")) {
                throw this.createError("Les axes de l'indicateur ne respectent pas les contraintes attendues", 400);
            }

            if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" || error.message?.includes("FOREIGN KEY constraint failed")) {
                throw this.createError("Le projet associé à l'indicateur n'existe pas en base", 404);
            }

            throw error;
        }
    }

    async updateIndicator(projectKey, indicatorId, data) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const existingIndicator = RatingIndicatorDAO.findByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!existingIndicator) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        const indicatorData = this.validateIndicatorData(data);
        const hasEntries = RatingIndicatorDAO.hasEntries(parsedIndicatorId);
        if (hasEntries && !this.areAxesEquivalent(existingIndicator.axes, indicatorData.axes)) {
            throw this.createError("Les axes d'un indicateur possédant des relevés ne peuvent plus être modifiés", 409);
        }

        const replaceAxes = !hasEntries;
        try {
            const updatedIndicator = RatingIndicatorDAO.updateIndicator(parsedIndicatorId, indicatorData, replaceAxes);
            if (!updatedIndicator) {
                throw this.createError("Indicateur de notation introuvable", 404);
            }

            return updatedIndicator;

        } catch (error) {
            if (error.statusCode) {
                throw error;
            }

            if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.message?.includes("UNIQUE constraint failed")) {
                throw this.createError("Un indicateur avec ce nom et ce type existe déjà pour ce projet", 409);
            }

            if (error.code === "SQLITE_CONSTRAINT_CHECK" || error.message?.includes("CHECK constraint failed")) {
                throw this.createError("Les axes de l'indicateur ne respectent pas les contraintes attendues", 400);
            }

            if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" || error.message?.includes("FOREIGN KEY constraint failed")) {
                throw this.createError("Les axes de l'indicateur ne peuvent pas être remplacés car des données associées existent encore", 409);
            }

            throw error;
        }
    }

    async deleteIndicator(projectKey, indicatorId) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const existingIndicator = RatingIndicatorDAO.findByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!existingIndicator) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        const result = RatingIndicatorDAO.deleteIndicator(parsedIndicatorId);
        if (!result || !Number.isSafeInteger(result.deletedCount) || result.deletedCount !== 1) {
            throw this.createError("L'indicateur n'a pas pu être supprimé", 409);
        }

        return result;
    }

    async getIndicatorsByProjectKey(projectKey) {
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        return RatingIndicatorDAO.findAllByProjectKey(projectKey);
    }

    async createEntry(projectKey, indicatorId, data) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const indicator = RatingIndicatorDAO.findByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!indicator) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw this.createError("Les données du relevé sont invalides", 400);
        }

        const entryDate = this.validateEntryDate(data.date);
        const values = this.validateEntryValues(data.values, indicator);
        const existingEntry = RatingIndicatorDAO.findEntryByDate(parsedIndicatorId, entryDate);
        if (existingEntry) {
            throw this.createError("Un relevé existe déjà pour cet indicateur à cette date", 409);
        }

        try {
            return RatingIndicatorDAO.createEntry(parsedIndicatorId, entryDate, values);
        } catch (error) {
            if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.message?.includes("UNIQUE constraint failed")) {
                throw this.createError("Un relevé existe déjà pour cet indicateur à cette date", 409);
            }

            if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" || error.message?.includes("FOREIGN KEY constraint failed")) {
                throw this.createError("Un axe du relevé n'appartient pas à cet indicateur", 400);
            }

            if (error.code === "SQLITE_CONSTRAINT_CHECK" || error.message?.includes("CHECK constraint failed")) {
                throw this.createError("Les valeurs du relevé ne respectent pas les contraintes attendues", 400);
            }

            throw error;
        }
    }

    async updateEntry(projectKey, indicatorId, originalEntryDate, data) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const indicator = RatingIndicatorDAO.findByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!indicator) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        const validatedOriginalDate = this.validateEntryDate(originalEntryDate);
        const existingEntry = RatingIndicatorDAO.findEntryByDate(parsedIndicatorId, validatedOriginalDate);
        if (!existingEntry) {
            throw this.createError("Relevé introuvable pour cet indicateur à cette date", 404);
        }

        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw this.createError("Les données du relevé sont invalides", 400);
        }

        const nextEntryDate = this.validateEntryDate(data.date);
        const values = this.validateEntryValues(data.values, indicator);
        if (nextEntryDate !== validatedOriginalDate) {
            const conflictingEntry = RatingIndicatorDAO.findEntryByDate(parsedIndicatorId, nextEntryDate);
            if (conflictingEntry) {
                throw this.createError("Un relevé existe déjà pour cet indicateur à cette date", 409);
            }
        }

        try {
            const updatedEntry = RatingIndicatorDAO.updateEntry(parsedIndicatorId, validatedOriginalDate, nextEntryDate, values);
            if (!updatedEntry) {
                throw this.createError("Le relevé n'a pas pu être relu après sa modification", 500);
            }
            return updatedEntry;

        } catch (error) {
            if (error.statusCode) {
                throw error;
            }

            if (error.code === "RATING_ENTRY_ROW_NOT_FOUND") {
                throw this.createError("Le relevé est incomplet ou a été modifié simultanément", 409);
            }

            if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.message?.includes("UNIQUE constraint failed")) {
                throw this.createError("Un relevé existe déjà pour cet indicateur à cette date", 409);
            }

            if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" || error.message?.includes("FOREIGN KEY constraint failed")) {
                throw this.createError("Un axe du relevé n'appartient pas à cet indicateur", 400);
            }

            if (error.code === "SQLITE_CONSTRAINT_CHECK" || error.message?.includes("CHECK constraint failed")) {
                throw this.createError("Les valeurs du relevé ne respectent pas les contraintes attendues", 400);
            }
            throw error;
        }
    }

    async deleteEntry(projectKey, indicatorId, entryDate) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const indicator = RatingIndicatorDAO.findByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!indicator) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        const validatedEntryDate = this.validateEntryDate(entryDate);
        const existingEntry = RatingIndicatorDAO.findEntryByDate(parsedIndicatorId, validatedEntryDate);
        if (!existingEntry) {
            throw this.createError("Relevé introuvable pour cet indicateur à cette date", 404);
        }

        const result = RatingIndicatorDAO.deleteEntry(parsedIndicatorId, validatedEntryDate);
        if (!result || !Number.isSafeInteger(result.deletedCount) || result.deletedCount <= 0) {
            throw this.createError("Aucune valeur du relevé n'a été supprimée", 409);
        }
        return result;
    }

    async getIndicatorHistory(projectKey, indicatorId) {
        const parsedIndicatorId = this.validatePositiveId(indicatorId, "L'identifiant de l'indicateur");
        const project = RatingIndicatorDAO.findProjectByKey(projectKey);
        if (!project) {
            throw this.createError("Projet SQLite introuvable", 404);
        }

        const history = RatingIndicatorDAO.findHistoryByIdAndProjectKey(parsedIndicatorId, projectKey);
        if (!history) {
            throw this.createError("Indicateur de notation introuvable pour ce projet", 404);
        }

        return history;
    }

    createError(message, statusCode) {
        const error = new Error(message);
        error.statusCode = statusCode;
        return error;
    }
}

export default new RatingIndicatorService();