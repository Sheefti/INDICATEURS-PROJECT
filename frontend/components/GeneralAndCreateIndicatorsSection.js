import { Waypoints } from "lucide-react";

export default function GeneralAndCreateIndicatorsSection({form, updateField}) {
    const {
        fluxOverDay, leadTimeForDay, dayForDureeByComplexite, percentageExclusion, modeComplexite,
        objectifSLE70, objectifSLE85, labelSLEOK, labelSLEKO,
        maxDayInVersion, showVersionMoreXTickets, nbLastVersionLoad, numberOfSprintForAnoInc, delaiVaProd, anoIncIsDone,
        filtreSupp
    } = form;

    return (
        <section className="sec">
            <div>
                <h2> <Waypoints size={16}/> Indicateurs </h2>
                <p> Valeurs par défaut prêtes à l'emploi, à modifier au besoin. </p>
            </div>
            <div className="card">
                <details open>
                    <summary> Flux, lead time et complexité </summary>
                    <div className="grid2 detailsContent">
                        <div className="f">
                            <label>
                                Flux par jour
                                <small>flux_over_day</small>
                            </label>
                            <div className="in">
                                <input type="number" value={fluxOverDay} onChange={e => updateField("fluxOverDay", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Lead time (jours)
                                <small>lead_time_for_day</small>
                            </label>
                            <div className="in">
                                <input type="number" value={leadTimeForDay} onChange={e => updateField("leadTimeForDay", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Jours durée / complexité
                                <small> day_for_duree_by_complexite </small>
                            </label>
                            <div className="in">
                                <input type="number" value={dayForDureeByComplexite} onChange={e => updateField("dayForDureeByComplexite", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                % d'exclusion
                                <small> percentage_exclusion </small>
                            </label>
                            <div className="in">
                                <input type="number" value={percentageExclusion} onChange={e => updateField("percentageExclusion", e.target.value)}/>
                            </div>
                        </div>
                        <div className="switchFull">
                            <label className="switch">
                                <input type="checkbox" checked={modeComplexite} onChange={e => updateField("modeComplexite", e.target.checked)}/>
                                <span className="slider"></span>
                                Mode complexité
                            </label>
                        </div>
                    </div>
                </details>

                <details>
                    <summary> Objectifs SLE </summary>
                    <div className="grid2 detailsContent">
                        <div className="f">
                            <label>
                                Objectif SLE 70
                                <small>objectif_sle70</small>
                            </label>
                            <div className="in">
                                <input type="number" value={objectifSLE70} onChange={e => updateField("objectifSLE70", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Objectif SLE 85
                                <small>objectif_sle85</small>
                            </label>
                            <div className="in">
                                <input type="number" value={objectifSLE85} onChange={e => updateField("objectifSLE85", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Label OK
                                <small>label_sle_ok</small>
                            </label>
                            <div className="in">
                                <input value={labelSLEOK} onChange={e => updateField("labelSLEOK", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Label KO
                                <small>label_sle_ko</small>
                            </label>
                            <div className="in">
                                <input value={labelSLEKO} onChange={e => updateField("labelSLEKO", e.target.value)}/>
                            </div>
                        </div>
                    </div>
                </details>

                <details>
                    <summary> Versions, anomalies et mise en prod </summary>
                    <div className="detailsContent">
                        <div className="f">
                            <label>
                                Jours max par version
                                <small>max_day_in_version</small>
                            </label>
                            <div className="in">
                                <input type="number" value={maxDayInVersion} onChange={e => updateField("maxDayInVersion", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Afficher versions {" > "} X tickets
                                <small>show_version_more_x_tickets</small>
                            </label>
                            <div className="in">
                                <input type="number" value={showVersionMoreXTickets} onChange={e => updateField("showVersionMoreXTickets", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Nb versions chargées
                                <small>nb_last_version_load</small>
                            </label>
                            <div className="in">
                                <input type="number" value={nbLastVersionLoad} onChange={e => updateField("nbLastVersionLoad", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Nb sprints ano/inc
                                <small>number_of_sprint_for_ano_inc</small>
                            </label>
                            <div className="in">
                                <input type="number" value={numberOfSprintForAnoInc} onChange={e => updateField("numberOfSprintForAnoInc", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Délai VA → PROD
                                <small>delai_va_prod</small>
                            </label>
                            <div className="in">
                                <input type="number" value={delaiVaProd} onChange={e => updateField("delaiVaProd", e.target.value)}/>
                            </div>
                        </div>
                        <div className="f">
                            <label>
                                Critère clôture ano/inc
                                <small>ano_inc_is_done</small>
                            </label>
                            <div className="in">
                                <input value={anoIncIsDone} onChange={e => updateField("anoIncIsDone", e.target.value)}/>
                            </div>
                        </div>
                    </div>
                </details>

                <details>
                    <summary> Jira avancé </summary>
                    <div className="detailsContent">
                        <div className="f full">
                            <label>
                                Filtre supplémentaire
                                <small>filtre_supp</small>
                            </label>
                            <textarea value={filtreSupp} onChange={e => updateField("filtreSupp", e.target.value)}/>
                        </div>
                    </div>
                </details>
            </div>
        </section>
    );
}