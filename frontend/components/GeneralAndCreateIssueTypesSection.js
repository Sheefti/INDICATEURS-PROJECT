import { useState } from "react";
import { CircleAlert } from "lucide-react";

export default function GeneralAndCreateIssueTypesSection({form, updateList}) {
    const {anomalies,incidents} = form;
    const [newAnomalie, setNewAnomalie] = useState("");
    const [newIncident, setNewIncident] = useState("");

    const addAnomalie = event => {
        if (event.key !== "Enter") return;

        event.preventDefault();
        const value = newAnomalie.trim();
        if (!value) return;

        updateList("anomalies", currentAnomalies => [...currentAnomalies, {id: crypto.randomUUID(), label: value, selected: true}]);
        setNewAnomalie("");
    };

    const toggleAnomalie = index => {
        updateList("anomalies", currentAnomalies => currentAnomalies.map((item, itemIndex) => itemIndex === index ? {...item, selected: !item.selected} : item));
    };

    const addIncident = event => {
        if (event.key !== "Enter") return;

        event.preventDefault();
        const value = newIncident.trim();
        if (!value) return;

        updateList("incidents", currentIncidents => [...currentIncidents, {id: crypto.randomUUID(), label: value, selected: true}]);
        setNewIncident("");
    };

    const toggleIncident = index => {
        updateList("incidents", currentIncidents => currentIncidents.map((item, itemIndex) => itemIndex === index ? {...item, selected: !item.selected} : item));
    };

    return (
        <section className="sec">
            <div>
                <h2> <CircleAlert size={16}/> Anomalies et incidents </h2>
                <p> Sélectionnez les types existants ou ajoutez-en un nouveau. </p>
            </div>
            <div className="card">
                <div className="f full">
                    <div className="chipsTitle"> Types d'anomalie </div>
                    <div className="chipsContainer">
                        {
                            anomalies.map((item,index) => (
                                <div key={item.id} className={item.selected ? "chip chipSelected" : "chip"} onClick={() => toggleAnomalie(index)}>
                                    {item.selected && "✓ "}
                                    {item.label}
                                </div>
                            ))
                        }
                        <input className="chipInput" value={newAnomalie} placeholder="Nouveau type puis Entrée" onChange={(e) => setNewAnomalie(e.target.value)} onKeyDown={addAnomalie}/>
                    </div>
                </div>
                <div className="f full">
                    <div className="chipsTitle"> Types d'incident </div>
                    <div className="chipsContainer">
                        {incidents.map((item,index) => (<div key={item.id} className={item.selected ? "chip chipSelected" : "chip"} onClick={() => toggleIncident(index)}> {item.selected && "✓ "} {item.label} </div>))}
                        <input className="chipInput" value={newIncident} placeholder="Nouveau type puis Entrée" onChange={(e) => setNewIncident(e.target.value)} onKeyDown={addIncident}/>
                    </div>
                </div>
            </div>
        </section>
    );
}