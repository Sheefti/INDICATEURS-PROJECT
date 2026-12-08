import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Timer, X } from "lucide-react";

export default function GeneralAndCreateSprintSection({form, stopSprintOptions = [], ignoredSprintOptions = [], sprintsLoading = false, sprintsError = null, updateField}) {
    const {nbWeekInSprint, stopSprint, offsetTicketBySprint, ignoredSprint} = form;
    const [ignoredSprintMenuOpen, setIgnoredSprintMenuOpen] = useState(false);
    const ignoredSprintMenuRef = useRef(null);
    const selectedIgnoredSprints = Array.isArray(ignoredSprint) ? ignoredSprint : [];

    useEffect(() => {
        const handleClickOutside = event => {
            if (ignoredSprintMenuRef.current && !ignoredSprintMenuRef.current.contains(event.target)) {
                setIgnoredSprintMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {document.removeEventListener("mousedown", handleClickOutside);};
    }, []);

    const toggleIgnoredSprint = sprintName => {
        const nextIgnoredSprints = selectedIgnoredSprints.includes(sprintName) ? selectedIgnoredSprints.filter(name => name !== sprintName) : [...selectedIgnoredSprints, sprintName];
        updateField("ignoredSprint", nextIgnoredSprints);
    };

    const removeIgnoredSprint = sprintName => {
        updateField("ignoredSprint", selectedIgnoredSprints.filter(name => name !== sprintName));
    };

    return (
        <section className="sec">
            <div>
                <h2> <Timer size={16}/> Sprints </h2>
                <p> Durée et règles de décompte des sprints. </p>
            </div>
            <div className="card">
                <div className="grid2">
                    <div className="f">
                        <label>
                            Semaines par sprint
                            <small> nb_week_in_sprint </small>
                        </label>
                        <div className="in">
                            <input type="number" value={nbWeekInSprint} onChange={e => updateField("nbWeekInSprint", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label htmlFor="stopSprint">
                            Sprint de fin
                            <small> stop_sprint </small>
                        </label>
                        <div className="in">
                            <select id="stopSprint" value={String(stopSprint ?? "")} onChange={(event) => updateField("stopSprint", event.target.value)}>
                                <option value="" disabled> Sélectionnez une étape </option>
                                {stopSprintOptions.map((option) => (<option key={option.value} value={option.value}> {option.label} </option>))}
                            </select>
                        </div>
                        <div className="hint"> Étape du workflow considérée comme la fin du sprint. </div>
                    </div>
                    <div className="f">
                        <label>
                            Réservation capacitaire par sprint
                            <small> offset_ticket_by_sprint </small>
                        </label>
                        <div className="in">
                            <input type="number" value={offsetTicketBySprint} onChange={e => updateField("offsetTicketBySprint", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Sprints ignorés
                            <small>ignore_sprint</small>
                        </label>
                        <div className="ignoredSprintSelect" ref={ignoredSprintMenuRef}>
                            <button type="button" className={`ignoredSprintSelectButton ${ignoredSprintMenuOpen ? "ignoredSprintSelectButtonOpen" : ""}`} disabled={sprintsLoading || Boolean(sprintsError)} onClick={() => setIgnoredSprintMenuOpen(open => !open)}>
                                <span> {sprintsLoading ? "Chargement des sprints..." : selectedIgnoredSprints.length === 0 ? "Sélectionnez les sprints à ignorer" : `${selectedIgnoredSprints.length} sprint${selectedIgnoredSprints.length > 1 ? "s" : ""} sélectionné${selectedIgnoredSprints.length > 1 ? "s" : ""}`} </span>
                                <ChevronDown size={17} className={ignoredSprintMenuOpen ? "ignoredSprintChevronOpen": ""}/>
                            </button>
                            {ignoredSprintMenuOpen && (
                                <div className="ignoredSprintMenu">
                                    {ignoredSprintOptions.map(option => {
                                        const selected = selectedIgnoredSprints.includes(option.value);
                                        return (
                                            <button type="button" key={option.value} className={`ignoredSprintOption ${selected ? "ignoredSprintOptionSelected" : ""}`} onClick={() => toggleIgnoredSprint(option.value)}>
                                                <span className="ignoredSprintCheckbox"> {selected && <Check size={14}/>} </span>
                                                <span className="ignoredSprintOptionLabel"> {option.label} </span>
                                            </button>
                                        );
                                    })}
                                    {ignoredSprintOptions.length === 0 && (<div className="ignoredSprintEmpty"> Aucun sprint disponible </div>)}
                                </div>
                            )}
                        </div>
                        {selectedIgnoredSprints.length > 0 && (
                            <div className="ignoredSprintChips">
                                {selectedIgnoredSprints.map(sprintName => (
                                    <span className="ignoredSprintChip" key={sprintName}>
                                        <span>{sprintName}</span>
                                        <button type="button" aria-label={`Retirer ${sprintName}`} onClick={() => removeIgnoredSprint(sprintName)}> <X size={13}/> </button>
                                    </span>
                                ))}
                            </div>
                        )}
                        {sprintsError && (<div className="hint ignoredSprintError"> Impossible de charger les sprints Jira. </div>)}
                        {!sprintsLoading && !sprintsError && (<div className="hint"> Cliquez sur les sprints à ignorer. Aucun maintien de Ctrl n’est nécessaire. </div>)}
                    </div>
                </div>
            </div>
        </section>
    );
}