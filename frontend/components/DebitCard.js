'use client';

import { useEffect, useState } from 'react';
import { useProject, useAllTickets } from '../hooks/useApi';
import { getDebits } from '../services/DebitsService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function DebitCard({ projectKey, modeDemi=false, visible=true  }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
  const [dataChartDebits, setDataChartDebits] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
    {
      filtreSupp: project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      projectKey: projectKey,
      enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
    });

  useEffect(() => {
    if (tickets) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 60);
      let debits = getDebits(tickets, project, configuration, leadTimeForDay);
      setDataChartDebits(generateDataChartDebits(debits.debitsX));
    } else {
      setDataChartDebits(null);
    }
  }, [tickets, project, configuration, configuration.fluxConfig.leadTimeForDay, configuration.fluxConfig.withDivisionDEV, configuration.fluxConfig.labelDivisionDev]);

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

  if (projectIsLoading || allTicketsIsLoading) {
    return (
      <DashboardCard id="debits" visible={visible} modeDemi={true}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
        </div>
      </DashboardCard>
    );
  }
  if (errorUseAllTickets) {
    return (
      <DashboardCard id="debits" visible={visible} modeDemi={true}>
        <div className={styles.chart}>
          <div>Erreur : {errorUseAllTickets.message}</div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard id="debits" visible={visible} modeDemi={true}>
      <div className={styles.chart}>
        <LazyRender>
        <ChartContainer type="bar" data={dataChartDebits} options={chartOptions} />
        </LazyRender>
      </div>
    </DashboardCard>
  );
}

const generateDataChartDebits = (debits) => {
  let dates = _.get(debits, "debitRecetteDone.data.tableauDebits.dates", []);
  return {
    labels: dates,
    datasets: _.map(debits, (debit) => ({
      label: debit.label,
      data: debit.data.tableauDebits.debits,
      backgroundColor: debit.backgroundColor,
      borderColor: debit.color,
      borderWidth: 1
    }))
  };
}