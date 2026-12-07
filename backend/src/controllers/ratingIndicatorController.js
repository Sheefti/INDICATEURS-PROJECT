import RatingIndicatorService from "../services/RatingIndicatorService.js";

const handleControllerError = (res, error, contextMessage) => {
    if (error.statusCode) {
        console.warn(`${contextMessage} (${error.statusCode}) : ${error.message}`);
        return res.status(error.statusCode).json({error: error.message});
    }

    console.error(`${contextMessage} :`, error);
    return res.status(500).json({error: "Erreur serveur"});
};

export const createRatingIndicator = async (req, res) => {
    try {
        const {projectKey} = req.params;
        const indicator = await RatingIndicatorService.createIndicator(projectKey, req.body);
        return res.status(201).json({message: "Indicateur de notation créé avec succès", indicator});

    } catch (error) {
        return handleControllerError(res, error, "Création de l'indicateur refusée");
    }
};

export const getRatingIndicatorsByProject = async (req, res) => {
    try {
        const {projectKey} = req.params;
        const indicators = await RatingIndicatorService.getIndicatorsByProjectKey(projectKey);
        return res.json(indicators);

    } catch (error) {
        return handleControllerError(res, error, "Récupération des indicateurs refusée");
    }
};

export const updateRatingIndicator = async (req, res) => {
    try {
        const {projectKey, indicatorId} = req.params;
        const indicator = await RatingIndicatorService.updateIndicator(projectKey, indicatorId, req.body);
        return res.json({message: "Indicateur de notation modifié avec succès", indicator});

    } catch (error) {
        return handleControllerError(res, error, "Modification de l'indicateur refusée");
    }
};

export const deleteRatingIndicator = async (req, res) => {
    try {
        const {projectKey, indicatorId} = req.params;
        const result = await RatingIndicatorService.deleteIndicator(projectKey, indicatorId);
        return res.json({message: "Indicateur de notation supprimé avec succès", deletedCount: result.deletedCount});

    } catch (error) {
        return handleControllerError(res, error, "Suppression de l'indicateur refusée");
    }
};

export const createRatingEntry = async (req, res) => {
    try {
        const {projectKey, indicatorId} = req.params;
        const entry = await RatingIndicatorService.createEntry(projectKey, indicatorId, req.body);
        return res.status(201).json({message: "Relevé créé avec succès", entry});

    } catch (error) {
        return handleControllerError(res, error, "Création du relevé refusée");
    }
};

export const updateRatingEntry = async (req, res) => {
    try {
        const {projectKey, indicatorId, entryDate} = req.params;
        const entry = await RatingIndicatorService.updateEntry(projectKey, indicatorId, entryDate, req.body);
        return res.json({message: "Relevé modifié avec succès", entry});

    } catch (error) {
        return handleControllerError(res, error, "Modification du relevé refusée");
    }
};


export const deleteRatingEntry = async (req, res) => {
    try {
        const {projectKey, indicatorId, entryDate} = req.params;
        const result = await RatingIndicatorService.deleteEntry(projectKey, indicatorId, entryDate);
        return res.json({message: "Relevé supprimé avec succès", deletedCount: result.deletedCount});

    } catch (error) {
        return handleControllerError(res, error, "Suppression du relevé refusée");
    }
};

export const getRatingIndicatorHistory = async (req, res) => {
    try {
        const {projectKey, indicatorId} = req.params;
        const history = await RatingIndicatorService.getIndicatorHistory(projectKey, indicatorId);
        return res.json(history);

    } catch (error) {
        return handleControllerError(res, error, "Récupération de l'historique refusée");
    }
};