"use client";

import { useState, useMemo } from "react";
import styles from "../public/css/Card.module.css";
import { useProject, useAllTickets, useTicketsSprint } from '../hooks/useApi.js';
import { getLeadTime } from '../services/LeadTimeService.js';
import { findLateTicketsByPercentile } from '../services/DepassementCycleTimeSprintService.js';
import _ from 'lodash';
import Image from 'next/image';
import { useConfig } from "@/app/context/ConfigContext";
import { ShieldX, Tag, Layers, Clock3 } from "lucide-react";
import { getNumberDayOffWorkBetweenTwoDates, getMillisecondsForOneDay } from "../utils/DateUtils.js";
import DashboardCard from "./DashboardCard.js";

const URL_JIRA = process.env.NEXT_PUBLIC_URL_JIRA;

export default function DepassementCycleTime({ projectKey, mode, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const [filter, setFilter] = useState("p70");
    const [ selectedLabel, setSelectedLabel ] = useState('ALL');
    const [ selectedEpic, setSelectedEpic ] = useState('ALL');
    const selectedSprintId = _.get(configuration, "sprintConfig.selectedSprintId");
    const lastSprints = _.get(configuration, "sprintConfig.lastSprints", []);
    const sprint = _.find(lastSprints, s => {
        return s.id === selectedSprintId;
    });

    const { data: allTickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });

    const { data: ticketsSprint, isLoading: ticketsSprintIsLoading, error: errorUseTicketsSprint } = useTicketsSprint(project?.projectJiraKey,
        {
            sprintId: _.get(configuration, "sprintConfig.selectedSprintId"),
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey && !!sprint?.id,
        },
    );

    const columns = useMemo(() => {
        const withDivisionDEV = _.get(configuration, "fluxConfig.withDivisionDEV", false);
        const labelDivisionDev = _.get(configuration, "fluxConfig.labelDivisionDev", "Code Revue");
        return [
            {
                "label":"Analyse",
                "code":"-2"
            },
            {
                "label":"Affinage",
                "code":"-1"
            },
            {
                "label":"Backlog Sprint",
                "code":"0"
            },
            {
                "label":"En cours",
                "code":"1"
            },
            ...(withDivisionDEV ? [{  "label":labelDivisionDev, "code":"1.1" }] : []),
            {
                "label":"Backlog de Recette",
                "code":"2"
            },
            {
                "label":"En cours de Recette",
                "code":"3"
            },
            {
                "label":"En att mise en Prod",
                "code":"4"
            }
        ];
    }, [allTickets, configuration.fluxConfig.withDivisionDEV, configuration.fluxConfig.labelDivisionDev]);

    const showBoard = useMemo(() => {
        if(mode === "kanban") return true;
        _.get(configuration, "sprintConfig.selectedSprintId");
        const lastSprints = _.get(configuration, "sprintConfig.lastSprints", []);
        const sprint = _.find(lastSprints, s => {
            return s.id === selectedSprintId;
        });
        return sprint?.state === "active";
    });

    const leadTime = useMemo(() => {
        if (!allTickets) return null;
        return getLeadTime(allTickets, configuration);
    }, [allTickets, configuration.fluxConfig.leadTimeForDay]);

    const filteredTickets = useMemo(() => {
        let ticketsDuMode;
        if(mode === "kanban"){
            ticketsDuMode = allTickets;
        }else{
            ticketsDuMode = _.get(ticketsSprint, "ticketsForSprint", []);
        }
        if (!ticketsDuMode) return [];
        if (!leadTime || !leadTime.leadTimeY || !leadTime.leadTimeY.leadTime) return [];
        if (!filter) return ticketsSprint;
        return findLateTicketsByPercentile(ticketsDuMode, leadTime.leadTimeY.leadTime, filter, selectedEpic, selectedLabel);
    }, [ticketsSprint, allTickets, filter, leadTime, selectedEpic, selectedLabel]);

    const grouped = useMemo(() => {
        const map = Object.fromEntries(columns.map(col => [col.code, []]));
        if (_.size(filteredTickets) < 1) return map;
        _.forEach(filteredTickets, ticket => {
            if (map[ticket.status.etat]) {
                map[ticket.status.etat].push(ticket);
            }
        });
        return map;
    }, [filteredTickets]);

    const labels = useMemo(() => {
        const map = new Map();
        let ticketsDuMode;
        if(mode === "kanban"){
            ticketsDuMode = allTickets;
        }else{
            ticketsDuMode = _.get(ticketsSprint, "ticketsForSprint", []);
        }
        if (ticketsDuMode) {
            ticketsDuMode.forEach(ticket => {
                if (ticket.labels) {
                    ticket.labels.forEach(label => {
                        if(!map.has(label)){
                            map.set(label, {key:label, name:label, nbTickets:1 });
                        }else{
                            map.get(label).nbTickets++;
                        }
                    });
                }
            });
            return [{key:'ALL', name:'ALL', nbTickets:_.size(ticketsDuMode)}, ..._.sortBy(Array.from(map.values()), "name")];
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(ticketsDuMode)}]
    }, [ticketsSprint, allTickets]);

    const epics = useMemo(() => {
        const map = new Map();
        let ticketsDuMode;
        if(mode === "kanban"){
            ticketsDuMode = allTickets;
        }else{
            ticketsDuMode = _.get(ticketsSprint, "ticketsForSprint", []);
        }

        if (ticketsDuMode) {
            ticketsDuMode.forEach(ticket => {
                if (ticket.epic?.key) {
                    if(!map.has(ticket.epic.key)){
                        map.set(ticket.epic.key, {...ticket.epic, nbTickets:1 });
                    }else{
                        map.get(ticket.epic.key).nbTickets++;
                    }
                }
            });
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(ticketsDuMode)}, ..._.sortBy(Array.from(map.values()), "name")];
    }, [ticketsSprint, allTickets]);

    if (projectIsLoading || allTicketsIsLoading || ticketsSprintIsLoading) {
        return (
            <DashboardCard id="boardDepassementCycleTimeSprint" visible={visible} modeDemi={false}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
                </div>
            </DashboardCard>
        );
    }
    if (errorUseAllTickets || errorUseTicketsSprint) {
        var error;
        if(errorUseAllTickets){
            error = errorUseAllTickets;
        }else{
            error = errorUseTicketsSprint;
        }
        return (
            <DashboardCard id="boardDepassementCycleTimeSprint" visible={visible} modeDemi={false}>
                <div className={styles.chart}>
                    <div>Erreur : {error.message}</div>
                </div>
            </DashboardCard>
        );
    }

    if(!showBoard)
        return (
            <DashboardCard id="boardDepassementCycleTimeSprint" visible={visible} modeDemi={false}>
                <div className={styles.chart}>Le sprint sélectionné n'est pas un sprint en cours</div>
            </DashboardCard>
        );

    return (
        <DashboardCard id="boardDepassementCycleTimeSprint" visible={visible} modeDemi={false}>
            <div className={styles.chart}>
                {/* Filters */}
                <div className={styles.rangeContainer}>
                    <div className={styles.rangeControls}>
                        {["All", 50, 70, 85, 90, 95].map((value) => {
                            const current = `p${value}`;
                            const isActive = filter === current;
                            var label = value;
                            if(value !== "All"){
                                label += "%";
                            }

                            return (
                                <button key={value} onClick={() => setFilter(current)} className={`${styles.btn} ${isActive ? styles.active : ""}`}> {label} </button>
                            );
                        })}
                        <Select label="Etiquettes" value={selectedLabel} options={_.map(labels, label => {
                            return { value: label.key, label: label.name, nbTicket: label.nbTickets, maxLength:30}})} onChange={(v) => setSelectedLabel(v)}
                        />
                        <Select label="Epics" value={selectedEpic} options={_.map(epics, epic => {
                            return { value: epic.key, label: _.get(epic, "name", epic.key), nbTicket: _.get(epic, "nbTickets"), maxLength:45 }})} onChange={(v) => setSelectedEpic(v)}
                        />
                    </div>
                </div>
                <div className={_.get(configuration, "fluxConfig.withDivisionDEV", false) ? "grid-cols-8 grid overflow-x-auto" : "grid-cols-7 grid overflow-x-auto"}>
                    {columns.map((col) => (
                        <div key={col.code} className={styles.boardCol}>
                            <div className={styles.boardColTitle}>{col.label}</div>
                            <div className={styles.boardColContent}>
                                {grouped[col.code].map((ticket) => (
                                    <div key={ticket.key} className={ticket.isBlocked ? styles.blocked : "bg-white p-2 rounded-xl shadow text-sm"} style={{borderTop: "2px solid #b93044", position:"relative"}}>
                                        { ticket.isBlocked && (
                                            <div className={styles.iconBlocked}  title={"Bloqué depuis "+ getBlockingTimeTicket(ticket)}> <ShieldX size={18}/> </div>
                                        )}
                                        <div className={styles.assignee}  title={ticket.assignee?.person}>
                                            <img src={ticket.assignee?.avatarUrls} alt={ticket.assignee?.person}/>
                                        </div>
                                        <div className={styles.titleTicketBoard}><a href={`${URL_JIRA}/browse/${ticket.key}`} target="_blank">{ticket.key}</a></div>
                                        <span className={styles.truncate} title={ticket.titre?.value}>{ticket.titre?.value}</span>
                                        <div className={styles.epicContainer} >
                                            {ticket.epic?.name && (
                                                <span key={ticket.epic.key} className={styles.epicBadge} style={{color:ticket.epic.color, backgroundColor:ticket.epic.backgroundColor}}>
                                                    <Layers  size={12}/>
                                                    {ticket.epic.name}
                                                </span>
                                            )}
                                        </div>
                                        <div className={styles.timeInStatus}>
                                            <Clock3 className={styles.timeIcon} />
                                            <span>{getTicketCycleTimeByStatut(ticket)}</span>
                                        </div>
                                        <div className={styles.labelsContainer}>
                                            {ticket.labels?.map((label, index) => (
                                                <span key={index} className={styles.labelBadge}> <Tag size={10}/> {label} </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </DashboardCard>
    );
}

function getTicketCycleTimeByStatut(ticket){
    const statusToCycleField = {
        "-3": "cycleTimeBacklogProduit",
        "-2": "cycleTimeAffinage",
        "-1": "cycleTimeEstimation",
        "0": "cycleTimeBacklogSprint",
        "1": "cycleTimeEnCours",
        "1.1": "cycleTimeEnAttenteLivraison",
        "2": "cycleTimeBacklogRecette",
        "3": "cycleTimeRecette",
        "4": "cycleTimeMEP",
    };

    const etat = ticket?.status?.etat;
    const field = statusToCycleField[etat];
    const time = field ? ticket?.cyclesTimes?.[field].time ?? 0 : 0;
    const jours = Math.floor(time);
    const heures = Math.round((time - jours) * 24);
    return `${jours} jour${jours > 1 ? 's' : ''} ${heures} heure${heures > 1 ? 's' : ''}`;
}

function getBlockingTimeTicket(ticket){
    if(!ticket.isBlocked) return '';
    let timeOffWork = getNumberDayOffWorkBetweenTwoDates(new Date(_.get(_.last(_.get(ticket, "blockingStates")), "date")), new Date());
    const time = (new Date() - new Date(_.get(_.last(_.get(ticket, "blockingStates")), "date")))/getMillisecondsForOneDay() - timeOffWork;
    const jours = Math.floor(time);
    const heures = Math.round((time - jours) * 24);
    return `${jours} jour${jours > 1 ? 's' : ''} ${heures} heure${heures > 1 ? 's' : ''}`;
}

const Select = ({ label, value, options, onChange}) => (
    <div>
    <label>{label} :</label>
    <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
            <option key={o.value} value={o.value} title={o.value}>
            {o.label.length > o.maxLength? `${o.label.substring(0, o.maxLength)}... (${o.nbTicket})` : `${o.label} (${o.nbTicket})`}
            </option>
        ))}
    </select>
    </div>
);