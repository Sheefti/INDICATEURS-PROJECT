'use client';

import { useMemo } from "react";
import { Bug, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useProject, useAllTickets, useSprints} from '../hooks/useApi.js';
import { getSuiviStockAnoInc } from '../services/SuiviStockAnoIncService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import "../public/css/Vignettes.css";

export default function QualiteDesSprintsVignette({projectKey}) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });

    const { data: dataSprints, isLoading: sprintsIsLoading } = useSprints(projectKey, {
        board: project?.board,
        originBoardId: project?.originBoardId,
        ignoreSprints: project?.ignoreSprints,
        enabled: !!project?.board
    });

    const suiviStockAnoIn = useMemo(() => {
        if (tickets && project && dataSprints) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
            const confAnomalie = _.get(project, "anomalie", []);
            const confIncident = _.get(project, "incident", []);
            const reworkItems = _.map(_.filter(tickets, ticket => ticket.rework), ticket => ticket.rework);
            const ticketsAnoInc = _.filter(tickets, ticket => {
                let type = _.get(ticket, "issuetype.name");
                return confIncident.includes(type) || confAnomalie.includes(type);
            });
            return getSuiviStockAnoInc(ticketsAnoInc, project, dataSprints?.sprints, reworkItems, configuration).data;
        }
        return undefined;
    }, [tickets, dataSprints, project,  configuration.anoIncConfig.anoIncIsDone]);

    const nbAnoReworkLastSprint = useMemo(() => {
        if(suiviStockAnoIn){
            const data = suiviStockAnoIn[suiviStockAnoIn.length - 2];
            return data ? data.nouveauAno + data.nouveauRework : 0;
        }
        return undefined;
    }, [suiviStockAnoIn]);

    const trendNbAnoReworkLastSprint = useMemo(() => {
        if(suiviStockAnoIn){
            const mean = _.mean(_.map(suiviStockAnoIn.slice(-6, -1), data => data ? data.nouveauAno + data.nouveauRework : 0));
            const data = suiviStockAnoIn[suiviStockAnoIn.length - 2];
            const sumAnoRework = data ? data.nouveauAno + data.nouveauRework : 0;
            let etude = ( sumAnoRework - mean)*100/mean;
            if (etude > 20 && sumAnoRework - mean > 2) {
                return "darkbadup";
            } else if (etude > 10 && sumAnoRework - mean > 1) {
                return "badup";
            } else if (etude < -10 && sumAnoRework - mean < 1) {
                return "gooddown";
            }
            return "standard";
        }
        return null;
    }, [suiviStockAnoIn]);

    const meanAnoRework3LastSprint = useMemo(() => {
        if(suiviStockAnoIn){
            return _.mean(_.map(suiviStockAnoIn.slice(-4, -1), data => data ? data.nouveauAno + data.nouveauRework : 0));
        }
        return null;
    }, [suiviStockAnoIn]);

    const trendMeanAnoRework3LastSprint = useMemo(() => {
        if(suiviStockAnoIn){
            // 1. Découper en blocs de 3
            const chunks = _.chunk(_.map(suiviStockAnoIn.slice(-10, -1), data => data ? data.nouveauAno + data.nouveauRework : 0), 3);
            // 2. Calculer la moyenne de chaque bloc
            const moyennes = _.map(chunks, aChunks => _.mean(aChunks));
            const lastMoyenne = _.last(moyennes);
            const moyennesGlobal = _.mean(moyennes);
            let etude = (lastMoyenne - moyennesGlobal)*100/moyennesGlobal;
            if (etude > 20 && lastMoyenne - moyennesGlobal > 2) {
                return "darkbadup";
            } else if (etude > 10 && lastMoyenne - moyennesGlobal > 1) {
                return "badup";
            } else if (etude < -10 && lastMoyenne - moyennesGlobal < 1) {
                return "gooddown";
            }
            return "standard";
        }
        return null;
    }, [suiviStockAnoIn]);

    const renderTrend = (trend) => {
        switch (trend) {
            case "darkbadup": return (<div className="trend darkbadup"> <TrendingUp size={14} /> Hausse </div>);
            case "badup": return (<div className="trend badup"> <TrendingUp size={14} /> Hausse </div>);
            case "gooddown": return (<div className="trend gooddown"> <TrendingDown size={14} /> Baisse </div>);
            default: return (<div className="trend stable"> <Minus size={14} /> Stable </div>);
        }
    };

    if (allTicketsIsLoading || sprintsIsLoading || projectIsLoading) {
        return (
            <div className="vignette">
                <div className="sprint-header">
                    <div className="sprint-title">Incident après MEP</div>
                    <div className="sprint-icon"> <Bug size={18} /> </div>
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
                    <div className="sprint-title">Incident après MEP</div>
                    <div className="sprint-icon"> <Bug size={18} /> </div>
                </div>
                <div>Erreur : {error.message}</div>
            </div>
        );
    }
    return (
        <div className="vignette">
            <div className="sprint-header">
                <div className="sprint-title">Nombre d'anomalies par sprint</div>
                <div className="sprint-icon"> <Bug size={18} /> </div>
            </div>
            <div className="metrics-container">
            <div className="metric">
                <div className="metric-label">Nb d'anomalies sur le dernier sprint</div>
                <div className="metric-row">
                    <div className="metric-value highlight"> {nbAnoReworkLastSprint ? Math.round(nbAnoReworkLastSprint*100)/100 : "-"} </div>
                    {renderTrend(trendNbAnoReworkLastSprint)}
                </div>
            </div>
            <div className="metric">
                <div className="metric-label">Nb d'anomalies sur les 3 derniers sprint</div>
                <div className="metric-row">
                    <div className="metric-value highlight"> {meanAnoRework3LastSprint ? Math.round(meanAnoRework3LastSprint*100)/100 : "-"} </div>
                    {renderTrend(trendMeanAnoRework3LastSprint)}
                </div>
            </div>
            </div>
            </div>
    );
};