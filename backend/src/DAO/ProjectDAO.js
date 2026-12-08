import db from "../config/database.js";
import ProjectMappingWriteDAO from "./ProjectDAOMappingWrite.js";

class ProjectDAO {
    create(projectData) {
        const transaction = db.transaction((data) => {
            const project = data.project;
            const projectStmt = db.prepare(`
                INSERT INTO PROJECT (
                    key,
                    project_name,
                    localisation,
                    board,
                    origin_board_id,
                    stop_sprint,
                    with_week_end,
                    offset_ticket_by_sprint,
                    flux_over_day,
                    lead_time_for_day,
                    day_for_duree_by_complexite,
                    percentage_exclusion,
                    mode_complexite,
                    max_day_in_version,
                    show_version_more_x_tickets,
                    nb_last_version_load,
                    nb_week_in_sprint,
                    number_of_sprint_for_ano_inc,
                    objectif_sle70,
                    objectif_sle85,
                    label_sle_ok,
                    label_sle_ko,
                    filtre_supp,
                    fields_supp,
                    mode,
                    scrummaster,
                    productowner,
                    deliverylead,
                    responsablesolution,
                    chefprojet,
                    with_division_dev,
                    label_division_dev,
                    cycle_time_start,
                    cycle_time_end,
                    with_actions,
                    project_actions,
                    filtre_supp_actions,
                    ano_inc_is_done,
                    delai_va_prod,
                    day_in_sprint,
                    ignore_sprint
                )
                VALUES (
                    @key,
                    @project_name,
                    @localisation,
                    @board,
                    @origin_board_id,
                    @stop_sprint,
                    @with_week_end,
                    @offset_ticket_by_sprint,
                    @flux_over_day,
                    @lead_time_for_day,
                    @day_for_duree_by_complexite,
                    @percentage_exclusion,
                    @mode_complexite,
                    @max_day_in_version,
                    @show_version_more_x_tickets,
                    @nb_last_version_load,
                    @nb_week_in_sprint,
                    @number_of_sprint_for_ano_inc,
                    @objectif_sle70,
                    @objectif_sle85,
                    @label_sle_ok,
                    @label_sle_ko,
                    @filtre_supp,
                    @fields_supp,
                    @mode,
                    @scrummaster,
                    @productowner,
                    @deliverylead,
                    @responsablesolution,
                    @chefprojet,
                    @with_division_dev,
                    @label_division_dev,
                    @cycle_time_start,
                    @cycle_time_end,
                    @with_actions,
                    @project_actions,
                    @filtre_supp_actions,
                    @ano_inc_is_done,
                    @delai_va_prod,
                    @day_in_sprint,
                    @ignore_sprint
                )
            `);

            if (!project.key) {
                throw new Error("Project key manquant");
            }

            if (!project.project_name) {
                throw new Error("Project name manquant");
            }

            const projectToInsert = this.normalizeProject(project);
            const existingProject = db.prepare("SELECT id FROM PROJECT WHERE key = ?").get(project.key);

            if (existingProject) {
                throw new Error(`Le projet ${project.key} existe déjà`);
            }

            const result = projectStmt.run(projectToInsert);
            const projectId = result.lastInsertRowid;
            this.insertJiraKeys(projectId, data.jiraKeys || []);
            this.insertStatuses(projectId, data.status || []);
            this.insertActionStatuses(projectId, data.actionStatus || []);
            this.insertEpicStatuses(projectId, data.epicStatus || []);
            this.insertMappingColumns(projectId, data.columns || []);
            this.insertAnomalies(projectId, data.anomalies || []);
            this.insertIncidents(projectId, data.incidents || []);
            return projectId;
        });
        return transaction(projectData);
    }

    insertJiraKeys(projectId, jiraKeys) {
        if (!Array.isArray(jiraKeys)) return;
        const jiraStmt = db.prepare(`INSERT INTO PROJECT_JIRA_KEY (project_id, jira_key) VALUES (?, ?)`);
        jiraKeys.forEach((jiraKey) => {jiraStmt.run(projectId, jiraKey);});
    }

    insertAnomalies(projectId, anomalies) {
        if (!Array.isArray(anomalies)) {return;}
        const findTypeStmt = db.prepare(`SELECT id FROM ANOMALIE_TYPE WHERE label = ?`);
        const insertTypeStmt = db.prepare(`INSERT INTO ANOMALIE_TYPE (label) VALUES (?)`);
        const insertProjectAnomalieStmt = db.prepare(`INSERT OR IGNORE INTO PROJECT_ANOMALIE (project_id, anomalie_type_id) VALUES (?, ?)`);
        anomalies.map(label => String(label).trim()).filter(Boolean).forEach(label => {
            let anomalieType = findTypeStmt.get(label);
            if (!anomalieType) {
                const result = insertTypeStmt.run(label);
                anomalieType = {id: result.lastInsertRowid};
            }

            insertProjectAnomalieStmt.run(projectId, anomalieType.id);
        });
    }

