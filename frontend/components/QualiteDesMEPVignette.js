'use client';

import { useMemo } from "react";
import { Bug, TrendingUp, TrendingDown, Minus, ServerCrash } from "lucide-react";
import { useProject, useAllTickets, useGetLastVersions} from '../hooks/useApi.js';
import { getIncAferLivraisonProd } from '../services/IncAferLivraisonProdService.js';
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';
import "../public/css/Vignettes.css";

export default function QualiteDesMEPVignette({projectKey}) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: tickets, isLoading: allTicketsIsLoading, error: errorUseAllTickets } = useAllTickets(project?.projectJiraKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectKey: projectKey,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });

    const { data: lastVersions, isLoading: lastVersionsIsLoading, error: errorUseGetLastVersions } = useGetLastVersions(projectKey,
        {
            filtreSupp: project?.filtreSupp,
            filtreAdd:configuration?.filtre.filtreAdd,
            projectJiraKey: project?.projectJiraKey,
            nbVersions:configuration?.versionConfig.nbLastVersionLoad,
            enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
        });

    const incAferLivraisonProd = useMemo(() => {
        if (!tickets || !lastVersions || !project) {
            return null;
        }
        const showVersionMoreXTickets = _.get(configuration, "versionConfig.showVersionMoreXTickets", 10);
        let result = getIncAferLivraisonProd(tickets, lastVersions, project, showVersionMoreXTickets);
        if (!result || _.isEmpty(result)) {
            return [];
        }
        return result;
    }, [tickets, lastVersions, project, configuration.versionConfig.showVersionMoreXTickets]);

    const nbIncApresDerniereLivraison = useMemo(() => {
        if(incAferLivraisonProd){
            return _.get(_.last(incAferLivraisonProd), "nbIncParTicketInVersion");
        }
        return null;
    }, [incAferLivraisonProd]);

    const trendnNbIncApresDerniereLivraison = useMemo(() => {
        if(incAferLivraisonProd && nbIncApresDerniereLivraison){
            const mean = _.mean(_.map(incAferLivraisonProd, value => value.nbIncParTicketInVersion));
            let etude = (nbIncApresDerniereLivraison - mean)*100/mean;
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
    }, [incAferLivraisonProd, nbIncApresDerniereLivraison]);

    const meanInc3DerniereLivraison = useMemo(() => {
        if(incAferLivraisonProd){
            return _.mean(_.map(_.takeRight(incAferLivraisonProd, 3), value => value.nbIncParTicketInVersion));
        }
        return null;
    }, [incAferLivraisonProd]);

    const trendMeanInc3DerniereLivraison = useMemo(() => {
        if(incAferLivraisonProd && meanInc3DerniereLivraison){
            // 1. Découper en blocs de 3
            const chunks = _.chunk(incAferLivraisonProd, 3);
            // 2. Calculer la moyenne de chaque bloc
            const moyennes = chunks.map(value => _.mean(value.nbIncParTicketInVersion));
            const lastMoyenne = _.last(moyennes);
            const moyennesGlobal = _.mean(moyennes);
            let etude = (lastMoyenne - moyennesGlobal)*100/moyennesGlobal;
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
    }, [incAferLivraisonProd, meanInc3DerniereLivraison]);

    const renderTrend = (trend) => {
        switch (trend) {
            case "darkbadup": return (<div className="trend darkbadup"> <TrendingUp size={14} /> Hausse </div>);
            case "badup": return (<div className="trend badup"> <TrendingUp size={14} /> Hausse </div>);
            case "gooddown": return (<div className="trend gooddown"> <TrendingDown size={14} /> Baisse </div>);
            default: return (<div className="trend stable"> <Minus size={14} /> Stable </div>);
        }
    };
    if (allTicketsIsLoading || lastVersionsIsLoading || projectIsLoading || incAferLivraisonProd === null) {
        return (
            <div className="vignette">
                <div className="sprint-header">
                    <div className="sprint-title">Incident après MEP</div>
                    <div className="sprint-icon"> <ServerCrash size={18} /> </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority/>
                </div>
            </div>
        );
    }
    if (errorUseAllTickets || errorUseGetLastVersions) {
        let error = errorUseAllTickets || errorUseGetLastVersions;
        return (
            <div className="vignette">
                <div className="sprint-header">
                    <div className="sprint-title">Incident après MEP</div>
                    <div className="sprint-icon"> <ServerCrash size={18} /> </div>
                </div>
                <div>Erreur : {error.message}</div>
            </div>
        );
    }
    return (
        <div className="vignette">
            <div className="sprint-header">
                <div className="sprint-title">Incident après MEP</div>
                <div className="sprint-icon"> <ServerCrash size={18} /> </div>
            </div>
            <div className="metrics-container">
            <div className="metric">
                <div className="metric-label">Nb d'incidents sur la dernière MEP</div>
                <div className="metric-label-mini">par élement livré dans la version</div>
                <div className="metric-row">
                    <div className="metric-value highlight"> {nbIncApresDerniereLivraison ? Math.round(nbIncApresDerniereLivraison*100)/100 : "-"} </div>
                    {renderTrend(trendnNbIncApresDerniereLivraison)}
                </div>
            </div>
            <div className="metric">
                <div className="metric-label">Nb d'incidents sur les 3 dernières MEP</div>
                <div className="metric-label-mini">par élement livré dans la version</div>
                <div className="metric-row">
                    <div className="metric-value highlight"> {meanInc3DerniereLivraison ? Math.round(meanInc3DerniereLivraison*100)/100 : "-"} </div>
                    {renderTrend(trendMeanInc3DerniereLivraison)}
                </div>
            </div>
            </div>
            </div>
    );
};