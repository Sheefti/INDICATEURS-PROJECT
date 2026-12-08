class ProjectMapper {
    map(project) {
        return {
            project: {
                key: project.key,
                project_name: project.projectName,
                localisation: project.localisation ?? null,
                board: project.board ?? null,
                origin_board_id: project.originBoardId ?? null,
                stop_sprint: project.stopSprint ?? null,
                with_week_end: (project.withWeekEnd ?? false) ? 1 : 0,
                offset_ticket_by_sprint: project.offsetTicketBySprint ?? 0,
                flux_over_day: project.fluxOverDay ?? null,
                lead_time_for_day: project.leadTimeForDay ?? null,
                day_for_duree_by_complexite: project.dayForDureeByComplexite ?? null,
                percentage_exclusion: project.percentageExclusion ?? null,
                mode_complexite: (project.modeComplexite ?? false) ? 1 : 0,
                max_day_in_version: project.maxDayInVersion ?? null,
                show_version_more_x_tickets: project.showVersionMoreXTickets ?? null,
                nb_last_version_load: project.nbLastVersionLoad ?? null,
                nb_week_in_sprint: project.nbWeekInSprint ?? null,
                number_of_sprint_for_ano_inc: project.numberOfSprintForAnoInc ?? null,
                objectif_sle70: project.objectifSLE70 ?? null,
                objectif_sle85: project.objectifSLE85 ?? null,
                label_sle_ok: project.labelSLEOK ?? null,
                label_sle_ko: project.labelSLEKO ?? null,
                filtre_supp: project.filtreSupp ?? null,
                fields_supp: project.fieldsSupp ?? project.fiedsSupp ?? null,
                mode: project.mode ?? null,
                scrummaster: project.scrummaster ?? null,
                productowner: project.productowner ?? null,
                deliverylead: project.deliverylead ?? null,
                responsablesolution: project.responsablesolution ?? null,
                chefprojet: project.chefprojet ?? null,
                with_division_dev: (project.withDivisionDEV ?? false) ? 1 : 0,
                label_division_dev: project.labelDivisionDev ?? null,
                cycle_time_start: project.cycleTimeStart ?? null,
                cycle_time_end: project.cycleTimeEnd ?? null,
                with_actions: (project.withActions ?? false) ? 1 : 0,
                project_actions: project.projectActions ?? null,
                filtre_supp_actions: project.filtreSuppActions ?? null,
                ano_inc_is_done: project.anoIncIsDone ?? null,
                delai_va_prod: project.delaiVAPROD ?? null,
                day_in_sprint: project.dayInSprint ?? null,
                ignore_sprint: JSON.stringify(project.ignoreSprints ?? [])
            },
            jiraKeys: project.projectJiraKey ?? [],
            status: project.enumStatus ?? [],
            actionStatus: project.enumActionStatus ?? [],
            epicStatus: project.enumEpicStatus ?? [],
            columns: project.columnLabels ?? [],
            anomalies: project.anomalie ?? [],
            incidents: project.incident ?? []
        };
    }
}

export default new ProjectMapper();