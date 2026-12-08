'use client';

import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { useProject, useAllTickets, useGetLastVersions } from '../hooks/useApi';
import { useConfig } from "@/app/context/ConfigContext";
import { getIncAferLivraisonProd } from '../services/IncAferLivraisonProdService.js';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function NbIncidentsAfterVersionCard({ projectKey, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });
    const { data: lastVersions, isLoading: lastVersionsIsLoading, error: errorUseGetLastVersions } = useGetLastVersions(projectKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectJiraKey: project?.projectJiraKey,
            nbVersions:configuration?.versionConfig.nbLastVersionLoad,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });

    const incAferLivraisonProd = useMemo(() => {
        if (!tickets || !lastVersions || !project) return [];

        const showVersionMoreXTickets = _.get(configuration, "versionConfig.showVersionMoreXTickets", 10);
        return getIncAferLivraisonProd(tickets, lastVersions, project, showVersionMoreXTickets);
    }, [tickets, lastVersions, project, configuration.versionConfig.showVersionMoreXTickets]);

    const dataChart = useMemo(() => {
        if(!incAferLivraisonProd) return null;
        return {
            labels: _.map(incAferLivraisonProd, value => (value.nameVersion)),
            datasets: [{
                label: "Nombre incidents Semaine 1",
                data: _.map(incAferLivraisonProd, (value) => (value.nbIncS1)),
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgba(255, 99, 132)',
                borderWidth: 1
            },
            {
                label: "Nombre incidents Semaine 2",
                data: _.map(incAferLivraisonProd, (value) => (value.nbIncS2)),
                backgroundColor: 'rgba(255, 161, 99, 0.2)',
                borderColor: 'rgba(255, 161, 9)',
                borderWidth: 1
            },
            {
                label: "Nombre incidents par ticket livré dans la version",
                data: _.map(incAferLivraisonProd, (value) => (value.nbIncParTicketInVersion)),
                backgroundColor: 'rgba(180, 99, 255, 0.2)',
                borderColor: 'rgba(180, 99, 255)',
                borderWidth: 1
            }]
        };
    }, [incAferLivraisonProd]);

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
                    display: true,
                    text:`Version contenant au moins ${configuration.versionConfig.showVersionMoreXTickets} tickets`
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

    if (projectIsLoading || allTicketsIsLoading || lastVersionsIsLoading || dataChart === null) {
        return (
            <DashboardCard id="incAfterLivraison" visible={visible} modeDemi={false}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                    <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority />
                </div>
            </DashboardCard>
        );
    }

    if (errorUseAllTickets || errorUseGetLastVersions) {
        var error;
        if(errorUseAllTickets){
            error = errorUseAllTickets;
        }else{
            error = errorUseGetLastVersions;
        }
        return (
            <DashboardCard id="incAfterLivraison" visible={visible} modeDemi={false}>
                <div className={styles.chart}>
                    <div>Erreur : {error.message}</div>
                </div>
            </DashboardCard>
        );
    }

    return(
        <DashboardCard id="incAfterLivraison" visible={visible} modeDemi={false}>
            <div className={styles.chart}>
                <LazyRender>
                    <ChartContainer type="bar" data={dataChart} options={chartOptions} />
                </LazyRender>
            </div>
        </DashboardCard>
    );
}