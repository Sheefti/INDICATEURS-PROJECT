"use client";

import { ArrowLeft, UserRound, Settings, SlidersHorizontal, Wrench } from "lucide-react";
import styles from "../public/css/ProjectDetail.module.css";

export default function ProjectSideBar({project, projectKey, menus, selectedMenu, onMenuChange, onBack, onToolbox, onConfiguration, onSettings}) {
    const projectInitial = project?.projectName?.trim()?.charAt(0)?.toUpperCase() || "P";
    const jiraKeys = Array.isArray(project?.projectJiraKey) ? project.projectJiraKey.join(", ") : project?.projectJiraKey || projectKey;

    return (
        <aside className={styles.sidebar}>
            <div className={styles.sidebarProjectSection}>
                <div className={styles.sidebarProject}>
                    <div className={styles.sidebarProjectLogo} aria-hidden="true"> {projectInitial} </div>
                    <div className={styles.sidebarProjectInfo}>
                        <strong className={styles.sidebarProjectName}> {project?.projectName} </strong>
                        <span className={styles.sidebarProjectKey}> {jiraKeys} </span>
                    </div>
                </div>
            </div>

            <button type="button" className={styles.sidebarBack} onClick={onBack} title="Tous les projets">
                <ArrowLeft size={16}/>
                <span>Tous les projets</span>
            </button>
            <div className={`${styles.sidebarSectionHeader} ${styles.sidebarDashboardHeader}`}>
                <span> Dashboards </span>
            </div>
            <nav className={styles.sidebarNavigation} aria-label="Navigation des dashboards">
                {menus.map((menu) => {
                    const Icon = menu.icon;
                    const isSelected = selectedMenu === menu.key;
                    return (
                        <div key={menu.key}>
                            <button type="button" className={`${styles.sidebarMenuItem} ${isSelected ? styles.sidebarMenuItemSelected : ""}`} onClick={() => onMenuChange(menu.key)} title={menu.label}
                            aria-current={isSelected ? "page" : undefined}>
                                <Icon size={17}/>
                                <span>{menu.label}</span>
                            </button>
                        </div>
                    );
                })}
                <div className={styles.sidebarToolsSection}>
                    <div className={styles.sidebarToolsHeader}>
                        <span> Toolbox & Configuration </span>
                    </div>
                    <button type="button" className={styles.sidebarToolButton} onClick={onToolbox} title="Toolbox">
                        <Wrench size={17}/>
                        <span> Toolbox </span>
                    </button>
                    <button type="button" className={styles.sidebarToolButton} onClick={onConfiguration} title="Configuration">
                        <SlidersHorizontal size={17}/>
                        <span> Configuration </span>
                    </button>
                </div>
                <div className={styles.sidebarSettingsSection}>
                    <div className={styles.sidebarSettingsHeader}>
                        <span> Paramètres </span>
                    </div>
                    <button type="button" className={styles.sidebarSettingsButton} onClick={onSettings} title="Paramètres du projet">
                        <Settings size={17}/>
                        <span> Paramètres du projet </span>
                    </button>
                </div>
            </nav>
            {/* <div className={styles.sidebarNavigationDivider}/> */}
            <div className={styles.sidebarBottom}>
                <button type="button" className={styles.sidebarUser} title="Profil utilisateur" aria-label="Profil utilisateur"> <UserRound size={16}/> </button>
            </div>
        </aside>
    );
}