    insertIncidents(projectId, incidents) {
        if (!Array.isArray(incidents)) {return;}
        const findTypeStmt = db.prepare(`SELECT id FROM INCIDENT_TYPE WHERE label = ?`);
        const insertTypeStmt = db.prepare(`INSERT INTO INCIDENT_TYPE (label) VALUES (?)`);
        const insertProjectIncidentStmt = db.prepare(`INSERT OR IGNORE INTO PROJECT_INCIDENT (project_id, incident_type_id) VALUES (?, ?)`);
        incidents.map(label => String(label).trim()).filter(Boolean).forEach(label => {
            let incidentType = findTypeStmt.get(label);
            if (!incidentType) {
                const result = insertTypeStmt.run(label);
                incidentType = {id: result.lastInsertRowid};
            }

            insertProjectIncidentStmt.run(projectId, incidentType.id);
        });
    }

    // Délègue l'insertion des statuts à la couche d'écriture commune du mapping.
    insertStatuses(projectId, statuses) {
        ProjectMappingWriteDAO.insertStatuses(projectId, statuses);
    }

    insertActionStatuses(projectId, actionStatuses) {
        if (!Array.isArray(actionStatuses)) {return;}
        const stmt = db.prepare(`INSERT INTO ACTION_STATUS (project_id, code, etat) VALUES (?, ?, ?)`);
        actionStatuses.forEach((status) => {
            if (!status?.code) {
                return;
            }
            stmt.run(projectId, status.code, status.etat);
        });
    }

    insertEpicStatuses(projectId, epicStatuses) {
        if (!Array.isArray(epicStatuses)) {return;}
        const stmt = db.prepare(`INSERT INTO EPIC_STATUS (project_id, code, etat) VALUES (?, ?, ?)`);
        epicStatuses.forEach((status) => {
            if (!status?.code) {
                return;
            }
            stmt.run(projectId, status.code, status.etat);
        });
    }

    // Délègue l'insertion des colonnes à la couche d'écriture commune du mapping.
    insertMappingColumns(projectId, columns) {
        ProjectMappingWriteDAO.insertMappingColumns(projectId, columns);
    }

    normalizeProject(project) {
        return {
            ...project,
            origin_board_id: Array.isArray(project.origin_board_id) ? project.origin_board_id[0] : project.origin_board_id,
            cycle_time_start: project.cycle_time_start ?? project.cycleTimeStart ?? null,
            cycle_time_end: project.cycle_time_end ?? project.cycleTimeEnd ?? null,
        };
    }


    // Remplace un projet existant (suppression puis recréation) de façon atomique.
    replace(key, projectData) {
        const transaction = db.transaction(() => {
            const deletedRows = this.deleteByKey(key);
            if (!deletedRows) {
                throw new Error(`Impossible de supprimer le projet ${key}`);
            }
            return this.create(projectData);
        });
        return transaction();
    }

    findByKey(key) {
        const project = db.prepare(`SELECT * FROM PROJECT WHERE key = ?`).get(key);
        if (!project) {
            return null;
        }

        const jiraKeys = db.prepare(`SELECT jira_key FROM PROJECT_JIRA_KEY WHERE project_id = ?`).all(project.id);
        project.projectJiraKey = jiraKeys.map(row => row.jira_key);

        const statuses = db.prepare(`SELECT code, etat, enum_time, ignore_debit FROM STATUS WHERE project_id = ?`).all(project.id);
        project.enumStatus = statuses.map(status => ({code: status.code, etat: status.etat, enumTime: status.enum_time, ignoreDebit: Boolean(status.ignore_debit)}));

        const actionStatuses = db.prepare(`SELECT code, etat FROM ACTION_STATUS WHERE project_id = ?`).all(project.id);
        project.enumActionStatus = actionStatuses.map(status => ({code: status.code, etat: status.etat}));

        const epicStatuses = db.prepare(`SELECT code, etat FROM EPIC_STATUS WHERE project_id = ?`).all(project.id);
        project.enumEpicStatus = epicStatuses.map(status => ({code: status.code, etat: status.etat}));

        const mappingColumns = db.prepare(`SELECT code AS id, label, position, parent_code AS parentCode FROM PROJECT_MAPPING_COLUMN WHERE project_id = ? ORDER BY position ASC`).all(project.id);
        project.columnLabels = mappingColumns;

        const anomalies = db.prepare(`SELECT anomalieType.label FROM PROJECT_ANOMALIE projectAnomalie INNER JOIN ANOMALIE_TYPE anomalieType ON anomalieType.id = projectAnomalie.anomalie_type_id WHERE projectAnomalie.project_id = ? ORDER BY projectAnomalie.rowid ASC`).all(project.id);
        project.anomalie = anomalies.map(row => row.label);

        const incidents = db.prepare(`SELECT incidentType.label FROM PROJECT_INCIDENT projectIncident INNER JOIN INCIDENT_TYPE incidentType ON incidentType.id = projectIncident.incident_type_id WHERE projectIncident.project_id = ? ORDER BY projectIncident.rowid ASC`).all(project.id);
        project.incident = incidents.map(row => row.label);

        return project;
    }


