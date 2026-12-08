'use client';

import { useMemo, useState } from 'react';
import { useProject, useAllTickets } from '../hooks/useApi';
import { getLeadTime } from '../services/LeadTimeService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import styles from "../public/css/Card.module.css";
import DashboardCard from "./DashboardCard.js";

export default function LeadTimeCard({projectKey, filtreAnoInc=false, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading} = useProject(projectKey);
    const [ selectedLabel, setSelectedLabel ] = useState('ALL');
    const [ selectedEpic, setSelectedEpic ] = useState('ALL');
    const [ withNotDone, setWithNotDone] = useState(false);
    const [anoFilter, setAnoFilter] = useState(true);
    const [incidentFilter, setIncidentFilter] = useState(true);
    const [reworkFilter, setReworkFilter] = useState(true);

    const { data: allTickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp:project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey:projectKey,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        }
    );

    const dataLeadTime = useMemo(() => {
        if (allTickets) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
            if(filtreAnoInc){
                const confAnomalie = _.get(project, "anomalie", []);
                const confIncident = _.get(project, "incident", []);
                const reworkItems = _.map(_.filter(allTickets, ticket => ticket.rework), ticket => ticket.rework);
                let tickets = [...allTickets, ...reworkItems]
                let ticketsFilter = _.filter(tickets, ticket => {
                    let type = _.get(ticket, "issuetype.name");
                    return (incidentFilter && confIncident.includes(type)) || (anoFilter && confAnomalie.includes(type)) || (reworkFilter && "rework" === type);
                });
                return getLeadTime(ticketsFilter, configuration, selectedLabel, selectedEpic, withNotDone);
            }else{
                return getLeadTime(allTickets, configuration, selectedLabel, selectedEpic, withNotDone);
            }
        }
        return [];
    }, [allTickets, project, configuration.fluxConfig.leadTimeForDay, configuration.fluxConfig.withDivisionDEV, configuration.fluxConfig.labelDivisionDev, selectedLabel, selectedEpic, withNotDone,
        reworkFilter, incidentFilter, anoFilter]);

    const labelsX = useMemo(() => {
        const map = new Map();
        if (dataLeadTime && dataLeadTime.leadTimeX && dataLeadTime.leadTimeX.tickets) {
            dataLeadTime.leadTimeX.tickets.forEach(ticket => {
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
            return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeX.tickets", []))}, ..._.sortBy(Array.from(map.values()), "name")];
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeX.tickets", []))}]
    }, [dataLeadTime]);

    const labelsY = useMemo(() => {
        const map = new Map();
        if (dataLeadTime && dataLeadTime.leadTimeY && dataLeadTime.leadTimeY.tickets) {
            dataLeadTime.leadTimeY.tickets.forEach(ticket => {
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
            return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeY.tickets", []))}, ..._.sortBy(Array.from(map.values()), "name")];
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeY.tickets", []))}]
    }, [dataLeadTime]);

    const epicsX = useMemo(() => {
        const map = new Map();
        if (dataLeadTime && dataLeadTime.leadTimeX && dataLeadTime.leadTimeX.tickets) {
            dataLeadTime.leadTimeX.tickets.forEach(ticket => {
                if (ticket.epic?.key) {
                    if(!map.has(ticket.epic.key)){
                        map.set(ticket.epic.key, {...ticket.epic, nbTickets:1 });
                    }else{
                        map.get(ticket.epic.key).nbTickets++;
                    }
                }
            });
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeX.tickets", []))}, ..._.sortBy(Array.from(map.values()), "name")];
    }, [dataLeadTime]);

    const epicsY = useMemo(() => {
        const map = new Map();
        if (dataLeadTime && dataLeadTime.leadTimeY && dataLeadTime.leadTimeY.tickets) {
            dataLeadTime.leadTimeY.tickets.forEach(ticket => {
                if (ticket.epic?.key) {
                    if(!map.has(ticket.epic.key)){
                        map.set(ticket.epic.key, {...ticket.epic, nbTickets:1 });
                    }else{
                        map.get(ticket.epic.key).nbTickets++;
                    }
                }
            });
        }
        return [{key:'ALL', name:'ALL', nbTickets:_.size(_.get(dataLeadTime, "leadTimeY.tickets", []))}, ..._.sortBy(Array.from(map.values()), "name")];
    }, [dataLeadTime]);

    if (projectIsLoading || allTicketsIsLoading || dataLeadTime === null) {
        return (
            <>
            <DashboardCard id="leadtime" visible={visible} modeDemi={true}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority />
                </div>
            </DashboardCard>
            <DashboardCard id="leadtime" visible={visible} modeDemi={true}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority />
                </div>
            </DashboardCard>
            </>
        );
    }
    if (errorUseAllTickets) {
        return (
            <>
            <DashboardCard id="leadtime" visible={visible} modeDemi={true}>
                <div className={styles.chart}>
                    <div>Erreur : {errorUseAllTickets.message}</div>
                </div>
            </DashboardCard>
            <DashboardCard id="leadtime" visible={visible} modeDemi={true}>
                <div className={styles.chart}>
                    <div>Erreur : {errorUseAllTickets.message}</div>
                </div>
            </DashboardCard>
            </>
        );
    }

    return (
        <>
        <DashboardCard id="leadtime" visible={visible} modeDemi={true} titre={`Suivi du Lead Time de ${dataLeadTime.leadTimeX.isFilted ? dataLeadTime.leadTimeX.nbTicketFilted + "/" +
            dataLeadTime.leadTimeX.nbTicket : dataLeadTime.leadTimeX.nbTicket} ${filtreAnoInc ? "anomalies/incidents" : "tickets" }`}>
            <div className={styles.chart}>
                <div className={styles.filtreConteneur}>
                    <Select label="Etiquettes" value={selectedLabel} options={_.map(labelsX, label => { return { value: label.key, label: label.name, nbTicket: label.nbTickets, maxLength:30}})}
                    onChange={(v) => setSelectedLabel(v)}/>
                    <Select label="Epics" value={selectedEpic} options={_.map(epicsX, epic => {return { value: epic.key, label: _.get(epic, "name", epic.key), nbTicket: _.get(epic, "nbTickets"), maxLength:45}})}
                    onChange={(v) => setSelectedEpic(v)}/>
                </div>
                { filtreAnoInc && (
                    <div className={styles.filterContainerAno}>
                        <label className={styles.filterItem}>
                        <input type="checkbox" checked={anoFilter} onChange={() => setAnoFilter(!anoFilter)}/>
                            <span>Ano</span>
                        </label>
                        <label className={styles.filterItem}>
                            <input type="checkbox" checked={incidentFilter} onChange={() => setIncidentFilter(!incidentFilter)}/>
                            <span>Incident</span>
                        </label>
                        <label className={styles.filterItem}>
                            <input type="checkbox" checked={reworkFilter} onChange={() => setReworkFilter(!reworkFilter)}/>
                            <span>Rework</span>
                        </label>
                    </div>
                )}
                {generateTable(dataLeadTime.leadTimeX, configuration, selectedLabel, selectedEpic)}
                <div className={styles.infoLeadTime}>
                <span>Borne d'ancienneté [il y a {dataLeadTime.leadTimeX.nbDays} days, il y a {dataLeadTime.leadTimeX.nbDays/2} days]</span>
                <Checkbox label="Prise en compte les tickets non terminés" checked={withNotDone} onChange={(v) => setWithNotDone(v)}/>
                </div>
            </div>
        </DashboardCard>
        <DashboardCard id="leadtime" visible={visible} modeDemi={true} titre={`Suivi du Lead Time de ${dataLeadTime.leadTimeY.isFilted ? dataLeadTime.leadTimeY.nbTicketFilted + "/" +
            dataLeadTime.leadTimeY.nbTicket : dataLeadTime.leadTimeY.nbTicket} ${filtreAnoInc ? "anomalies/incidents" : "tickets" }`}>
            <div className={styles.chart}>
                <div className={styles.filtreConteneur}>
                    <Select label="Etiquettes" value={selectedLabel} options={_.map(labelsY, label => { return { value: label.key, label: label.name, nbTicket: label.nbTickets, maxLength:30}})} onChange={(v) =>
                    setSelectedLabel(v)}/>
                    <Select label="Epics" value={selectedEpic} options={_.map(epicsY, epic => {return { value: epic.key, label: _.get(epic, "name", epic.key), nbTicket: _.get(epic, "nbTickets"), maxLength:45 }})}
                    onChange={(v) => setSelectedEpic(v)}/>
                </div>
                { filtreAnoInc && (
                    <div className={styles.filterContainerAno}>
                        <label className={styles.filterItem}>
                            <input type="checkbox" checked={anoFilter} onChange={() => setAnoFilter(!anoFilter)}/>
                            <span>Ano</span>
                        </label>
                        <label className={styles.filterItem}>
                            <input type="checkbox" checked={incidentFilter} onChange={() => setIncidentFilter(!incidentFilter)}/>
                            <span>Incident</span>
                        </label>
                        <label className={styles.filterItem}>
                            <input type="checkbox" checked={reworkFilter} onChange={() => setReworkFilter(!reworkFilter)}/>
                            <span>Rework</span>
                        </label>
                    </div>
                )}
                {generateTable(dataLeadTime.leadTimeY, configuration, selectedLabel, selectedEpic)}
                <div className={styles.infoLeadTime}>
                    <span>Borne d'ancienneté [il y a {dataLeadTime.leadTimeY.nbDays} days, aujourd'hui]</span>
                    <Checkbox label="Prise en compte les tickets non terminés" checked={withNotDone} onChange={(v) => setWithNotDone(v)}/>
                </div>
            </div>
        </DashboardCard>
        </>
    );
}

const roundNumber = (num) => Math.round(num * 10) / 10;

const generateTable = (dataLeadTime, configuration, selectedLabel, selectedEpic) => {
    const withDivisionDEV = _.get(configuration, "fluxConfig.withDivisionDEV", false);
    const labelDivisionDev = _.get(configuration, "fluxConfig.labelDivisionDev", "Code Revue");

    // Liste des étapes (colonnes) du tableau
    const etapes = [
        { key: "leadTimeBacklogProduit", label: "Backlog produit" },
        { key: "leadTimeAnalyse", label: "Analyse" },
        { key: "leadTimeAffinage", label: "Affinage" },
        { key: "leadTimeBacklogDev", label: "Backlog DEV" },
        { key: "leadTimeOngoing", label: "En cours" },
        //{ key: "leadTimeEnCoursDev", label: "En cours DEV" },
        //{ key: "leadTimeEnCoursRevueValide", label: "En cours Revue / Valid Dev" },
        ...(withDivisionDEV ? [{ key: "leadTimeDeploy", label: labelDivisionDev }] : []),
        { key: "leadTimeBacklogRecette", label: "Backlog recette" },
        { key: "leadTimeRecette", label: "Recette" },
        { key: "leadTimeMiseEnProd", label: "Mise en Prod" },
        { key: "leadTimeSLE", label: "Cycle Time" },
        { key: "leadTimeTotal", label: "Lead Time" }
    ];

    // Liste des lignes (percentiles) à afficher
    const percentiles = [
        { key: "moy", label: "Moyenne" },
        { key: "p50", label: "50%" },
        { key: "p70", label: "70%" },
        { key: "p85", label: "85%" },
        { key: "p90", label: "90%" },
        { key: "p95", label: "95%" }
    ];

    // Calcul du colspan pour l'en-tête
    const colspan = etapes.length + 1; // +1 pour la colonne "Percentil"

    if(dataLeadTime && selectedLabel === 'ALL' && selectedEpic === 'ALL'){
        return (
            <table>
                <thead>
                    <tr>
                    <td>Percentil</td>
                    {etapes.map((etape) => (
                        <td key={etape.key}>{etape.label}</td>
                    ))}
                    </tr>
                </thead>
                <tbody>
                    {percentiles.map((percentile) => (
                    <tr key={percentile.key}>
                        <td>{percentile.label}</td>
                        {etapes.map((etape) => {
                        const value = _.get(dataLeadTime.leadTime, `${etape.key}.${percentile.key}`, "");
                        return (
                            <td key={`${etape.key}-${percentile.key}`}>
                            <span className="number">{roundNumber(value)}j</span>
                            </td>
                        );
                        })}
                    </tr>
                    ))}
                </tbody>
            </table>
        )
    };

    return (
        <table>
            <thead>
                <tr>
                <td>Percentil</td>
                {etapes.map((etape) => (
                    <td key={etape.key}>{etape.label}</td>
                ))}
                </tr>
            </thead>
            <tbody>
                {percentiles.map((percentile) => (
                <tr key={percentile.key}>
                    <td>{percentile.label}</td>
                    {etapes.map((etape) => {
                    const value = _.get(dataLeadTime.leadTime, `${etape.key}.${percentile.key}`, "");
                    const valueFilted = _.get(dataLeadTime.leadTimeFilted, `${etape.key}.${percentile.key}`, "");
                    const cssTd = value - valueFilted > 1 ? "good" : valueFilted - value > 1 ? "alert" : "no";
                    return (
                        <td key={`${etape.key}-${percentile.key}`} className={styles[cssTd]}>
                            <span className={styles.principal}>{roundNumber(valueFilted)}j</span><span className={styles.minify}>({roundNumber(value)}j)</span>
                        </td>
                    );
                    })}
                </tr>
                ))}
            </tbody>
        </table>
    )
};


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

// ✅ CHECKBOX
const Checkbox = ({ label, checked, onChange }) => (
  <div className={styles.leadTimeCheckbox}>
    <label>{label}</label>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}/>
  </div>
);