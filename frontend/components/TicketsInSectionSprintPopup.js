"use client";

import { useMemo, useState } from "react";
import _ from "lodash";
import styles from "../public/css/TicketsInSprint.module.css";

const URL_JIRA = process.env.NEXT_PUBLIC_URL_JIRA;

export default function TicketsInSectionSprintPopup({ tickets = [] }) {
    const [groupMode, setGroupMode] = useState("epic");
    const groupedTickets = useMemo(() => {
        if (groupMode === "type") {
            return _.groupBy(tickets, ticket => ticket.issuetype?.name || "Type inconnu");
        }
        return _.groupBy(tickets, ticket => ticket.epic?.name || "Sans Epic");
    }, [tickets, groupMode]);

    const sortedGroups = useMemo(() => {
        return Object.entries(groupedTickets).sort((a, b) => b[1].length - a[1].length);
    }, [groupedTickets]);

    return (
        <div className={styles.ticketPanel}>
            <div className={styles.groupSelector}>
                <button className={`${styles.groupButton} ${groupMode === "epic" ? styles.active : ""}`} onClick={() => setGroupMode("epic")}> Epic </button>
                <button className={`${styles.groupButton} ${groupMode === "type" ? styles.active : ""}`} onClick={() => setGroupMode("type")}> Type </button>
            </div>
            {sortedGroups.map(([groupName, groupTickets]) => (
                <div key={groupName} className={styles.epicSection}>
                    <div className={styles.epicHeader}>
                        <span className={styles.epicTitle}> {groupName} </span>
                        <span className={styles.epicCount}> {groupTickets.length} </span>
                    </div>
                    <div className={styles.ticketList}>
                        {groupTickets.map(ticket => (
                            <div key={ticket.key} className={styles.ticketRow} title={ticket.titre?.value}>
                                <img src={ticket.issuetype?.iconUrl} alt={ticket.issuetype?.name} className={styles.ticketTypeIcon}/>
                                <span className={styles.ticketKey}>
                                    <a href={`${URL_JIRA}/browse/${ticket.key}`} target="_blank">{ticket.key}</a>
                                </span>
                                <span className={styles.ticketTitle}> {ticket.titre?.value} </span>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}