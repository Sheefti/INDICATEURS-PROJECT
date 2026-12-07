import db from "../config/database.js";

class ProjectMappingWriteDAO {
    // Insère les statuts associés au projet en conservant des valeurs compatibles avec les créations et imports historiques.
    insertStatuses(projectId, statuses) {
        if (!Array.isArray(statuses)) {return;}
        const statement = db.prepare(`INSERT INTO STATUS (project_id, code, etat, enum_time, ignore_debit) VALUES (?, ?, ?, ?, ?)`);
        statuses.forEach((status) => {
            const statusCode = String(status?.code ?? "").trim();
            const columnId = String(status?.etat ?? "").trim();
            if (!statusCode || !columnId) {return;}
            statement.run(projectId, statusCode, columnId, status.enumTime ?? null, status.ignoreDebit ? 1 : 0);
        });
    }

    // Insère les colonnes du mapping en utilisant leur position ou leur ordre courant lorsque la position est absente.
    insertMappingColumns(projectId, columns) {
        if (!Array.isArray(columns)) {return;}
        const statement = db.prepare(`INSERT INTO PROJECT_MAPPING_COLUMN (project_id, code, label, position) VALUES (?, ?, ?, ?)`);
        columns.forEach((column, index) => {
            if (column?.id === undefined || column?.id === null) {return;}
            statement.run(projectId, String(column.id).trim(), String(column.label ?? "").trim(), column.position ?? index);
        });
    }
}

export default new ProjectMappingWriteDAO();