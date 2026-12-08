import fs from "fs";
import { fileURLToPath } from "url";
import _ from "lodash";
import ProjectDAO from "../DAO/ProjectDAO.js";
import ProjectMapper from "../mappers/ProjectMapper.js";
import ProjectResponseMapper from "../mappers/ProjectResponseMapper.js";
import AuditLogService from "./AuditLogService.js";
import { validateImportedMapping } from "./ProjectServiceMappingSettings.js";
import { DEFAULT_CYCLE_TIME_START, DEFAULT_CYCLE_TIME_END, WORKFLOW_STAGES } from "../constants/WorkflowConstants.js";

const PROJECT_DEFAULTS = {
    stopSprint: WORKFLOW_STAGES.MEP,
    modeComplexite: false,
    offsetTicketBySprint: 0,
    nbWeekInSprint: 3,
    fluxOverDay: 60,
    leadTimeForDay: 90,
    dayForDureeByComplexite: 180,
    percentageExclusion: 10,
    maxDayInVersion: 147,
    showVersionMoreXTickets: 10,
    nbLastVersionLoad: 40,
    numberOfSprintForAnoInc: 10,
    anoIncIsDone: "dateMiseEnProd",
    delaiVAPROD: 9,
    objectifSLE70: "",
    objectifSLE85: "",
    labelSLEOK: "SLE-OK",
    labelSLEKO: "SLE-KO",
    withDivisionDEV: false,
    labelDivisionDev: "Code Revue",
    cycleTimeStart: DEFAULT_CYCLE_TIME_START,
    cycleTimeEnd: DEFAULT_CYCLE_TIME_END
};

const booleanToInteger = value => {
    if (value === undefined) {
        return undefined;
    }

    return value ? 1 : 0;
};

const mapGeneralSettingsToDatabase = data => ({
    project_name: data.projectName,
    localisation: data.localisation,
    board: data.board,
    origin_board_id: data.originBoardId,
    mode: data.mode,

    productowner: data.productowner,
    scrummaster: data.scrummaster,
    deliverylead: data.deliverylead,
    responsablesolution: data.responsablesolution,
    chefprojet: data.chefprojet,

    stop_sprint: data.stopSprint,
    offset_ticket_by_sprint: data.offsetTicketBySprint,
    nb_week_in_sprint: data.nbWeekInSprint,

    flux_over_day: data.fluxOverDay,
    lead_time_for_day: data.leadTimeForDay,
    day_for_duree_by_complexite: data.dayForDureeByComplexite,
    percentage_exclusion: data.percentageExclusion,
    mode_complexite: booleanToInteger(data.modeComplexite),

    objectif_sle70: data.objectifSLE70,
    objectif_sle85: data.objectifSLE85,
    label_sle_ok: data.labelSLEOK,
    label_sle_ko: data.labelSLEKO,

    max_day_in_version: data.maxDayInVersion,
    show_version_more_x_tickets: data.showVersionMoreXTickets,
    nb_last_version_load: data.nbLastVersionLoad,
    number_of_sprint_for_ano_inc: data.numberOfSprintForAnoInc,

    delai_va_prod: data.delaiVAPROD,
    ano_inc_is_done: data.anoIncIsDone,
    filtre_supp: data.filtreSupp,

    ignore_sprint: data.ignoreSprints === undefined ? undefined : JSON.stringify(data.ignoreSprints),

    jiraKeys: data.projectJiraKey,

    enumStatus: data.enumStatus,
    enumActionStatus: data.enumActionStatus,
    enumEpicStatus: data.enumEpicStatus,
    anomalie: data.anomalie,
    incident: data.incident
});

// chemin du JSON (compatible ESM)
const projectsFilePath = fileURLToPath(new URL("../../data/projects.json", import.meta.url));

class ProjectService {

    // Complète les propriétés absentes d'un projet sans écraser les valeurs explicitement enregistrées.
    applyProjectDefaults(project) {
        if (!project) {return null;}
        const projectWithDefaults = {...project};
        Object.entries(PROJECT_DEFAULTS).forEach(
            ([field, defaultValue]) => {
                if (projectWithDefaults[field] === undefined || projectWithDefaults[field] === null) {
                    projectWithDefaults[field] = defaultValue;
                }
            }
        );
        return projectWithDefaults;
    }

    async getAllProjectsFromJson() {
        const rawData = fs.readFileSync(projectsFilePath, "utf-8");
        const data = JSON.parse(rawData);
        return _.get(data, "projects", []);
    }

