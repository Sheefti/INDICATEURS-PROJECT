"use client";

import styles from "../public/css/InformationsTicket.module.css";
import _ from 'lodash';
import { getNumberDayOffWorkBetweenTwoDates, getMillisecondsForOneDay } from "../utils/DateUtils.js";
import { Bold } from "lucide-react";

export default function AgeInformationsTicketCard({ticket, stages, p50, p70, p85}) {
    return (
        <div className={styles.ticketPanel}>
            <div className={styles.ticketKey}> {ticket.key} </div>
            <div className={styles.ticketTitle}> {ticket.titre?.value} </div>
            <div className={styles.separator}></div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Epic :</span>
                <span style={{color:ticket.epic?.color, backgroundColor:ticket.epic?.backgroundColor}} className={styles.epicBadge}>{ticket.epic?.key} - {ticket.epic?.name}</span>
            </div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Labels :</span>
                <div className={styles.labels}>
                    {ticket.labels?.map(label => (
                        <span key={label} className={styles.chip}> {label} </span>
                    ))}
                </div>
            </div>
            <div className={styles.separator}></div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Âge :</span>
                <span>{ticket.age.toFixed(1)} jours</span>
            </div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Statut :</span>
                <span>{_.find(stages, stage => { return stage.code === ticket.status.etat }).label}</span>
            </div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Jira Statut :</span>
                <span>{ticket.status.code}</span>
            </div>
            <div className={styles.infoLine}>
                <span className={styles.label}>Bloqué :</span>
                <span style={{color: ticket.isBlocked ? "#cc6d1f" : "#1d252c"}}>
                    {ticket.isBlocked ? "Oui ⚠" : "Non"}
                </span>
            </div>
            { ticket.isBlocked && (
            <div className={styles.infoLine}>
                <span className={styles.label}>Temps passé <br/>bloqué</span>
                <span className={styles.labelSeparator}>:</span>
                <span>{getBlockingTimeTicket(ticket)}</span>
            </div>
            )}
            <div className={styles.infoLine}>
                <span className={styles.label}>En rework :</span>
                <span style={{color: ticket.rework ? "#8b0000" : "#1d252c"}}>
                    {ticket.rework ? "Oui ⚠" : "Non"}
                </span>
            </div>
            <div className={styles.separator}></div>
            <div className={styles.subtitle}> Temps par étape </div>
            {stages.map((stage, index) => {
                const value = ticket[`cyclesTimes.${stage.fieldCycleTime}`] || 0;
                const p50Value = index === 0 ? p50[index] : p50[index] - p50[index-1];
                const p70Value = index === 0 ? p70[index] - p50Value: p70[index] - p70[index-1];
                const p85Value = index === 0 ? p85[index] - p70Value - p50Value : p85[index] - p85[index-1];
                const {color,markerPosition} = getStagePercentileInfo(value, p50Value, p70Value, p85Value);
                const greenWidth = (p50Value / (p50Value + p70Value + p85Value)) * 100;
                const orangeWidth = ((p70Value) / (p50Value + p70Value + p85Value)) * 100;
                const redWidth = ((p85Value) / (p50Value + p70Value + p85Value)) * 100;
                const isOverP85 = value > (p50Value + p70Value + p85Value);
                return (
                    <div key={stage.field} className={styles.stage}>
                        <div className={styles.stageHeader}>
                            <span>{stage.label}</span>
                            <strong style={{color: isOverP85 ? "#8b0000" : color}}>
                                {value.toFixed(1)} j
                                {isOverP85 && " ⚠"}
                            </strong>
                        </div>
                        <div className={`${styles.percentileBar} ${isOverP85 ? styles.overP85 : ""}`}>
                            <div className={styles.greenZone} style={{ width: `${greenWidth}%` }}/>
                            <div className={styles.orangeZone} style={{ width: `${orangeWidth}%` }}/>
                            <div className={styles.redZone} style={{ width: `${redWidth}%` }}/>
                            <div className={styles.ticketMarker} style={{ left: `${markerPosition}%`, backgroundColor: color }}/>
                        </div>
                        <div className={styles.stageLegend}>
                            <span>P50 : {p50Value.toFixed(1)}</span>
                            <span>P70 : {(p50Value + p70Value).toFixed(1)}</span>
                            <span>P85 : {(p50Value + p70Value + p85Value).toFixed(1)}</span>
                        </div>
                    </div>
                );
            })}
        </div>
    )
}

function getBlockingTimeTicket(ticket){
    //if(!ticket.isBlocked) return '';
    let time = 0;
    let lastBlockingStart;
    _.forEach(_.get(ticket, "blockingStates", []), blocking => {
        if(ticket.isBlocked)
            lastBlockingStart = blocking;
        if(!ticket.isBlocked){
            const timeOffWork = getNumberDayOffWorkBetweenTwoDates(new Date(_.get(lastBlockingStart, "date")), new Date(_.get(blocking, "date")));
            time += (new Date(_.get(blocking, "date")) - new Date(_.get(lastBlockingStart, "date")))/getMillisecondsForOneDay() - timeOffWork;
            lastBlockingStart = undefined;
        }
    })
    if(lastBlockingStart){
        const timeOffWork = getNumberDayOffWorkBetweenTwoDates(new Date(_.get(lastBlockingStart, "date")), new Date());
        time += (new Date() - new Date(_.get(lastBlockingStart, "date")))/getMillisecondsForOneDay() - timeOffWork;
        lastBlockingStart = undefined;
    }
    const jours = Math.floor(time);
    const heures = Math.round((time - jours) * 24);
    return `${jours} jour${jours > 1 ? 's' : ''} ${heures} heure${heures > 1 ? 's' : ''}`;
}

const getStagePercentileInfo = (value, p50Value, p70Value, p85Value) => {
    const sum = p50Value + p70Value + p85Value;
    const markerPosition = Math.min((value / (p50Value + p70Value + p85Value)) * 100, 100);
    let color = "#2ecc71";

    if (value >= p50Value + p70Value + p85Value) {
        color = "#8b0000";
    } else if (value >= p50Value + p70Value) {
        color = "#e74c3c";
    } else if (value >= p50Value) {
        color = "#f39c12";
    }

    return { color, markerPosition};
};