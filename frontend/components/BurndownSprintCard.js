'use client';

import { useEffect, useState, useMemo } from 'react';
import { useProject, useSprints, useTicketsSprint } from '../hooks/useApi';
import { getBurndownSprint } from '../services/BurndownSprintService.js';
import { getLabels } from '../services/LabelChartService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function BurndownSprintCard({projectKey, visible=true }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
  const selectedSprintId = _.get(configuration, "sprintConfig.selectedSprintId");
  const lastSprints = _.get(configuration, "sprintConfig.lastSprints", []);
  const sprint = _.find(lastSprints, s => {
          return s.id === selectedSprintId;
      });

  const { data: ticketsSprint, isLoading: ticketsSprintIsLoading, error: errorUseTicketsSprint } = useTicketsSprint(project?.projectJiraKey,
    {
      sprintId:_.get(configuration, "sprintConfig.selectedSprintId"),
      filtreSupp:project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      projectKey:projectKey,
      enabled: !!project?.projectJiraKey && !!sprint?.id,
    },
  );

  const dataChartBurndown = useMemo(() => {
    if (sprint && ticketsSprint && project && configuration) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      let burndown = getBurndownSprint(ticketsSprint?.ticketsForSprint, ticketsSprint?.ticketsAddingInSprint, ticketsSprint?.ticketsRemoveInSprint,
        ticketsSprint?.ticketsAnoAndIncidentAddingInSprint, sprint, project, configuration);
      const modeComplexite = _.get(configuration, "sprintConfig.modeComplexite", false);
      return generateDataChartBurndown(burndown, modeComplexite);
    }
    return []
  }, [sprint, ticketsSprint, project, configuration.sprintConfig.offsetTicketBySprint, configuration.sprintConfig.modeComplexite,
    configuration.sprintConfig.stopSprint, configuration.sprintConfig.selectedSprintId]);

  const chartOptions = {
    responsive: true,
    animation: false,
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
      <DashboardCard id="burdownSprint" visible={visible} modeDemi={true}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
          <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority />
        </div>
      </DashboardCard>
    );
  }
  if (errorUseTicketsSprint && !_.isEmpty(dataChartBurndown)) {
    return (
      <DashboardCard id="burdownSprint" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <div>Erreur : {errorUseTicketsSprint.message}</div>
        </div>
      </DashboardCard>
    );
  }

  if(dataChartBurndown){
    return (
      <DashboardCard id="burdownSprint" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <LazyRender>
            <ChartContainer type="line" data={dataChartBurndown} options={chartOptions} />
          </LazyRender>
        </div>
      </DashboardCard>
    );
  }
  return <></>
}

const generateDataChartBurndown = (burndown, modeComplexite) => {
  let labels = getLabels(modeComplexite);
  return {
    labels: burndown.labels,
    datasets: _.map([
      {
        key: "reel",
        labelKey: "burndownRestant",
        color: "rgb(230, 0, 0)"
      },
      {
        key: "theorique",
        labelKey: "burndownRestantTheorique",
        color: "rgb(0, 153, 255)"
      },
      {
        key: "reelOffset",
        labelKey: "burndownRestantDeduis",
        color: "rgb(255, 204, 204)"
      },
      {
        key: "theoriqueOffset",
        labelKey: "burndownRestantTheoriqueDeduis",
        color: "rgb(204, 235, 255)"
      },
      {
        key: "started",
        labelKey: "burndownNonDemarres",
        color: "#939ba9"
      }
    ], (config) => ({
      label: labels.burndown[config.labelKey],
      data: burndown[config.key],
      borderColor: config.color,
      fill: false,
      cubicInterpolationMode: 'default'
    }))
  };
}