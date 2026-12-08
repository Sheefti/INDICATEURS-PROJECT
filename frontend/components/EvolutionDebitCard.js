'use client';

import { useState, useEffect} from 'react';
import { useProject, useAllTickets } from '../hooks/useApi';
import { getSumDebits } from '../services/EvolutionDebitService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

// ✅ Charge ChartContainer dynamiquement
const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function EvolutionDebitCard({projectKey, modeDemi=false, visible=true}) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
    const [moyDebits, setMoyDebits] = useState(null);
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
    {
        filtreSupp: project?.filtreSupp,
        filtreAdd:configuration?.filtre.filtreAdd,
        projectKey: projectKey,
        enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
    });

    useEffect(() => {
        const worker = new Worker(new URL("../workers/EvolutionDebitWorker.worker.js", import.meta.url));
        const withDivisionDEV = _.get(configuration, "configuration.fluxConfig.withDivisionDEV", false);
        const labelDivisionDev = _.get(configuration, "configuration.fluxConfig.labelDivisionDev", "Code Revue");
        worker.postMessage({tickets, withDivisionDEV, labelDivisionDev});
        worker.onmessage = (event) => {
            const chartData = generateDataChartCumulativeDebit(event.data);
            setMoyDebits(chartData);
        };
        return () => worker.terminate();
    }, [tickets, configuration?.fluxConfig?.withDivisionDEV, configuration?.fluxConfig?.labelDivisionDev]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: true,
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
                min: 0,
                display: true,
                title: {
                    display: true,
                    text: 'Nombre de tickets'
                }
            }
        }
    };

    if (projectIsLoading || allTicketsIsLoading || !moyDebits) {
        return (
            <DashboardCard id="evolMoyDebit" visible={visible} modeDemi={false}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority/>
                </div>
            </DashboardCard>
        );
    }
    if (errorUseAllTickets) {
        return (
            <DashboardCard id="evolMoyDebit" visible={visible} modeDemi={false}>
                <div className={styles.chart}>
                    <div>Erreur : {errorUseAllTickets.message}</div>
                </div>
            </DashboardCard>
        );
    }
    return (
        <DashboardCard id="evolMoyDebit" visible={visible} modeDemi={false}>
            <div className={styles.chart}>
                <LazyRender>
                <ChartContainer type="line" data={moyDebits} options={chartOptions} />
                </LazyRender>
            </div>
        </DashboardCard>
    );
}

const generateDataChartCumulativeDebit = (dataSums) => {
  return {
    labels: dataSums.labels,
    datasets: _.map(dataSums.sums, (sum) => ({
      label: sum.label,
      data: sum.value,
      borderColor: sum.color,
      fill: false,
      cubicInterpolationMode: 'default'
    }))
  };
}