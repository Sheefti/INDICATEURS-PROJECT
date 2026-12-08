'use client';

import { useState, useEffect, useMemo } from 'react';
import { useProject, useSprints, useEtats, useAllTickets, useGetTicketsCreateAndAddDuringSprint, useTicketsBySprint } from '../hooks/useApi';
import { getBurnUpVersions } from '../services/BurnUpVersionService.js';
import { getDebits, getTableauDebitsSujetsCrees } from '../services/DebitsService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function BurnUpVersionChart({ projectKey, version, module2tier=false, visible=true, keyDashboard="burnUpVersion" }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
  const [ confianceLevel, setConfianceLevel] = useState(0.85);
  const [ lastFuturSprints, setLastFuturSprints ] = useState(null);
  const { data: dataSprint, isLoading: sprintsIsLoading} = useSprints(projectKey, {
    board: project?.board,
    originBoardId: project?.originBoardId,
    ignoreSprints: project?.ignoreSprints,
    enabled: !!project?.board
  });

  useEffect(() => {
      if (_.size(_.get(dataSprint, "sprints", []))>0) {
        let value = _.filter(dataSprint?.sprints, sprint => {
          return sprint.state !== "closed";
        });
        setLastFuturSprints(value);
      } else {
        setLastFuturSprints([]);
      }
  }, [dataSprint]);

  const { data: ticketsBySprint, isLoading: ticketsBySprintIsLoading, error: errorUseTicketsBySprint } = useTicketsBySprint(project?.projectJiraKey,
    {
      sprints:lastFuturSprints,
      filtreSupp:project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      projectKey:projectKey,
      enabled: !!project?.projectJiraKey && _.size(lastFuturSprints)>0,
    },
  );

  const { data: ticketsCreateAndAddDuringSprint, isLoading: ticketsCreateAndAddDuringSprintIsLoading, error:errorUseGetTicketsCreateAndAddDuringSprint } = useGetTicketsCreateAndAddDuringSprint(projectKey,
  {
    filtreSupp: project?.filtreSupp,
    filtreAdd:configuration?.filtre.filtreAdd,
    board: project?.board,
    days:configuration?.fluxConfig?.leadTimeForDay*2,
    ignoreSprints: project?.ignoreSprints,
    projectKey: projectKey,
    projectJiraKey:project?.projectJiraKey,
    enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
  });

  const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
  {
    filtreSupp: project?.filtreSupp,
    filtreAdd:configuration?.filtre.filtreAdd,
    projectKey: projectKey,
    enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
  });

  const { data: etats, isLoading: etatsIsLoading, error: errorUseEtats } = useEtats();

  const debits = useMemo(() => {
    if (!tickets || !project) return [];
    const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 60);
    return getDebits(tickets, project, configuration, leadTimeForDay);
  }, [tickets, project, configuration?.fluxConfig?.leadTimeForDay, configuration?.fluxConfig?.withDivisionDEV,]);

  const debitSujetsCreesDansSprint = useMemo(() => {
    if (!ticketsCreateAndAddDuringSprint || !project) return [];
    const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 60);
    return getTableauDebitsSujetsCrees(ticketsCreateAndAddDuringSprint, project, leadTimeForDay);
  }, [ticketsCreateAndAddDuringSprint, project, configuration?.fluxConfig?.leadTimeForDay]);

  const dataChartBurnUpVersion = useMemo(() => {
    if (etats && dataSprint && project) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      const withDivisionDEV = _.get(configuration, "fluxConfig.withDivisionDEV", false);
      const showVersionMoreXTickets = _.get(configuration, "versionConfig.showVersionMoreXTickets", 10);
      const withWeekEnd = _.get(project, "withWeekEnd", false);
      let burnUpVersion = getBurnUpVersions(version, ticketsBySprint, etats, debits, withDivisionDEV, withWeekEnd, showVersionMoreXTickets, debitSujetsCreesDansSprint, confianceLevel);
      return generateDataChartBurnUpVersion(burnUpVersion);
    }
    return null;
  }, [ticketsBySprint, project, etats, dataSprint, tickets, debits, debitSujetsCreesDansSprint, configuration?.fluxConfig?.withDivisionDEV, configuration?.versionConfig.showVersionMoreXTickets, confianceLevel]);

  if (projectIsLoading || ticketsBySprintIsLoading || allTicketsIsLoading || version === null || dataChartBurnUpVersion === null) {
    return (
      <DashboardCard id={keyDashboard} visible={visible} modeDemi={false} titre={`Avancement de la version ${version.name}`}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard id={keyDashboard} visible={visible} modeDemi={false} titre={`Avancement de la version ${version.name}`}>
      <div className={styles.chart}>
        <div className={styles.confianceControls}>
          <div className={styles.rangeControls}>
            {[50, 70, 85, 90, 95].map((value) => {
              const current = value/100;
              const isActive = confianceLevel === current;
              var label = value + "%";
              return (
                <button key={value} onClick={() => setConfianceLevel(current)} className={`${styles.btn} ${isActive ? styles.active : ""}`}> {label} </button>
              );
            })}
          </div>
        </div>
        <LazyRender>
        <ChartContainer type="line" data={dataChartBurnUpVersion.data} options={dataChartBurnUpVersion.options} showFilter={true}/>
        </LazyRender>
      </div>
    </DashboardCard>
  );
}

