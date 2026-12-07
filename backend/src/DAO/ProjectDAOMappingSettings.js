import db from "../config/database.js";
import ProjectMappingWriteDAO from "./ProjectDAOMappingWrite.js";

class ProjectDAOMappingSettings {
    // Met à jour atomiquement les statuts, les colonnes, la division DEV et les bornes du Cycle Time.
    updateMappingSettings(projectKey, mappingSettings) {
        const transaction = db.transaction(() => {
            const project = db.prepare(`SELECT id FROM PROJECT WHERE key = ?`).get(projectKey);
            if (!project) {return null;}

            db.prepare(`UPDATE PROJECT SET with_division_dev = ?, cycle_time_start = ?, cycle_time_end = ?, stop_sprint = ? WHERE key = ?`)
            .run(mappingSettings.withDivisionDEV ? 1 : 0, mappingSettings.cycleTimeStart, mappingSettings.cycleTimeEnd, mappingSettings.stopSprint, projectKey);
            db.prepare(`DELETE FROM STATUS WHERE project_id = ?`).run(project.id);
            ProjectMappingWriteDAO.insertStatuses(project.id, mappingSettings.enumStatus);
            db.prepare(`DELETE FROM PROJECT_MAPPING_COLUMN WHERE project_id = ?`).run(project.id);
            ProjectMappingWriteDAO.insertMappingColumns(project.id, mappingSettings.columnLabels);
            return project.id;
        });
        return transaction();
    }
}

export default new ProjectDAOMappingSettings();