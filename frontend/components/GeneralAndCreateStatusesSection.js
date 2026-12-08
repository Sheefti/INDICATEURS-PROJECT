import { useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";

const STATUS_FIELD_BY_TAB = {status: "ticketStatus", action: "actionStatus", epic: "epicStatus"};

export default function GeneralAndCreateStatusesSection({form, updateList}) {
    const {ticketStatus, actionStatus, epicStatus} = form;
    const [activeStatusTab, setActiveStatusTab] = useState("status");
    const [projectTemplate, setProjectTemplate] = useState("paiements");

    const addStatus = () => {
        if (activeStatusTab === "status") {
            updateList("ticketStatus", currentStatus => [...currentStatus, {id: crypto.randomUUID(), code: "", etat: "", enumTime: 1, ignoreDebit: false}]);
            return;
        }

        if (activeStatusTab === "action") {
            updateList("actionStatus", currentStatus => [...currentStatus, {id: crypto.randomUUID(), code: "", etat: ""}]);
            return;
        }

        updateList("epicStatus", currentStatus => [...currentStatus, {id: crypto.randomUUID(), code: "", etat: ""}]);
    };

    const removeStatus = index => {
        const fieldByTab = {status: "ticketStatus", action: "actionStatus", epic: "epicStatus"};
        const field = fieldByTab[activeStatusTab];
        updateList(field, currentStatus => currentStatus.filter((_, itemIndex) => itemIndex !== index));
    };

    const updateStatus = (index, field, value) => {
        const fieldByTab = {status: "ticketStatus", action: "actionStatus", epic: "epicStatus"};
        const statusField = fieldByTab[activeStatusTab];
        updateList(statusField, currentStatus => currentStatus.map((row, itemIndex) => itemIndex === index ? {...row, [field]: value} : row));
    };

    return (
        <section className="sec">
            <div>
                <h2> <ChartNoAxesCombined size={16}/> Statuts </h2>
                <p> Correspondance entre statuts Jira et états internes. Partez d'un modèle pour gagner du temps. </p>
            </div>
            <div className="card">
                <div className="f full">
                    <label> Partir d'un projet existant </label>
                    <div className="in">
                        <select value={projectTemplate} onChange={(e) => setProjectTemplate(e.target.value)}>
                            <option value="paiements"> Paiements </option>
                            <option value="comp"> Gestion des Compétences </option>
                            <option value="vide"> Vide </option>
                        </select>
                    </div>
                </div>
                <div className="tabs">
                    <button type="button" className={activeStatusTab === "status" ? "tab on" : "tab"} onClick={() =>setActiveStatusTab("status")}> Tickets </button>
                    <button type="button" className={activeStatusTab === "action" ? "tab on" : "tab"} onClick={() => setActiveStatusTab("action")}> Actions </button>
                    <button type="button" className={activeStatusTab === "epic" ? "tab on" : "tab"} onClick={() => setActiveStatusTab("epic")}> Epics </button>
                </div>
                {activeStatusTab === "status" && (
                    <>
                        <table className="statusTable">
                            <thead>
                                <tr>
                                    <th> Statut Jira </th>
                                    <th> État </th>
                                    <th> Temps </th>
                                    <th> Ignorer </th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {ticketStatus.map((row, index) => (
                                    <tr key={row.id}>
                                        <td> <input type="text" value={row.code ?? ""} onChange={(e) => updateStatus(index, "code", e.target.value)}/> </td>
                                        <td> <input type="text" value={row.etat ?? ""} onChange={(e) => updateStatus(index, "etat", e.target.value)}/> </td>
                                        <td> <input type="number" value={row.enumTime ?? ""} onChange={e => updateStatus(index, "enumTime", e.target.value)}/> </td>
                                        <td className="c"> <input type="checkbox" checked={Boolean(row.ignoreDebit)} onChange={(e) => updateStatus(index, "ignoreDebit", e.target.checked)}/> </td>
                                        <td> <button type="button" className="x" onClick={() => removeStatus(index)}> ✕ </button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="statusActions">
                            <button type="button" className="addStatusBtn" onClick={addStatus}> + Ajouter un statut </button>
                        </div>
                    </>
                )}
                {activeStatusTab === "action" && (
                    <>
                        <table className="statusTable">
                            <thead>
                                <tr>
                                    <th>Statut Jira</th>
                                    <th>État</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {actionStatus.map((row,index) => (
                                    <tr key={row.id}>
                                        <td> <input type="text" value={row.code ?? ""} onChange={(e)=> updateStatus(index, "code", e.target.value)}/> </td>
                                        <td> <input type="text" value={row.etat ?? ""} onChange={(e)=>updateStatus(index, "etat", e.target.value)}/> </td>
                                        <td> <button type="button" className="x" onClick={() => removeStatus(index)}> ✕ </button> </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="statusActions">
                            <button type="button" className="addStatusBtn" onClick={addStatus}> + Ajouter un statut </button>
                        </div>
                    </>
                )}
                {activeStatusTab === "epic" && (
                    <>
                        <table className="statusTable">
                            <thead>
                                <tr>
                                    <th>Statut Jira</th>
                                    <th>État</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {epicStatus.map((row,index) => (
                                    <tr key={row.id}>
                                        <td> <input type="text" value={row.code ?? ""} onChange={(e)=> updateStatus(index, "code", e.target.value)}/> </td>
                                        <td> <input type="text" value={row.etat ?? ""} onChange={(e)=> updateStatus(index,"etat",e.target.value)}/> </td>
                                        <td> <button type="button" className="x" onClick={() => removeStatus(index)}> ✕ </button> </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="statusActions">
                            <button type="button" className="addStatusBtn" onClick={addStatus}> + Ajouter un statut </button>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}