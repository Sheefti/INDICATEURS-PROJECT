'use client';

import { useMemo } from 'react';
import { useProject, useSprints, useTicketsBySprint } from '../hooks/useApi';
import { useConfig } from "@/app/context/ConfigContext";
import BurnUpVersionChart from './BurnUpVersionChart';
import SuiviEpicInVersionChart from './SuiviEpicInVersionChart';
import Image from 'next/image';
import _ from 'lodash';
import styles from "../public/css/Card.module.css";
import stylesGlobal from "../public/css/ProjectDetail.module.css";
import DashboardCard from "./DashboardCard.js";

export default function SimulationVersionWithSprintCard({ projectKey, visible=true  }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: dataSprint, isLoading: sprintsIsLoading} = useSprints(projectKey, {
        board: project?.board,
        originBoardId: project?.originBoardId,
        ignoreSprints: project?.ignoreSprints,
        enabled: !!project?.board
    });

    const sprints = useMemo(() => {
        if(!dataSprint) return [];
        let futursSprints = [];
        if (_.size(_.get(dataSprint, "sprints", []))>0) {
            futursSprints = _.filter(dataSprint?.sprints, sprint => {
                return _.get(sprint, "state") === "future"
            });
        }
        return [dataSprint.sprint, ...futursSprints]
    }, [dataSprint]);

    const { data: ticketsBySprint, isLoading: ticketsBySprintIsLoading, error: errorUseTicketsBySprint } = useTicketsBySprint(project?.projectJiraKey,
        {
            sprints:sprints,
            filtreSupp:project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey:projectKey,
            enabled: !!project?.projectJiraKey && _.size(sprints)>0,
        },
    );

    const version = useMemo(() => {
        if(!ticketsBySprint) return null;
        const tickets = [];
        _.forEach(ticketsBySprint, ticketsSprint => {
            _.forEach(_.get(ticketsSprint, "ticketsForSprint", []), ticket => {
                tickets.push(ticket);
            });
        });

        return {
            archived: false,
            dateLivraisons:{},
            description: "- ",
            id: "",
            name: "Projection des sprints",
            overdue: false,
            releaseDate: null,
            released: false,
            tickets: _.uniqBy(tickets, 'key')
        }
    }, [ticketsBySprint]);

    if (projectIsLoading || ticketsBySprintIsLoading || sprintsIsLoading || version === null) {
        return (
            <DashboardCard id="burnUpVersionSprint" visible={visible} modeDemi={false}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
                </div>
            </DashboardCard>
        );
    }
    if (sprintsIsLoading || errorUseTicketsBySprint) {
        let error = errorUseTicketsBySprint || sprintsIsLoading;
        return (
            <DashboardCard id="burnUpVersionSprint" visible={visible} modeDemi={false}>
                <div className={styles.chart}>
                    <div>Erreur : {error.message}</div>
                </div>
            </DashboardCard>
        );
    }

    return (
        <>
            <div className={`${stylesGlobal.dashboardSubSectionSeparator} ${styles.moduleFull}`} style={{display: visible ? "flex" : "none"}}>
                <div className={stylesGlobal.dashboardSubSectionTitle}> {version.name} </div>
            </div>
            <div className={`${styles.infosVersionConteneur} ${styles.moduleFull}`} key={version.id} style={{ display: visible ? "block" : "none" }}>
                <BurnUpVersionChart key={version.id} projectKey={projectKey} version={version} module2tier={false} visible={visible} keyDashboard={"burnUpVersionSprint"}/>
            </div>
        </>
    );
}