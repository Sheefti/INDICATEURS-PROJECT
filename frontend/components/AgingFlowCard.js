"use client";

import { useMemo, useState, useRef } from 'react';
import { useProject, useAllTickets, useEtats } from '../hooks/useApi';
import { useConfig } from "@/app/context/ConfigContext";
import { getAgingFlow } from '../services/AgingFlowService.js';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import DashboardCard from "./DashboardCard.js";
import AgeInformationsTicketCard from "./AgeInformationsTicketCard.js";
import styles from "../public/css/Card.module.css";
import _ from 'lodash';

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });

export default function AgingFlowCard({projectKey, modeDemi=false, visible=true }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
  const [openPanel, setOpenPanel] = useState(false); // Etat open panel
  const [ticket, setTicket] = useState(null);
  const modalRef = useRef(null);

  const getTicketColor = (ticket) => {
    const idx = _.map(stages, stage => stage.code).indexOf(ticket.status.etat);
    if (ticket.age <= p50[idx]) {
      return "#2ecc71";
    }

    if (ticket.age <= p70[idx]) {
      return "#f39c12";
    }

    if (ticket.age <= p85[idx]) {
      return "#e74c3c";
    }

    return "#4e1f19";
  };

  const handleTicketClick = (ticket) => {
    setTicket(ticket);
    setOpenPanel(true);
  };

  const ticketCursorPlugin = {
    id: "ticketCursor",
    afterEvent(chart, args) {
      const points = chart.getElementsAtEventForMode(args.event, "nearest", { intersect: true }, false);
      chart.canvas.style.cursor = points.length > 0 ? "pointer" : "default";
    }
  };

  const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey, {
    filtreSupp: project?.filtreSupp,
    filtreAdd:configuration?.filtre.filtreAdd,
    projectKey: projectKey,
    enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
  });

  const { data: etats, isLoading: etatsIsLoading, error: errorUseEtats } = useEtats();

  const agingFlow = useMemo(() => {
    if (project && configuration && tickets && etats) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      return getAgingFlow(tickets, etats, configuration);
    }
    return null;
  }, [tickets, project, configuration.fluxConfig.withDivisionDEV, configuration.fluxConfig.labelDivisionDev, configuration.fluxConfig.leadTimeForDay]);

  const stages = useMemo(() => {
    if(agingFlow){
      return agingFlow.stages;
    }
  }, [agingFlow]);

  const p50 = useMemo(() => {
    if(agingFlow){
      return agingFlow.percentil.p50;
    }
  }, [agingFlow]);

  const p70 = useMemo(() => {
    if(agingFlow){
      return agingFlow.percentil.p70;
    }
  }, [agingFlow]);

  const p85 = useMemo(() => {
    if(agingFlow){
      return agingFlow.percentil.p85;
    }
  }, [agingFlow]);

  const openTickets = useMemo(() => {
    if(agingFlow){
      return agingFlow.tickets;
    }
  }, [agingFlow]);

  const maxValue = useMemo(() => {
    if(agingFlow){
      return Math.max(
        ...agingFlow.percentil.p85,
        ...agingFlow.tickets.map(t => t.age)
      ) * 1.05;
    }
  }, [agingFlow]);

  const dataAndOptionChart = useMemo(() => {
    if(agingFlow && openTickets && stages && p50 && p70 && p85){
      return {
        data :{
          datasets:[
            {
              type: 'line',
              stepped: true,
              label: "P50",
              data: p50.map((y, x) => ({ x, y })),
              borderColor: "#2ecc71",
              backgroundColor: "rgba(46,204,113,0.25)",
              fill: true,
              tension: 0.3,
              borderWidth: 3,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
            {
              type: 'line',
              stepped: true,
              label: "P70",
              data: p70.map((y, x) => ({ x, y })),
              borderColor: "#f39c12",
              backgroundColor: "rgba(243,156,18,0.25)",
              fill: "-1",
              tension: 0.3,
              borderWidth: 3,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
            {
              type: 'line',
              stepped: true,
              label: "P85",
              data: p85.map((y, x) => ({ x, y })),
              borderColor: "#e74c3c",
              backgroundColor: "rgba(231,76,60,0.25)",
              fill: "-1",
              tension: 0.3,
              borderWidth: 3,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
            {
              type: 'line',
              label: 'OVER_P85',
              data: p85.map((_, x) => ({
                x,
                y: maxValue
              })),
              borderColor: 'transparent',
              backgroundColor: 'rgba(112, 4, 4, 0.12)',
              fill: '-1',
              stepped: true,
              pointRadius: 0,
              pointHoverRadius: 0
            },
            {
              type: 'scatter',
              label: "Tickets en cours",
              data: openTickets.map((ticket) => ({
                x: _.map(stages, stage => { return stage.code;}).indexOf(ticket.status.etat) +  (Math.random()/2 + 0.25),
                y: ticket.age,
                ticket
              })),
              showLine: false,
              pointRadius: 8,
              pointHoverRadius: 10,
              pointBackgroundColor: openTickets.map(getTicketColor),
              pointBorderColor: "#FFFFFF",
              pointBorderWidth: 2
            }
          ]
        },
        options:{
          responsive: true,
          interaction: {
            mode: "nearest",
            intersect: false
          },
          onClick: (event, elements, chart) => {
            if (!elements.length) {
              return;
            }
            const element = elements[0];
            const dataset = chart.data.datasets[element.datasetIndex];
            if (dataset.label !== "Tickets en cours") {
              return;
            }
            const point = dataset.data[element.index];
            handleTicketClick(point.ticket);
          },
          plugins: {
            legend: {
              position: "top"
            },
            tooltip: {
              callbacks: {
                title(context) {
                  const x = context[0].parsed.x;
                  return "Age : " + stages[parseInt(x)].label;
                },
                label(context) {
                  const raw = context.raw;
                  if (raw.ticket) {
                    return `${raw.ticket.key} : ${roundNumber(raw.y)} jours`;
                  }
                  return `${context.dataset.label} : ${roundNumber(raw.y)} jours`;
                }
              }
            }
          },
          scales: {
            x: {
              type: "linear",
              min: 0,
              max: stages.length - 1,
              ticks: {
                callback(value) {
                  if ((value % 1) !== 0.5) {
                    return "";
                  }
                  const index = Math.floor(value);
                  return stages[index]?.label || "";
                }
              },
              title: {
                display: true,
                text: "Étape du flux"
              }
            },
            y: {
              beginAtZero: true,
              max:maxValue,
              title: {
                display: true,
                text: "Âge cumulé (jours)"
              }
            }
          }
        }
      }
    }
  },[agingFlow, openTickets, stages, p50, p70, p85]);

  const closePanel = () => {
    setOpenPanel(false);
  };

  const handleClickOutside = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) {
      closePanel();
    }
  };

  if (projectIsLoading || allTicketsIsLoading || etatsIsLoading || agingFlow === null) {
    return (
      <DashboardCard id="agingFlow" visible={visible} modeDemi={modeDemi}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
          <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority />
        </div>
      </DashboardCard>
    );
  }
  if (errorUseAllTickets && !_.isEmpty(data)) {
    return (
      <DashboardCard id="agingFlow" visible={visible} modeDemi={modeDemi}>
        <div className={styles.chart}>
          <div>Erreur : {errorUseTicketsSprint.message}</div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard id="agingFlow" visible={visible} modeDemi={modeDemi}>
      <div className={styles.chart}>
        <LazyRender>
          <ChartContainer type="scatter" data={dataAndOptionChart.data} options={dataAndOptionChart.options} plugins={[ticketCursorPlugin]}/>
        </LazyRender>
      </div>
      {
        openPanel && (
        <div className="overlay" onClick={handleClickOutside}>
          <div className="modal large config-modal" ref={modalRef}>
            <button className="close-btn" onClick={closePanel}> ✕ </button>
            <AgeInformationsTicketCard ticket={ticket} stages={stages.slice(0, -1)} p50={p50} p70={p70} p85={p85}/>
          </div>
        </div>
      )}
    </DashboardCard>
  );
}

const roundNumber = (num) => Math.round(num * 10) / 10;