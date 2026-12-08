export const getLabels = (modeComplexite) => {
    if(modeComplexite){
        return {
            burndown:{
                burndownRestant:"Velocité restante",
                burndownRestantTheorique:"Velocité restante théorique",
                burndownRestantDeduis:"Velocité restante déduis de la velocité ajoutée",
                burndownRestantTheoriqueDeduis:"Velocité restante théorique déduis de la Velocité ajoutés",
                burndownNonDemarres:"Velocité non démarrée à date"
            },
            recette:{
                backlog:"Tickets Backlog Recette",
                enCours:"Tickets En cours de Recette",
                valides:"Tickets Validés",
                backlogCumules:"Tickets Backlog Recette cumulés",
                bloques:"Tickets Recette blockés"
            },
            velocite:{
                initial:"Velocité initiale dans le sprint",
                initialWithAnoInc:"Velocité initiale dans le sprint avec les Anomalies et Incidents",
                total:"Velocité du sprint",
                done:"Velocité done",
                cree:"Vélocité créés dans le sprint",
                ajout:"Vélocité ajoutées dans le sprint"
            },
            projection:{
                projection:"Velocité planifiée dans le sprint",
                velocite:"Velocité moyenne"
            }
        };
    }else{
        return {
            burndown:{
                burndownRestant:"Tickets restants",
                burndownRestantTheorique:"Tickets restants théorique",
                burndownRestantDeduis:"Tickets restants déduis des tickets ajoutés",
                burndownRestantTheoriqueDeduis:"Tickets restants théoriques déduis des tickets ajoutés",
                burndownNonDemarres:"Tickets non démarrés à date"
            },
            recette:{
                backlog:"Tickets Backlog Recette",
                enCours:"Tickets En cours de Recette",
                valides:"Tickets Validés",
                backlogCumules:"Tickets Backlog Recette cumulés",
                bloques:"Tickets Recette blockés"
            },
            velocite:{
                initial:"Nombre initial de ticket dans le sprint",
                initialWithAnoInc:"Nombre initial de ticket dans le sprint avec les Anomalies et Incidents",
                total:"Nombre de ticket dans le sprint",
                done:"Nombre de ticket Done",
                cree:"Nombre de ticket créés dans le sprint",
                ajout:"Nombre de ticket ajoutées dans le sprint"
            },
            projection:{
                projection:"Nombre initial de ticket dans le sprint",
                velocite:"Débit moyenne"
            }
        };
    }
}