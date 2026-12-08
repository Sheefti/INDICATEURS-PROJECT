'use client';

import React, { useMemo } from "react";
import { Package, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useProject, useAllTickets} from '../hooks/useApi.js';
import { getDebits } from '../services/DebitsService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import "../public/css/Vignettes.css";

export default function NoDoneDaysVignette({projectKey}) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd: configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey,
        });

    const leadTimeForDay = useMemo(() => {
        return _.get(configuration, "fluxConfig.leadTimeForDay", 60);
    }, [configuration.fluxConfig.leadTimeForDay]);

    const debits = useMemo(() => {
        if (tickets) {
            return getDebits(tickets, project, configuration, leadTimeForDay);
        }
        return null;
    }, [tickets, project, configuration, configuration.fluxConfig.withDivisionDEV, leadTimeForDay]);

    const daysWithoutDoneDev = useMemo(() => {
        if(debits){
            const data = _.get(debits, "debitsX.debitBacklogRecetteDone.data.tableauDebits.debits", []);
            const dataTake = _.takeRight(data, Math.round(_.size(data)/2));
            let days = 0;
            _.forEach(dataTake, d => {
                if(d === 0){
                    days++;
                }
            });
            return days;
        }
        return null;
    }, [leadTimeForDay, debits]);

    const trendDoneDev = useMemo(() => {
        if(debits){
            const data = _.get(debits, "debitsX.debitBacklogRecetteDone.data.tableauDebits.debits", []);
            const dataTake = _.take(data, Math.round(_.size(data)/2));
            const dataLast = _.slice(data, 1, Math.round(_.size(data)/2))
            let days = 0;
            _.forEach(dataTake, d => {
                if(d === 0){
                    days++;
                }
            });

            let daysLast = 0;
            _.forEach(dataLast, d => {
                if(d === 0){
                    daysLast++;
                }
            });

            let etude = (days - daysLast)*100/daysLast;
            if (etude > 20) {
                return "darkbadup";
            } else if (etude > 10) {
                return "badup";
            } else if (etude < -10) {
                return "gooddown";
            }
            return "standard";
        }
        return null;
    }, [leadTimeForDay, debits]);

    const trendDoneRecette = useMemo(() => {
        if(debits){
            const data = _.get(debits, "debitsX.debitRecetteDone.data.tableauDebits.debits", []);
            const dataTake = _.take(data, Math.round(_.size(data)/2));
            const dataLast = _.slice(data, 1, Math.round(_.size(data)/2));
            let days = 0;
            _.forEach(dataTake, d => {
                if(d === 0){
                    days++;
                }
            });

            let daysLast = 0;
            _.forEach(dataLast, d => {
                if(d === 0){
                    daysLast++;
                }
            });

            let etude = (days - daysLast)*100/daysLast;
            if (etude > 20) {
                return "darkbadup";
            } else if (etude > 10) {
                return "badup";
            } else if (etude < -10) {
                return "gooddown";
            }
            return "standard";
        }
        return null;
    }, [leadTimeForDay, debits]);

    const daysWithoutDoneRecette = useMemo(() => {
        if(debits){
            const data = _.get(debits, "debitsX.debitRecetteDone.data.tableauDebits.debits", []);
            const dataTake = _.takeRight(data, Math.round(_.size(data)/2))
            let days = 0;
            _.forEach(dataTake, d => {
                if(d === 0){
                    days++;
                }
            });
            return days;
        }
        return null;

    }, [leadTimeForDay, debits]);

    const nbDataAnalysee = useMemo(() => {
        const data = _.get(debits, "debitsX.debitRecetteDone.data.tableauDebits.debits", []);
        return Math.round(_.size(data)/2);
    }, [debits]);

    const renderTrend = (trend) => {
        switch (trend) {
            case "darkbadup": return (<div className="trend darkbadup"> <TrendingUp size={14} /> Hausse </div>);
            case "badup": return (<div className="trend badup"> <TrendingUp size={14} /> Hausse </div>);
            case "gooddown": return (<div className="trend gooddown"> <TrendingDown size={14} /> Baisse </div>);
            default: return (<div className="trend stable"> <Minus size={14} /> Stable </div>);
        }
    };

    if (allTicketsIsLoading || projectIsLoading || debits === null) {
        return (
            <div className="vignette">
                <div className="sprint-header">
                    <div className="sprint-title">Flux Delivery</div>
                    <div className="sprint-icon"> <Package size={18} /> </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
                </div>
            </div>
        );
    }
    if (errorUseAllTickets) {
        let error = errorUseAllTickets;
        return (
            <div className="vignette">
                <div className="sprint-header">
                    <div className="sprint-title">Flux Delivery</div>
                    <div className="sprint-icon"> <Package size={18} /> </div>
                </div>
                <div>Erreur : {error.message}</div>
            </div>
        );
    }

    return (
        <div className="vignette">
            <div className="sprint-header">
                <div className="sprint-title">Flux Delivery</div>
                <div className="sprint-icon"> <Package size={18} /> </div>
            </div>
            <div className="metrics-container">
                <div className="metric">
                    <div className="metric-label">Jours sans ticket Dev Done</div>
                    <div className="metric-label-mini">sur {nbDataAnalysee} jours</div>
                    <div className="metric-row">
                        <div className="metric-value highlight"> {daysWithoutDoneDev} j </div>
                        {renderTrend(trendDoneDev)}
                    </div>
                </div>
                <div className="metric">
                    <div className="metric-label">Jours sans ticket Recette Done</div>
                    <div className="metric-label-mini">sur {nbDataAnalysee} jours</div>
                    <div className="metric-row">
                        <div className="metric-value highlight"> {daysWithoutDoneRecette} j </div>
                        {renderTrend(trendDoneRecette)}
                    </div>
                </div>
            </div>
        </div>
    );
};