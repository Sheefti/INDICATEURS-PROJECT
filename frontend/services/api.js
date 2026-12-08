'use client';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const getProjectInformations = async (projectKey) =>{
  const responseProject = await fetch(`${API_BASE_URL}/projects/${projectKey}`);
  if (!responseProject.ok) {
    throw new Error('Projet non trouvé.');
  }
  return responseProject.json();
}

export const getEtats = async () =>{
  const responseEtats = await fetch(`${API_BASE_URL}/conf/etats`);
  if (!responseEtats.ok) {
    throw new Error('Etats non trouvé.');
  }
  return responseEtats.json();
}

export const updateProjectInformations = async (projectKey, data) => {
    const response = await fetch(`${API_BASE_URL}/projects/${projectKey}`,
        {
            method: "POST",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify(data)
        }
    );

    if (!response.ok) {
      throw new Error("Erreur sauvegarde projet");
    }

    return response.json();
};

export const updateProjectGeneralSettings = async (projectKey, data) => {
    const response = await fetch(
        `${API_BASE_URL}/projects/${projectKey}/general-settings`,
        {
            method: "PATCH",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        }
    );

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || "Erreur lors de la sauvegarde du projet");
    }

    return result;
};

const parseApiResponse = async (response, fallbackMessage) => {
    const contentType = response.headers.get("content-type") || "";
    const isJsonResponse = contentType.includes("application/json");
    const result = isJsonResponse ? await response.json() : null;
    if (!response.ok) {
        throw new Error(result?.error || fallbackMessage);
    }
    return result;
};

export const getRatingIndicators = async (projectKey) => {
    const response = await fetch(`${API_BASE_URL}/rating-indicators/projects/${projectKey}`);
    return parseApiResponse(response, "Erreur lors du chargement des indicateurs de notation");
};

export const createRatingIndicator = async (projectKey, indicatorData) => {
    const response = await fetch(
        `${API_BASE_URL}/rating-indicators/projects/${projectKey}`,
        {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(indicatorData)
        }
    );
    return parseApiResponse(response, "Erreur lors de la création de l'indicateur de notation");
};

export const updateRatingIndicator = async (projectKey, indicatorId, indicatorData) => {
    const response = await fetch(
        `${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}`,
        {
            method: "PATCH",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(indicatorData)
        }
    );
    return parseApiResponse(response, "Erreur lors de la modification de l'indicateur de notation");
};


export const deleteRatingIndicator = async (projectKey, indicatorId) => {
    const response = await fetch(`${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}`, {method: "DELETE"});
    return parseApiResponse(response, "Erreur lors de la suppression de l'indicateur de notation");
};

export const updateRatingEntry = async (projectKey, indicatorId, originalEntryDate, entryData) => {
    const encodedEntryDate = encodeURIComponent(originalEntryDate);
    const response = await fetch(
        `${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}/entries/${encodedEntryDate}`,
        {
            method: "PATCH",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(entryData)
        }
    );
    return parseApiResponse(response, "Erreur lors de la modification du relevé");
};

export const deleteRatingEntry = async (projectKey, indicatorId, entryDate) => {
    const encodedEntryDate = encodeURIComponent(entryDate);
    const response = await fetch(`${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}/entries/${encodedEntryDate}`, {method: "DELETE"});
    return parseApiResponse(response, "Erreur lors de la suppression du relevé");
};

export const getRatingIndicatorHistory = async (projectKey, indicatorId) => {
    const response = await fetch(`${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}/history`);
    return parseApiResponse(response, "Erreur lors du chargement de l'historique");
};

export const createRatingEntry = async (projectKey, indicatorId, entryData) => {
    const response = await fetch(
        `${API_BASE_URL}/rating-indicators/projects/${projectKey}/${indicatorId}/entries`,
        {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(entryData)
        }
    );
    return parseApiResponse(response, "Erreur lors de la création du relevé");
};