'use client';

import { SlidersHorizontal, MessageCircleQuestionMark } from "lucide-react";
import { useConfig } from "@/app/context/ConfigContext";
import { DASHBOARDS } from "../config/DashboardConfig.js"
import styles from "../public/css/Card.module.css";

export default function DashboardCard({visible = true, id, modeDemi = false, titre, children}) {
    const { setConfigPanel, setHelpPopup } = useConfig();
    const dashboard = DASHBOARDS[id];
    const openConfig = () => {
        setConfigPanel({
            open: true,
            fields: dashboard?.fields,
            sectionOpen:dashboard?.sectionOpen
        });
    };

    const openHelp = () => {
        setHelpPopup({
            open: true,
            help: dashboard?.help,
            title : dashboard?.title
        })
    };

    return (
        <div id={id} className={`${styles.module} ${modeDemi ? styles.moduleDemi : styles.moduleFull}`} style={{ display: visible ? "block" : "none" }}>
            <div className={styles.title}>
                <span>{titre ? titre : dashboard?.title}</span>
                <div className={styles.buttonDashboard}>
                    {dashboard?.help && (
                        <button className={styles.aideIcon} onClick={openHelp}>
                            <MessageCircleQuestionMark size={18} strokeWidth={2}/>
                        </button>
                    )}
                    <button className={styles.configIcon} onClick={openConfig}>
                        <SlidersHorizontal size={18} strokeWidth={2}/>
                    </button>
                </div>
            </div>
            {children}
        </div>
    );
}