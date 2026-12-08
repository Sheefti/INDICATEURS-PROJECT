'use client';

import { useMemo, useState } from "react";
import { useProject, useAllTickets} from '../hooks/useApi.js';
import { useConfig } from "@/app/context/ConfigContext";
import { getCycleTimeAndPercentil } from '../services/RepartitionCycleTimeService.js';
import _ from 'lodash';
import Image from 'next/image';
import "../public/css/Vignettes.css";
import dynamic from 'next/dynamic';
import LazyRender from "../render/LazyRender.js";
import { subDays } from 'date-fns';
import { isDateMoreRecent } from '../utils/DateUtils';
import DashboardCard from "./DashboardCard.js";
import styles from "../public/css/Card.module.css";

const ChartContainer = dynamic(() => import('./ChartContainer.js'), { ssr: false });
const gaussianKernel = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
const buildDensityCurve = (values) => {
    if (values.length < 2) {
        return [];
    }
    const min = _.min(values);
    const max = _.max(values);
    const bandwidth = ((max - min) / Math.sqrt(values.length)) * 0.5;
    const points = [];
    for (let x = min; x <= max; x += (max - min) / 150) {
        let density = 0;
        for (const value of values) {
            density += gaussianKernel((x - value) / bandwidth);
        }
        density = density / (values.length * bandwidth);
        points.push({x, y: density});
    }
    return points;
};

