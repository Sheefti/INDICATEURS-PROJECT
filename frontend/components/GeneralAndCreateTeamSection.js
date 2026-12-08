import { User, Users } from "lucide-react";

export default function GeneralAndCreateTeamSection({form, updateField}) {
    const {productOwner, scrumMaster, deliveryLead, responsableSolution, chefProjet} = form;

    return (
        <section className="sec">
            <div>
                <h2> <Users size={16}/> Équipe</h2>
                <p> Personnes rattachées au projet. Tous les champs sont facultatifs. </p>
            </div>
            <div className="card">
                <div className="grid2">
                    <div className="f">
                        <label>
                            Product Owner
                            <small> productowner </small>
                        </label>
                        <div className="in">
                            <User size={16}/>
                            <input value={productOwner} onChange={e => updateField("productOwner", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Scrum Master
                            <small> scrummaster </small>
                        </label>
                        <div className="in">
                            <Users size={16}/>
                            <input value={scrumMaster} onChange={e => updateField("scrumMaster", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Delivery Lead
                            <small> deliverylead</small>
                        </label>
                        <div className="in">
                            <input value={deliveryLead} onChange={e => updateField("deliveryLead", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Responsable Solution
                            <small> responsablesolution </small>
                        </label>
                        <div className="in">
                            <input value={responsableSolution} onChange={e => updateField("responsableSolution", e.target.value)}/>
                        </div>
                    </div>
                    <div className="f">
                        <label>
                            Chef de projet
                            <small> chefprojet </small>
                        </label>
                        <div className="in">
                            <input value={chefProjet} onChange={e => updateField("chefProjet", e.target.value)}/>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}