const generateDataChartBurnUpVersion = (burnUpVersion) => {
  const dateRecetteMetier = _.get(burnUpVersion, "dateRecetteMetier");
  const datePrex = _.get(burnUpVersion, "datePrex");
  const dateProd = _.get(burnUpVersion, "dateProd");
  const positionDateRecetteMetier = _.indexOf(_.get(burnUpVersion, "labels", []), dateRecetteMetier);
  const positionDatePrex = _.indexOf(_.get(burnUpVersion, "labels", []), datePrex);
  const positionDateProd = _.indexOf(_.get(burnUpVersion, "labels", []), dateProd);
  const datasetDone = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "En att de MEP";
  });
  const datasetRecette = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Recette";
  });
  const datasetBacklogRecette = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Backlog recette";
  });
  const datasetEnCours = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "En cours";
  });
  const datasetAFaire = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Backlog";
  });
  const datasetAnalyse = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Analyse";
  });
  const datasetPlanification = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Planification";
  });
  const datasetProjectionMax = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "ProjectionMax";
  });
  const datasetProjectionMin = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "ProjectionMin";
  });
  const datasetCreation = _.find(_.get(burnUpVersion, "datasets", []), data => {
    return _.get(data, "label") === "Création";
  });
  return {
    versionId: _.get(burnUpVersion, "versionId"),
    versionName: _.get(burnUpVersion, "versionName"),
    data:{
      labels: _.get(burnUpVersion, "labels"),
      datasets:[
        {
          label: _.get(datasetDone, "label", []),
          data: _.get(datasetDone, "data", []),
          borderColor: "#21ebcc",
          backgroundColor: "#81F7E5",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
        {
          label: _.get(datasetProjectionMin, "label", []),
          data: _.get(datasetProjectionMin, "data", []),
          borderColor: "#74E2D2",
          backgroundColor: "#d4fff9",
          fill: false,
          cubicInterpolationMode: 'default',
          borderDash: [5, 5],
          tension: 0
        },
        {
          label: _.get(datasetProjectionMax, "label", []),
          data: _.get(datasetProjectionMax, "data", []),
          borderColor: "#74E2D2",
          backgroundColor: "#d4fff9",
          fill: false,
          cubicInterpolationMode: 'default',
          borderDash: [5, 5],
          tension: 0
        },
        {
          label: _.get(datasetBacklogRecette, "label", []),
          data: _.get(datasetBacklogRecette, "data", []),
          borderColor: "#9AE3E6",
          backgroundColor: "#A9F8FB",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
        {
          label: _.get(datasetEnCours, "label", []),
          data: _.get(datasetEnCours, "data", []),
          borderColor: "#A4C7E6",
          backgroundColor: "#b5d2ec",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
        {
          label: _.get(datasetPlanification, "label", []),
          data: _.get(datasetPlanification, "data", []),
          borderColor: "#BDD8E6",
          fill: true,
          cubicInterpolationMode: 'default',
          borderDash: [5, 5],
          tension: 0
        },
        {
          label: _.get(datasetAFaire, "label", []),
          data: _.get(datasetAFaire, "data", []),
          borderColor: "#d9e856",
          backgroundColor: "#fdf5cd",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
        {
          label: _.get(datasetAnalyse, "label", []),
          data: _.get(datasetAnalyse, "data", []),
          borderColor: "#c28865",
          backgroundColor: "#e8b89b",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
        {
          label: _.get(datasetCreation, "label", []),
          data: _.get(datasetCreation, "data", []),
          borderColor: "#CAB4CE",
          backgroundColor: "#DEC5E3",
          fill: true,
          cubicInterpolationMode: 'default',
          tension: 0
        },
      ]
    },
    options:{
      animation: false,
      responsive: true,
      plugins: {
        title: {
          display: false,
          text: `Burnup Chart Version`,
        },
        tooltip: {
          mode: "index",
          intersect: false,
          callbacks: {
            label: function(context) {
              if (context.dataset.label === "Projection de fin") {
                return `Fin projetée : ${projectedEndDate}`;
              }
              return `${context.dataset.label}: ${Math.round(context.raw)}`;
            },
          },
        },
        annotation: {
          annotations: {
            dateRecetteMetier: {
              type: "line",
              xMin: positionDateRecetteMetier,
              xMax: positionDateRecetteMetier,
              borderColor: "rgba(255, 190, 0)",
              borderWidth: 2,
              borderDash: [5, 5],
              label: {
                content: `Date recette métier : ${dateRecetteMetier}`,
                display: true,
                position: "start",
                backgroundColor: "rgba(255, 190, 0)",
                color: "#fff",
                yAdjust: -20
              },
            },
            datePrex: {
              type: "line",
              xMin: positionDatePrex,
              xMax: positionDatePrex,
              borderColor: "rgba(255, 95, 0)",
              borderWidth: 2,
              borderDash: [5, 5],
              label: {
                content: `Date PREX : ${datePrex}`,
                display: true,
                position: "start",
                backgroundColor: "rgba(255, 95, 0)",
                color: "#fff",
                yAdjust: -60
              },
            },
            dateProd: {
              type: "line",
              xMin: positionDateProd,
              xMax: positionDateProd,
              borderColor: "rgba(255, 0, 0)",
              borderWidth: 2,
              borderDash: [5, 5],
              label: {
                content: `Date PROD : ${dateProd}`,
                display: true,
                position: "start",
                backgroundColor: "rgba(255, 0, 0)",
                color: "#fff",
                yAdjust: -100
              },
            },
          },
        },
        zoom: {
          zoom: {
            wheel: {
              enabled: false,
            },
            drag: {
              enabled: true,
            },
            mode: 'x',
          },
          pan: {
            enabled: true,
            mode: 'x',
          }
        }
      },
      interaction: {
        mode: "nearest",
        axis: "x",
        intersect: false,
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Date",
          },
        },
        y: {
          title: {
            display: true,
            text: "Nombre de tickets",
          },
          beginAtZero: true,
        },
      },
    }
  };
}