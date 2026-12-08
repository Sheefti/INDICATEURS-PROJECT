"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FolderOpen, Plus, Search } from "lucide-react";
import styles from "../public/css/Projects.module.css";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const getInitials = (name) => {
    if (!name) {return "";}

    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
        return parts[0].charAt(0).toUpperCase();
    }

    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const getJiraKeys = (projectJiraKey) => {
    if (Array.isArray(projectJiraKey) && projectJiraKey.length > 0) {
        return projectJiraKey.join(", ");
    }

    if (typeof projectJiraKey === "string" && projectJiraKey.trim()) {
        return projectJiraKey;
    }

    return "À définir";
};

function ProjectMember({role, name}) {
    return (
        <div className={styles.projectRole}>
            <div className={`${styles.projectAvatar} ${!name ? styles.projectAvatarEmpty : ""}`}> {name ? getInitials(name) : <Plus size={11}/>} </div>
            <div className={styles.projectRoleText}>
                <span className={styles.projectRoleLabel}> {role} </span>
                <span className={`${styles.projectRoleName} ${!name ? styles.projectRoleUndefined : ""}`}> {name || "À définir"} </span>
            </div>
        </div>
    );
}

export default function Home() {
    const [projects, setProjects] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {document.title = "COMPASS - Navigate your Agile Delivery";}, []);

    useEffect(() => {
        const fetchProjects = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await fetch(`${API_BASE_URL}/projects`, {cache: "no-store",});
                if (!response.ok) {
                    throw new Error("Erreur lors de la récupération des projets.");
                }

                const data = await response.json();
                const sortedProjects = [...data].sort((projectA, projectB) => String(projectA.projectName ?? "").localeCompare(String(projectB.projectName ?? ""), "fr", {sensitivity: "base"}));
                setProjects(sortedProjects);

            } catch (fetchError) {
                setError(fetchError.message);

            } finally {
                setLoading(false);
            }
        };
        fetchProjects();
    }, []);

    const showProjects = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase("fr");
        if (!normalizedSearch) {
            return projects;
        }

        return projects.filter((project) => {
            const searchableValues = [
                project.projectName,
                project.scrummaster,
                project.productowner,
                project.chefprojet,
                project.responsablesolution,
                project.deliverylead,
                ...(Array.isArray(project.projectJiraKey) ? project.projectJiraKey : [project.projectJiraKey]),
            ];

            return searchableValues.some((value) => String(value ?? "").toLocaleLowerCase("fr").includes(normalizedSearch));
        });
    }, [projects, search]);

    return (
        <div className={styles.projectsPage}>
            <main className={styles.projectsMain}>
                <section className={styles.projectsHeading}>
                    <div className={styles.projectsHeadingIcon}> <FolderOpen size={30}/> </div>
                    <div className={styles.projectsHeadingContent}>
                        <div className={styles.projectHeroEyebrow}><span> COMPASS - Navigate your Agile Delivery </span></div>
                        <h1>Projets disponibles</h1>
                        <span> Sélectionnez un projet pour accéder à ses indicateurs et à ses tableaux de bord. </span>
                    </div>
                </section>

                <section className={styles.projectsToolbar}>
                    <label className={styles.projectsSearch}>
                        <Search size={16}/>
                        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom du projet, nom ou prénom..." aria-label="Rechercher un projet"/>
                    </label>
                    <div className={styles.projectsCount}>
                        <strong> {showProjects.length} projet{showProjects.length > 1 ? "s" : ""} </strong>
                        {search && (<span>sur {projects.length}</span>)}
                    </div>
                </section>

                {loading && (
                    <div className={styles.projectsState}>
                        <div className={styles.projectsLoader}/>
                        <strong> Chargement des projets... </strong>
                        <span> La liste des projets est en cours de récupération. </span>
                    </div>
                )}

                {!loading && error && (
                    <div className={`${styles.projectsState} ${styles.projectsStateError}`}>
                        <strong> Impossible de charger les projets </strong>
                        <span>{error}</span>
                    </div>
                )}

                {!loading && !error && showProjects.length === 0 && (
                    <div className={styles.projectsState}>
                        <Search size={28}/>
                        <strong> Aucun projet trouvé </strong>
                        <span> Aucun projet ne correspond à la recherche « {search} ». </span>
                    </div>
                )}

                {!loading && !error && showProjects.length > 0 && (
                    <section className={styles.projectsGrid}>
                        {showProjects.map((project) => {
                            const projectManager = project.scrummaster || project.chefprojet;
                            const projectManagerRole = project.scrummaster ? "Scrum Master" : "Chef de projet";
                            const jiraKeys = getJiraKeys(project.projectJiraKey);
                            return (
                                <Link key={project.key} href={`/project/${project.key}`} className={styles.projectCard}>
                                    <div className={styles.projectCardName} title={project.projectName}> {project.projectName} </div>
                                    <div className={styles.projectCardRule}/>
                                    <div className={styles.projectRoles}>
                                        <ProjectMember role={projectManagerRole} name={projectManager}/>
                                        <ProjectMember role="Product Owner" name={project.productowner}/>
                                    </div>
                                    <div className={styles.projectCardFooter}>
                                        <span className={styles.projectJiraKey} title={`Jira Key : ${jiraKeys}`}> Jira Key : {jiraKeys} </span>
                                        <ChevronRight className={styles.projectCardGo} size={17}/>
                                    </div>
                                </Link>
                            );
                        })}
                    </section>
                )}
            </main>
        </div>
    );
}