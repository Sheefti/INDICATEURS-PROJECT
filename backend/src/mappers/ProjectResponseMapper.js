const buildIssueTypeString = values => {
    if (!Array.isArray(values)) {return "";}
    return values.map(value => {
        const escapedValue = String(value).replace(/"/g, '\\"');
        return `"${escapedValue}"`;
    }).join(", ");
};

class ProjectResponseMapper {

    map(project) {
        if (!project) {
            return null;
        }

        return {
            id: project.id,
            key: project.key,
            projectName: project.project_name,
            projectJiraKey: project.projectJiraKey ?? [],
            localisation: project.localisation,
            board: project.board,
            originBoardId: project.origin_board_id,
            stopSprint: project.stop_sprint,
            withWeekEnd: Boolean(project.with_week_end),
            offsetTicketBySprint: project.offset_ticket_by_sprint,
            fluxOverDay: project.flux_over_day,
            leadTimeForDay: project.lead_time_for_day,
            dayForDureeByComplexite: project.day_for_duree_by_complexite,
            percentageExclusion: project.percentage_exclusion,
            modeComplexite: Boolean(project.mode_complexite),
            maxDayInVersion: project.max_day_in_version,
            showVersionMoreXTickets: project.show_version_more_x_tickets,
            nbLastVersionLoad: project.nb_last_version_load,
            nbWeekInSprint: project.nb_week_in_sprint,
            numberOfSprintForAnoInc: project.number_of_sprint_for_ano_inc,
            objectifSLE70: project.objectif_sle70,
            objectifSLE85: project.objectif_sle85,
            labelSLEOK: project.label_sle_ok,
            labelSLEKO: project.label_sle_ko,
            filtreSupp: project.filtre_supp,
            fieldsSupp: project.fields_supp,
            mode: project.mode,
            scrummaster: project.scrummaster,
            productowner: project.productowner,
            deliverylead: project.deliverylead,
            responsablesolution: project.responsablesolution,
            chefprojet: project.chefprojet,
            withDivisionDEV: Boolean(project.with_division_dev),
            labelDivisionDev: project.label_division_dev,
            cycleTimeStart: project.cycle_time_start ?? null,
            cycleTimeEnd: project.cycle_time_end ?? null,
            withActions: Boolean(project.with_actions),
            projectActions: project.project_actions,
            filtreSuppActions: project.filtre_supp_actions,
            anoIncIsDone: project.ano_inc_is_done,
            delaiVAPROD: project.delai_va_prod,
            dayInSprint: project.day_in_sprint,
            ignoreSprints: project.ignore_sprint ? JSON.parse(project.ignore_sprint) : [],
            anomalie: project.anomalie ?? [],
            incident: project.incident ?? [],
            anomalieString: buildIssueTypeString(project.anomalie),
            incidentString: buildIssueTypeString(project.incident),
            enumStatus: project.enumStatus ?? [],
            columnLabels: project.columnLabels ?? [],
            enumActionStatus: project.enumActionStatus ?? [],
            enumEpicStatus: project.enumEpicStatus ?? []
        };
    }
    mapArray(projects) {return projects.map(project => this.map(project));}
}

export default new ProjectResponseMapper();