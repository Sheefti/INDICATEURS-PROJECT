'use client';

import { useEffect, useState } from 'react';
import { useProject, useSprints, useTicketsBySprint } from '../hooks/useApi.js';
import { useConfig } from "@/app/context/ConfigContext";
import { getVelociteSprint, getProjectionSprint } from '../services/VelociteSprintService.js';
import { getLabels } from '../services/LabelChartService.js'
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

// ✅ Charge ChartContainer dynamiquement
const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function ProjectionSprintsCard({projectKey, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
    const [ dataChartProjection, setDataChartProjection] = useState(null);
    const { data: dataSprint, isLoading: sprintsIsLoading} = useSprints(projectKey, {
        board: project?.board,
        originBoardId: project?.originBoardId,
        ignoreSprints: project?.ignoreSprints,
        enabled: !!project?.board
    });
    const [ lastFuturSprints, setLastFuturSprints] = useState(null);
    const [ lastDoneSprints, setLastDoneSprints] = useState(null);

    useEffect(() => {
        if (_.size(_.get(dataSprint, "sprints", []))>0) {
            let value = _.take(_.filter(dataSprint?.sprints, sprint => {
                return _.get(sprint, "state") === "future"
            }), 5);
            setLastFuturSprints(value);
        } else {
            setLastFuturSprints(null);
        }
    }, [dataSprint]);

    useEffect(() => {
        if (_.size(_.get(dataSprint, "sprints", []))>0) {
            let value = _.takeRight(_.filter(dataSprint?.sprints, sprint => {
                return _.get(sprint, "state") === "closed"
            }), 5);
            setLastDoneSprints(value);
        } else {
            setLastDoneSprints(null);
        }
    }, [dataSprint]);

    const { data: ticketsFuturBySprint, isLoading: ticketsFuturBySprintIsLoading, error: errorUseTicketsFuturBySprint } = useTicketsBySprint(project?.projectJiraKey,
        {
            sprints:lastFuturSprints,
            filtreSupp:project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey:projectKey,
            enabled: !!project?.projectJiraKey && _.size(lastFuturSprints)>0,
        },
    );
    const { data: ticketsBySprint, isLoading: ticketsBySprintIsLoading, error: errorUseTicketsBySprint } = useTicketsBySprint(project?.projectJiraKey,
        {
            sprints:lastDoneSprints,
            filtreSupp:project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey:projectKey,
            enabled: !!project?.projectJiraKey && _.size(lastDoneSprints)>0,
        },
    );

    useEffect(() => {
        if (_.size(lastDoneSprints)>0 && ticketsBySprint
            && _.size(lastFuturSprints)>0 && ticketsFuturBySprint ) {
            let velocite = getVelociteSprint(ticketsBySprint, lastDoneSprints, configuration);
            let projection = getProjectionSprint(velocite, lastFuturSprints, ticketsFuturBySprint, configuration);
            const modeComplexite = _.get(configuration, "sprintConfig.modeComplexite", false);
            setDataChartProjection(generateDataChartProjection(projection, modeComplexite));
        } else {
            setDataChartProjection(null);
        }
    }, [lastDoneSprints, ticketsBySprint, lastFuturSprints, ticketsFuturBySprint, configuration.sprintConfig.stopSprint, configuration.sprintConfig.modeComplexite,
        configuration.sprintConfig.offsetTicketBySprint, configuration.sprintConfig.nbWeekInSprint]);

    const chartOptions = {
        responsive: true,
        plugins: {
            title: {
                display: false,
                text: ''
            },
        },
        interaction: {
            intersect: false,
        },
        scales: {
            x: {
                display: true,
                title: {
                    display: true
                }
            },
            y: {
                display: true,
                title: {
                    display: false,
                    text: 'Value'
                }
            }
        }
    };
    if (projectIsLoading || sprintsIsLoading || ticketsBySprintIsLoading || ticketsFuturBySprintIsLoading) {
        return (
            <DashboardCard id="projectionSprint" visible={visible} modeDemi={true}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority />
                </div>
            </DashboardCard>
        );
    }
    if (errorUseTicketsBySprint || errorUseTicketsFuturBySprint) {
        let error;
        if(errorUseTicketsBySprint)
            error = errorUseTicketsBySprint;
        else
            error = errorUseTicketsFuturBySprint
        return (
            <DashboardCard id="projectionSprint" visible={visible} modeDemi={true}>
                <div className={styles.chart}>
                    <div>Erreur : {error.message}</div>
                </div>
            </DashboardCard>
        );
    }
    if(dataChartProjection != null){
        return (
            <DashboardCard id="projectionSprint" visible={visible} modeDemi={true}>
                <div className={styles.chart}>
                    <LazyRender>
                        <ChartContainer type="bar" data={dataChartProjection} options={chartOptions} />
                    </LazyRender>
                </div>
            </DashboardCard>
        );
    }
    if(_.size(lastFuturSprints) === 0){
        return (
            <DashboardCard id="burdownSprint" visible={visible} modeDemi={true}>
                <div className={styles.chart}> Aucun sprint futur trouvé n'a été trouvé dans Jira. </div>
            </DashboardCard>
        );
    }
    return (<></>)
}

const generateDataChartProjection = (projection, modeComplexite) => {
    let labels = getLabels(modeComplexite);
    return {
        labels: projection.labels,
        datasets: _.map([
            {
                label: "Nombre de tickets potentiellement créés",
                key: "newTickets",
                borderColor: "#d4883b",
                backgroundColor: "#E1AC76",
                type: 'bar',
                stack: 'backlog',
                order: 2
            },
            {
                key: "velocitePlanned",
                labelKey: "projection",
                borderColor: "#42526e",
                backgroundColor: "#7094d3",
                type: 'bar',
                stack: 'backlog',
                order: 2
            },
            {
                key: "velocite",
                labelKey: "velocite",
                borderColor: "#15C99A",
                backgroundColor: "#1decb5",
                type: 'line',
                stack: 'capacite',
                order: 0
            }
        ], (config) => ({
            label: config.labelKey ? labels.projection[config.labelKey] : config.label,
            data: projection[config.key],
            borderColor: config.borderColor,
            backgroundColor: config.backgroundColor,
            type: config.type,
            stack: config.stack,
            order: config.order
        }))
    };
}