import { Folder, KeyRound, X } from "lucide-react";
import { useState } from "react";

export default function GeneralAndCreateIdentitySection({form, updateField, showProjectKey = false}) {
    const {projectName, projectKey, projectJiraKey, board, originBoardId, mode, localisation} = form;
    const [newJiraKey, setNewJiraKey] = useState("");
    const jiraKeys = projectJiraKey.split(",").map(key => key.trim()).filter(Boolean);

    const addJiraKey = event => {
        if (event.key !== "Enter") {return;}
        event.preventDefault();
        const value = newJiraKey.trim().toUpperCase();
        if (!value) {return;}
        if (jiraKeys.includes(value)) {return;}
        updateField("projectJiraKey", [...jiraKeys, value].join(", "));
        setNewJiraKey("");
    };

    const removeJiraKey = indexToRemove => {
        updateField("projectJiraKey", jiraKeys .filter((_, index) => index !== indexToRemove).join(", "));
    };

    return (
        <section className="sec">
            <div>
                <h2> <Folder size={16}/> Informations générales </h2>
                <p> Identité du projet, board Jira et mode de fonctionnement. </p>
            </div>
            <div className="card">
                <div className="grid2">
                    <div className="f">
                        <label>
                            Nom du projet
                            <span className="required">*</span>
                            <small>project_name</small>
                        </label>

                        <div className="in">
                            <Folder size={16}/>
                            <input value={projectName} onChange={e => updateField("projectName", e.target.value)} placeholder="Paiements" />
                        </div>
                    </div>

                    <div className="f">
                        <label>
                            Clé du projet
                            <span className="required">*</span>
                            <small>key</small>
                        </label>
                        <div className="in">
                            <KeyRound size={16}/>
                            <input value={projectKey} onChange={e => updateField("projectKey", e.target.value.toUpperCase())} placeholder="BFZRCH" />
                        </div>
                        <span className="hint"> Unique, en majuscules. </span>
                    </div>
                    <div className="f full">
                        <label>
                            Clés Jira
                            <span className="required">*</span>
                            <small>PROJECT_JIRA_KEY</small>
                        </label>
                        <div className="chipsContainer jiraKeysContainer">
                            {jiraKeys.map((key, index) => (
                                <div key={key} className="chip chipSelected jiraChip">
                                    <KeyRound size={12} />
                                    {key}
                                    <button type="button" className="jiraChipRemove" onClick={() => removeJiraKey(index)}> <X size={12} /> </button>
                                </div>
                            ))}
                            <input className="chipInput" value={newJiraKey} placeholder="Nouvelle clé Jira puis Entrée" onChange={e => setNewJiraKey(e.target.value.toUpperCase())} onKeyDown={addJiraKey}/>
                        </div>
                        <span className="hint"> Appuyez sur Entrée pour ajouter une clé Jira. </span>
                    </div>
                    <div className="f">
                        <label>
                            Board Jira
                            <small> board</small>
                        </label>
                        <div className="in">
                            <input type="number" value={board} onChange={e => updateField("board", e.target.value)} placeholder="4948"/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Board Jira d'origine
                            <small> origin_board_id </small>
                        </label>
                        <div className="in">
                            <input type="number" value={originBoardId} onChange={e => updateField("originBoardId", e.target.value)} placeholder="4948"/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Mode
                            <small> mode</small>
                        </label>
                        <div className="in">
                            <select value={mode} onChange={e => updateField("mode", e.target.value)}>
                                <option value="scrumban"> scrumban</option>
                                <option value="scrum"> scrum </option>
                                <option value="kanban"> kanban </option>
                            </select>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Localisation
                            <small> localisation </small>
                        </label>
                        <div className="in">
                            <input value={localisation} onChange={e => updateField("localisation", e.target.value)} placeholder="godzilla"/>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}