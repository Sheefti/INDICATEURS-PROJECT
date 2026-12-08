const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Sauvegarde atomiquement les statuts, les colonnes, la division DEV et les bornes du Cycle Time.
export const saveMapping = async (projectKey, enumStatus, withDivisionDEV, columnLabels, cycleTimeStart, cycleTimeEnd, stopSprint) => {
    const response = await fetch(
        `${API_BASE_URL}/projects/${projectKey}/mapping-settings`,
        {
            method: "PATCH",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({enumStatus, withDivisionDEV, columnLabels, cycleTimeStart, cycleTimeEnd, stopSprint})
        }
    );

    const responseBody = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(responseBody?.error || "Impossible de sauvegarder le mapping");
    }
    return responseBody;
};