export default function RepartitionCycleTimeCard({projectKey, modeDemi=false, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
    const [ selectedLabel, setSelectedLabel ] = useState('ALL');
    const [ selectedEpic, setSelectedEpic ] = useState('ALL');
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
    {
        filtreSupp:project?.filtreSupp,
        filtreAdd:configuration?.filtre.filtreAdd,
        projectKey:projectKey,
        enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
    });
    const cycleTimes = useMemo(() => {
        if (tickets) {
            return getCycleTimeAndPercentil(tickets, selectedLabel, selectedEpic, configuration);
        }
    }, [tickets, selectedLabel, selectedEpic, configuration.fluxConfig.leadTimeForDay]);

    const labels = useMemo(() => {
        if(project){
            var labelSLEOK = _.get(project, "labelSLEOK", "SLE-OK");
            var labelSLEKO = _.get(project, "labelSLEKO", "SLE-KO");
            const map = new Map();
            const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 90);
            var dateActuelle = new Date();
            var dateParam = subDays(dateActuelle, leadTimeForDay);
            let filteredTickets = _.filter(tickets, ticket => {
                return _.some(_.get(ticket, "changelogStatus", []), change => {
                    if(!["4", "5"].includes(change.lastEtat))
                        return isDateMoreRecent(change.date, dateParam);
                    return false;
                });
            });
            if (filteredTickets) {
                filteredTickets.forEach(ticket => {
                    if (_.get(ticket, "cyclesTimes.sle.done") && ticket.labels) {
                        ticket.labels.forEach(label => {
                            if(labelSLEOK !== label && labelSLEKO !== label){
                                if(!map.has(label)){
                                    map.set(label, {key:label, name:label, nbTickets:1 });
                                }else{
                                    map.get(label).nbTickets++;
                                }
                            }
                        });
                    }
                });
                return [{
                    key:'ALL',
                    name:'ALL',
                    nbTickets:_.size(_.filter(filteredTickets, ticket => {
                        if(_.get(ticket, "cyclesTimes.sle.done")) return true;
                        return false;
                    }))},
                    ..._.sortBy(Array.from(map.values()), "name")];
            }
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(tickets)}]
    }, [tickets, project, configuration.fluxConfig.leadTimeForDay]);

    const epics = useMemo(() => {
        const map = new Map();
        const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 90);
        var dateActuelle = new Date();
        var dateParam = subDays(dateActuelle, leadTimeForDay);
        let filteredTickets = _.filter(tickets, ticket => {
            return _.some(_.get(ticket, "changelogStatus", []), change => {
                if(!["4", "5"].includes(change.lastEtat))
                    return isDateMoreRecent(change.date, dateParam);
                return false;
            });
        });
        if (filteredTickets) {
            filteredTickets.forEach(ticket => {
                if (_.get(ticket, "cyclesTimes.sle.done") && ticket.epic?.key) {
                    if(!map.has(ticket.epic.key)){
                        map.set(ticket.epic.key, {...ticket.epic, nbTickets:1 });
                    }else{
                        map.get(ticket.epic.key).nbTickets++;
                    }
                }
            });
        }
        return [{
                key:'ALL',
                name:'ALL',
                nbTickets:_.size(_.filter(filteredTickets, ticket => {
                    if(_.get(ticket, "cyclesTimes.sle.done")) return true;
                    return false;})
                )},
            ..._.sortBy(Array.from(map.values()), "name")
        ];
    }, [tickets, configuration.fluxConfig.leadTimeForDay]);

    const density = useMemo(() => buildDensityCurve(_.get(cycleTimes, "data", [])), [cycleTimes]);
    const rugPlot = useMemo(
        () =>
            _.get(cycleTimes, "data", []).map(value => ({x: value, y: -0.003})),
        [cycleTimes]
    );

    const data = useMemo(() => {
        return { datasets: [
            {
                type: "line",
                label: "Distribution",
                data: density,
                borderColor: "#D32F2F",
                borderWidth: 3,
                tension: 0.35,
                pointRadius: 0,
                fill: true,
                backgroundColor: "rgba(211,47,47,0.12)"
            },
            {
                type: "scatter",
                label: "Tickets",
                data: rugPlot,
                pointStyle: "line",
                pointRadius: 8,
                pointHoverRadius: 8,
                borderColor: "#607D8B",
                borderWidth: 2
            }
        ]
    }}, [density, rugPlot]);

    const createLine = (value, color, label, yAdjust = 0, dashed = false) => ({
        type: "line",
        xMin: value,
        xMax: value,
        borderColor: color,
        borderWidth: 2,
        borderDash: dashed ? [6, 6] : [],
        label: {
            display: true,
            content: label,
            yAdjust,
            backgroundColor: color
        }
    });

    const options = useMemo(() => {
        return {
            responsive: true,
            plugins: {
                legend: {
                    display: true
                },
                tooltip: {
                    callbacks: {
                        label(context) {
                            return `${context.parsed.x}`;
                        }
                    }
                },
                annotation: {
                    annotations: {
                        p50: createLine(
                            _.get(cycleTimes, "p50", 0),
                            "#2E7D32",
                            `P50 ${_.get(cycleTimes, "p50", 0).toFixed(1)}j`,
                            60
                        ),
                        p70: createLine(
                            _.get(cycleTimes, "p70", 0),
                            "#1976D2",
                            `P70 ${_.get(cycleTimes, "p70", 0).toFixed(1)}j`,
                            -80
                        ),
                        p85: createLine(
                            _.get(cycleTimes, "p85", 0),
                            "#FB8C00",
                            `P85 ${_.get(cycleTimes, "p85", 0).toFixed(1)}j`,
                            -20
                        ),
                        p90: createLine(
                            _.get(cycleTimes, "p90", 0),
                            "#EF6C00",
                            `P90 ${_.get(cycleTimes, "p90", 0).toFixed(1)}j`,
                            -80
                        ),
                        p95: createLine(
                            _.get(cycleTimes, "p95", 0),
                            "#D32F2F",
                            `P95 ${_.get(cycleTimes, "p95", 0).toFixed(1)}j`,
                            -20
                        ),
                        avg: createLine(
                            _.get(cycleTimes, "moy", 0),
                            "#757575",
                            `Moy ${_.get(cycleTimes, "moy", 0).toFixed(1)}j`,
                            -20,
                            true
                        )
                    }
                }
            },
            scales: {
                x: {
                    type: "linear",
                    title: {
                        display: true,
                        text: "Cycle Time (jours)"
                    },
                    grid: {
                        color: "rgba(0,0,0,0.05)"
                    }
                },
                y: {
                    min: -0.015,
                    ticks: {
                        display: false
                    },
                    grid: {
                        display: false
                    },
                    border: {
                        display: false
                    }
                }
            }
        };
    },[cycleTimes]);

    if (projectIsLoading || allTicketsIsLoading || cycleTimes === null || data === null) {
        return (
            <DashboardCard id="repartitionCycleTime" visible={visible} modeDemi={true} titre={`Répartition du cycle time sur les ${configuration.fluxConfig.leadTimeForDay} derniers jours`}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
                </div>
            </DashboardCard>
        );
    }
    if (errorUseAllTickets) {
        var error;
        if (errorUseAllTickets) {
            error = errorUseAllTickets;
        } else {
            error = sprintsIsLoading;
        }
        return (
            <DashboardCard id="repartitionCycleTime" visible={visible} modeDemi={true} titre={`Répartition du cycle time sur les ${configuration.fluxConfig.leadTimeForDay} derniers jours`}>
                <div className={styles.chart}>
                    <div>Erreur : {error.message}</div>
                </div>
            </DashboardCard>
        );
    }
    return (
        <DashboardCard id="repartitionCycleTime" visible={visible} modeDemi={true} titre={`Répartition du cycle time sur les ${configuration.fluxConfig.leadTimeForDay} derniers jours`}>
            <div className={styles.chart}>
                <div className={styles.filtreConteneur}>
                    <Select label="Etiquettes" value={selectedLabel} options={_.map(labels, label => {return { value: label.key, label: label.name, nbTickets: label.nbTickets }})} onChange={(v) =>
                    setSelectedLabel(v)}/>
                    <Select label="Epics" value={selectedEpic} options={_.map(epics, epic => {return { value: epic.key, label: _.get(epic, "name", epic.key), nbTickets: _.get(epic, "nbTickets") }})}
                    onChange={(v) => setSelectedEpic(v)}/>
                </div>
                <LazyRender>
                    <ChartContainer type="scatter" data={data} options={options} />
                </LazyRender>
            </div>
        </DashboardCard>
    );
}

const Select = ({ label, value, options, onChange }) => (
    <div>
    <label>{label} :</label>
    <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
            <option key={o.value} value={o.value} title={o.value}>
            {o.label.length > 60 ? `${o.label.substring(0, 60)}... (${o.nbTickets})` : `${o.label} (${o.nbTickets})`}
            </option>
        ))}
    </select>
    </div>
);