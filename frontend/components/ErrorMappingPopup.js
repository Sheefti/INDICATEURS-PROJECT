"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, X } from "lucide-react";
import "../public/css/ErrorMappingPopup.css";

export default function ErrorMappingPopup({errorMappingStatus = [], mappingCheckComplete = false}) {
    const {key} = useParams();
    const router = useRouter();
    const modalRef = useRef(null);
    const [open, setOpen] = useState(false);

    // Normalise et déduplique les états Jira manquants avant leur affichage.
    const missingStatuses = useMemo(() => {
        return [...new Set(errorMappingStatus.map((status) => String(status ?? "").trim()).filter(Boolean))].sort((statusA, statusB) => statusA.localeCompare(statusB, "fr"));
    }, [errorMappingStatus]);

    // Ouvre automatiquement le popup lorsqu'au moins un statut Jira non mappé est détecté.
    useEffect(() => {
        if (!mappingCheckComplete || !key) {return;}
        if (missingStatuses.length === 0) {
            setOpen(false);
            return;
        }
        const storageKey = `error-mapping-popup-seen-${key}`;
        const popupAlreadySeen = sessionStorage.getItem(storageKey) === "true";
        if (popupAlreadySeen) {
            setOpen(false);
            return;
        }
        sessionStorage.setItem(storageKey, "true");
        setOpen(true);
    }, [mappingCheckComplete, missingStatuses.length, key]);

    // Bloque le défilement de la page tant que le popup est affiché.
    useEffect(() => {
        if (!open) {return;}
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {document.body.style.overflow = previousOverflow;};
    }, [open]);

    // Ferme le popup lorsque l'utilisateur appuie sur la touche Échap.
    useEffect(() => {
        if (!open) {return;}
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {window.removeEventListener("keydown", handleKeyDown);};
    }, [open]);

    // Ferme le popup sans modifier les erreurs de mapping détectées.
    const closePopup = () => {setOpen(false);};

    // Ferme le popup uniquement lorsque le clic cible directement l'arrière-plan.
    const handleOverlayClick = (event) => {
        if (modalRef.current && !modalRef.current.contains(event.target)) {
            closePopup();
        }
    };

    // Redirige vers la page de mapping du projet afin de configurer les états Jira manquants.
    const handleOpenMapping = () => {
        if (!key) {return;}
        router.push(`/project/${key}/settings/mapping`);
    };

    if (!open && missingStatuses.length > 0) {
        return (
            <aside className="error-mapping-banner" role="status" aria-live="polite">
                <div className="error-mapping-banner-icon"> <AlertTriangle size={19} aria-hidden="true"/> </div>
                <div className="error-mapping-banner-content">
                    <strong>
                        {missingStatuses.length} état
                        {missingStatuses.length > 1 ? "s" : ""} Jira non mappé
                        {missingStatuses.length > 1 ? "s" : ""}
                    </strong>
                    <span> Certaines données peuvent être incomplètes tant que le mapping n’est pas terminé. </span>
                </div>
                <button type="button" className="error-mapping-banner-action" onClick={handleOpenMapping}> Accéder au mapping <ArrowRight size={16} aria-hidden="true"/> </button>
            </aside>
        );
    }

    if (!open) {return null;}

    return (
        <div className="error-mapping-overlay" onMouseDown={handleOverlayClick}>
            <section ref={modalRef} className="error-mapping-modal" role="dialog" aria-modal="true" aria-labelledby="error-mapping-title" aria-describedby="error-mapping-description">
                <button type="button" className="error-mapping-close" onClick={closePopup} aria-label="Fermer le popup" title="Fermer"> <X size={20}/> </button>
                <div className="error-mapping-heading">
                    <div className="error-mapping-icon"> <AlertTriangle size={26} aria-hidden="true"/> </div>
                    <div>
                        <span className="error-mapping-eyebrow"> Configuration requise </span>
                        <h2 id="error-mapping-title"> Des états Jira ne sont pas mappés </h2>
                    </div>
                </div>
                <p id="error-mapping-description" className="error-mapping-message"> Certaines données du projet ne peuvent pas être interprétées correctement tant que tous les états Jira ne sont pas associés au workflow. </p>
                <p className="error-mapping-instruction"> Merci de mapper les données dans la configuration du projet.</p>
                <div className="error-mapping-list">
                    <div className="error-mapping-list-header">
                        <span> États à configurer </span>
                        <span className="error-mapping-count"> {missingStatuses.length} </span>
                    </div>
                    <ul>
                        {missingStatuses.map(
                            (status) => (
                                <li key={status}>
                                    <span className="error-mapping-status-dot"/>
                                    <span>{status}</span>
                                </li>
                            )
                        )}
                    </ul>
                </div>
                <div className="error-mapping-actions">
                    <button type="button" className="error-mapping-primary" onClick={handleOpenMapping}> Mapper les états manquants <ArrowRight size={17} aria-hidden="true"/> </button>
                </div>
            </section>
        </div>
    );
}