    findAll() {
        const projects = db.prepare(`SELECT * FROM PROJECT ORDER BY project_name`).all();
        return projects.map(project => ({...project, projectJiraKey: db.prepare(`SELECT jira_key FROM PROJECT_JIRA_KEY WHERE project_id = ?`).all(project.id).map(row => row.jira_key)}));
    }

    deleteByKey(key) {
        const stmt = db.prepare(`DELETE FROM PROJECT WHERE key = ?`);
        const result = stmt.run(key);
        return result.changes;
    }

    findIdentityByKey(key) {
        return db.prepare("SELECT id FROM PROJECT WHERE key = ?").get(key);
    }

    replaceJiraKeys(projectId, jiraKeys) {
        if (!Array.isArray(jiraKeys)) {return;}

        db.prepare(`DELETE FROM PROJECT_JIRA_KEY WHERE project_id = ?`).run(projectId);
        this.insertJiraKeys(projectId, jiraKeys);
    }

    replaceAnomalies(projectId, anomalies) {
        if (!Array.isArray(anomalies)) {return;}
        db.prepare(`DELETE FROM PROJECT_ANOMALIE WHERE project_id = ?`).run(projectId);
        this.insertAnomalies(projectId, anomalies);
    }

    replaceIncidents(projectId, incidents) {
        if (!Array.isArray(incidents)) {return;}
        db.prepare(`DELETE FROM PROJECT_INCIDENT WHERE project_id = ?`).run(projectId);
        this.insertIncidents(projectId, incidents);
    }

    updateProject(key, data) {
        const transaction = db.transaction(() => {
            const project = db.prepare(`SELECT id FROM PROJECT WHERE key = ?`).get(key);
            if (!project) {
                return null;
            }

            if (data.project_name !== undefined || data.productowner !== undefined || data.scrummaster !== undefined) {
                const currentProject = this.findByKey(key);
                db.prepare(`UPDATE PROJECT SET project_name = ?, productowner = ?, scrummaster = ? WHERE key = ?`).run(data.project_name ?? currentProject.project_name, data.productowner ?? currentProject.productowner, data.scrummaster ?? currentProject.scrummaster, key);
            }

            if (Array.isArray(data.jiraKeys)) {
                this.replaceJiraKeys(project.id, data.jiraKeys);
            }

            return this.findByKey(key);
        });
        return transaction();
    }

    updateGeneralSettings(key, data) {
        const transaction = db.transaction(() => {
            const project = this.findIdentityByKey(key);
            if (!project) {return null;}

            const allowedFields = [
                "project_name",
                "localisation",
                "board",
                "origin_board_id",
                "mode",

                "productowner",
                "scrummaster",
                "deliverylead",
                "responsablesolution",
                "chefprojet",

                "stop_sprint",
                "offset_ticket_by_sprint",
                "nb_week_in_sprint",

                "flux_over_day",
                "lead_time_for_day",
                "day_for_duree_by_complexite",
                "percentage_exclusion",
                "mode_complexite",

                "objectif_sle70",
                "objectif_sle85",
                "label_sle_ok",
                "label_sle_ko",

                "max_day_in_version",
                "show_version_more_x_tickets",
                "nb_last_version_load",
                "number_of_sprint_for_ano_inc",

                "delai_va_prod",
                "ano_inc_is_done",
                "filtre_supp",
                "ignore_sprint"
            ];

            const fieldsToUpdate = allowedFields.filter(field => data[field] !== undefined);
            if (fieldsToUpdate.length > 0) {
                const assignments = fieldsToUpdate.map(field => `${field} = @${field}`).join(", ");
                const values = Object.fromEntries(fieldsToUpdate.map(field => [field, data[field]]));
                db.prepare(`UPDATE PROJECT SET ${assignments} WHERE key = @key`).run({...values, key});
            }

            if (Array.isArray(data.jiraKeys)) {
                this.replaceJiraKeys(project.id, data.jiraKeys);
            }

            if (Array.isArray(data.enumStatus)) {
                db.prepare(`DELETE FROM STATUS WHERE project_id = ?`).run(project.id);
                this.insertStatuses(project.id, data.enumStatus);
            }

            if (Array.isArray(data.enumActionStatus)) {
                db.prepare(`DELETE FROM ACTION_STATUS WHERE project_id = ?`).run(project.id);
                this.insertActionStatuses(project.id, data.enumActionStatus);
            }

            if (Array.isArray(data.enumEpicStatus)) {
                db.prepare(`DELETE FROM EPIC_STATUS WHERE project_id = ?`).run(project.id);
                this.insertEpicStatuses(project.id, data.enumEpicStatus);
            }

            if (Array.isArray(data.anomalie)) {
                this.replaceAnomalies(project.id, data.anomalie);
            }

            if (Array.isArray(data.incident)) {
                this.replaceIncidents(project.id, data.incident);
            }

            return this.findByKey(key);
        });
        return transaction();
    }
}

export default new ProjectDAO();