    // Fusionne les projets SQLite et JSON puis applique les valeurs par défaut à chaque projet.
    async getAllProjects() {
        const sqliteProjects = ProjectResponseMapper.mapArray(ProjectDAO.findAll()).map((project) => this.applyProjectDefaults(project));
        const jsonProjects = (await this.getAllProjectsFromJson()).map((project) => this.applyProjectDefaults(project));
        const sqliteKeys = new Set(sqliteProjects.map((project) => project.key));
        return [...jsonProjects.filter((project) => !sqliteKeys.has(project.key)), ...sqliteProjects];
    }

    // Récupère un projet depuis SQLite ou le fichier historique puis applique ses valeurs par défaut.
    async getProjectByKey(projectKey) {
        const sqliteProject = ProjectDAO.findByKey(projectKey);
        if (sqliteProject) {
            return this.applyProjectDefaults(ProjectResponseMapper.map(sqliteProject));
        }
        const projects = await this.getAllProjectsFromJson();
        const jsonProject = projects.find((project) => project.key === projectKey);
        return this.applyProjectDefaults(jsonProject);
    }

    async updateProject(projectKey, newData) {
        const updatedProject = ProjectDAO.updateProject(projectKey, newData);

        if (!updatedProject) {
            return null;
        }

        return ProjectResponseMapper.map(updatedProject);
    }

    async updateGeneralSettings(projectKey, generalSettings) {
        if (!generalSettings.projectName || generalSettings.projectName.trim() === "") {
            throw new Error("Le nom du projet est obligatoire");
        }

        if (!Array.isArray(generalSettings.projectJiraKey) || generalSettings.projectJiraKey.length === 0) {
            throw new Error("Au moins une clé Jira est obligatoire");
        }

        const databaseSettings = mapGeneralSettingsToDatabase(generalSettings);
        const updatedProject = ProjectDAO.updateGeneralSettings(projectKey, databaseSettings);

        if (!updatedProject) {
            return null;
        }

        AuditLogService.log("PROJECT_GENERAL_SETTINGS_UPDATE", projectKey);
        return ProjectResponseMapper.map(updatedProject);
    }

    async createProject(projectData) {
        validateImportedMapping(projectData?.columnLabels, projectData?.enumStatus);
        const mappedProject = ProjectMapper.map(projectData);
        const projectId = ProjectDAO.create(mappedProject);
        AuditLogService.log("PROJECT_CREATE", projectData.key);
        return projectId;
    }

    async importProject(projectData, strategy, dryRun) {
        if (!projectData) {
            throw new Error("Le fichier ne contient aucun projet");
        }

        const projects = Array.isArray(projectData.projects) ? projectData.projects : [projectData];
        const results = [];

        for (const project of projects) {
            if (!project.key) {
                throw new Error("Le champ key est obligatoire");
            }

            if (!project.projectName) {
                throw new Error("Le champ projectName est obligatoire");
            }

            validateImportedMapping(project.columnLabels, project.enumStatus);
            const projectWithDefaults = this.applyProjectDefaults(project);
            const existingProject = ProjectDAO.findByKey(project.key);
            if (dryRun) {
                results.push({key: project.key, status: existingProject ? "exists" : "new"});
                continue;
            }

            if (existingProject) {
                if (strategy === "skip") {
                    results.push({key: project.key, status: "skipped"});
                continue;
                }

                if (strategy === "update") {
                    // Suppression et recréation dans une seule transaction : en cas d'erreur, l'ancien projet est conservé.
                    const mappedProject = ProjectMapper.map(projectWithDefaults);
                    const projectId = ProjectDAO.replace(project.key, mappedProject);
                    AuditLogService.log("PROJECT_UPDATE", project.key);
                    results.push({key: project.key, status: "updated", projectId});
                    continue;
                }
            }
            const mappedProject = ProjectMapper.map(projectWithDefaults);
            const projectId = ProjectDAO.create(mappedProject)
            AuditLogService.log("PROJECT_IMPORT", project.key);
            results.push({key: project.key, status: "created", projectId});
        }
        const created = results.filter(r => r.status === "created").length;
        const updated = results.filter(r => r.status === "updated").length;
        const skipped = results.filter(r => r.status === "skipped").length;
        return {
            message: `${projects.length} projet(s) traité(s)`,
            created, updated, skipped, results
        }
    }

    async deleteProject(projectKey) {
        const project = ProjectDAO.findByKey(projectKey);

        if (!project) {
            throw new Error("Projet introuvable");
        }

        const deletedRows = ProjectDAO.deleteByKey(projectKey);
        AuditLogService.log("PROJECT_DELETE", projectKey);
        return {message: `Projet ${projectKey} supprimé`, deletedRows};
    }
}

export default new ProjectService();