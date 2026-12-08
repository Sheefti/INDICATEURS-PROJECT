'use client';

import { useEffect, useState } from 'react';
import { useProject, useAllTickets, useEtats } from '../hooks/useApi';
import { getFluxMacro } from '../services/FluxMacroService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

// ✅ Charge ChartContainer dynamiquement
const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function FluxMacroCard({ projectKey, filtreAnoInc=false, modeDemi=false, visible=true }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
  const [ dataChartFluxMacro, setDataChartFluxMacro] = useState(null);
  const { data: allTickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
    {
      filtreSupp:project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      projectKey:projectKey,
      enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
  });

  const { data: etats, isLoading: etatsIsLoading, error: errorUseEtats } = useEtats();

  useEffect(() => {
    if (allTickets && etats && project && configuration) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      var tickets = allTickets;
      if(filtreAnoInc){
        const confAnomalie = _.get(project, "anomalie", []);
        const confIncident = _.get(project, "incident", []);
        tickets = _.filter(tickets, ticket => {
          let type = _.get(ticket, "issuetype.name");
          return confIncident.includes(type) || confAnomalie.includes(type);
        });
      }
      let fluxMacro = getFluxMacro(tickets, project, etats, configuration);
      setDataChartFluxMacro(generateDataChartFluxMacro(fluxMacro));
    } else {
      setDataChartFluxMacro(null);
    }
  }, [allTickets, project, etats, configuration.fluxConfig.withDivisionDEV, configuration.fluxConfig.labelDivisionDev, configuration.fluxConfig.fluxOverDay]);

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
        display: true,
        title: {
          display: false,
          text: 'Value'
        }
      }
    }
  };

  if (projectIsLoading || allTicketsIsLoading || etatsIsLoading) {
    return (
      <DashboardCard id="suiviFlux" visible={visible} modeDemi={true}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
        <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
      </div>
      </DashboardCard>
    );
  }
  if (errorUseAllTickets || errorUseEtats) {
    var error;
    if(errorUseAllTickets){
      error = errorUseAllTickets;
    }else{
      error = errorUseEtats;
    }
    return (
      <DashboardCard id="suiviFlux" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <div>Erreur : {error.message}</div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard id="suiviFlux" visible={visible} modeDemi={true}>
      <div className={styles.chart}>
        <LazyRender>
          <ChartContainer type="line" data={dataChartFluxMacro} options={chartOptions} />
        </LazyRender>
      </div>
    </DashboardCard>
  );
}

const generateDataChartFluxMacro = (suiviFluxMacro) => {
  return {
    labels: suiviFluxMacro.labels,
    datasets: _.map(suiviFluxMacro.flux, (flux) => ({
      label: flux.label,
      data: flux.value,
      borderColor: flux.color,
      fill: false,
      cubicInterpolationMode: 'default'
    }))
  };
}