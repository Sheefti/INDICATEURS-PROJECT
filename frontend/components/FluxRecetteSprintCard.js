'use client';

import { useEffect, useState } from 'react';
import { useProject, useTicketsSprint } from '../hooks/useApi';
import { getFluxRecetteSprint } from '../services/FluxRecetteSprintService.js';
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useConfig } from "@/app/context/ConfigContext";
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function FluxRecetteSprintCard({projectKey, visible=true }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
  const [ dataChartFluxRecette, setDataChartFluxRecette] = useState(null);
  const selectedSprintId = _.get(configuration, "sprintConfig.selectedSprintId");
  const lastSprints = _.get(configuration, "sprintConfig.lastSprints", []);
  const sprint = _.find(lastSprints, s => {return s.id === selectedSprintId;});
  const { data: ticketsSprint, isLoading: ticketsSprintIsLoading, error: errorUseTicketsSprint } = useTicketsSprint(project?.projectJiraKey,
    {
      sprintId:_.get(configuration, "sprintConfig.selectedSprintId"),
      filtreSupp:project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      projectKey:projectKey,
      enabled: !!project?.projectJiraKey && !!sprint?.id,
    },
  );

  useEffect(() => {
    if (sprint && ticketsSprint && project && configuration) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      let flux = getFluxRecetteSprint(ticketsSprint?.ticketsForSprint, sprint, project);
      setDataChartFluxRecette(generateDataChartFluxRecette(flux));
    } else {
      setDataChartFluxRecette(null);
    }
  }, [sprint, ticketsSprint, project, configuration.sprintConfig.selectedSprintId]);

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

  if (projectIsLoading || ticketsSprintIsLoading) {
    return (
      <DashboardCard id="fluxRecetteSprint" visible={visible} modeDemi={true}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority />
        </div>
      </DashboardCard>
    );
  }
  
  if (errorUseTicketsSprint) {
    return (
      <DashboardCard id="fluxRecetteSprint" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <div>Erreur : {errorUseTicketsSprint.message}</div>
        </div>
      </DashboardCard>
    );
  }

  if(dataChartFluxRecette){
    return (
      <DashboardCard id="fluxRecetteSprint" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <LazyRender>
            <ChartContainer type="line" data={dataChartFluxRecette} options={chartOptions} />
          </LazyRender>
        </div>
      </DashboardCard>
    );
  }
  return (<></>)
}

const generateDataChartFluxRecette = (fluxRecette) => {
    const labels = {
                    backlog:"Tickets Backlog de Recette",
                    enCours:"Tickets En cours de Recette",
                    valides:"Tickets Validés",
                    backlogCumules:"Tickets Backlog de Recette cumulés",
                    bloques:"Tickets Recette blockés"
                };
    return {
        labels: fluxRecette.labels,
        datasets: _.map([
            {
                key: "backlog",
                labelKey: "backlog",
                color: "#42526e"
            },
            {
                key: "encours",
                labelKey: "enCours",
                color: "#0052cc"
            },
            {
                key: "termine",
                labelKey: "valides",
                color: "#00875a"
            },
            {
                key: "backlogCumulee",
                labelKey: "backlogCumules",
                color: "#939ba9"
            }
            /*
            {
                key: "blocked",
                labelKey: "bloques",
                color: "#FFD133"
            }*/
            ], (config) => ({
                label: labels[config.labelKey],
                data: fluxRecette[config.key],
                borderColor: config.color,
                fill: false,
                cubicInterpolationMode: 'default'
            })
        )
    };
}