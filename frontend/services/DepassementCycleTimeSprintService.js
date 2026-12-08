import _ from 'lodash';

/**
 * Retourne les tickets qui dépassent le lead time attendu
 * pour leur statut en fonction d'un percentile donné.
 *
 * @param {Array} tickets - liste des tickets
 * @param {Object} cycleTimesByStatus - seuils de cycle time par statut et percentile
 * @param {string} percentile - ex: 'p75', 'p85'
 * @returns {Array} tickets en dépassement
 */
export const findLateTicketsByPercentile = (tickets, cycleTimesByStatus, percentile, selectedEpic ='ALL', selectedLabel ='ALL') => {
    if (!tickets || !cycleTimesByStatus || !percentile) {
        return [];
    }

    if(percentile === "pAll" && selectedEpic === "ALL" && selectedLabel === "ALL")
        return tickets;

    let ticketsFilted = tickets;
    if(selectedLabel !== 'ALL') ticketsFilted = ticketsFilted.filter(t => {
        return t.labels.includes(selectedLabel)
    });

    if(selectedEpic !== 'ALL') ticketsFilted = ticketsFilted.filter(t => t.epicLink === selectedEpic);

    if(percentile !== "pAll") ticketsFilted = _.filter(ticketsFilted, ticket => {
            const status = _.get(ticket, "status");
            const cycleTimeValue = getCycleTimeForStatusAndPercentile(cycleTimesByStatus, status, percentile);
            const ticketValue = getTicketCycleTimeByStatut(ticket, status);
            return ticketValue > cycleTimeValue;
        });

    return ticketsFilted;
}

function getCycleTimeForStatusAndPercentile(cycleTimesByStatus, status, percentile){
    if(_.get(status, "etat") === "-3"){
        return _.get(cycleTimesByStatus, `leadTimeBacklogProduit.${percentile}`);
    } else if (_.get(status, "etat") === "-2"){
        return _.get(cycleTimesByStatus, `leadTimeAnalyse.${percentile}`);
    } else if (_.get(status, "etat") === "-1"){
        return _.get(cycleTimesByStatus, `leadTimeAffinage.${percentile}`);
    } else if (_.get(status, "etat") === "0"){
        return _.get(cycleTimesByStatus, `leadTimeBacklogDev.${percentile}`);
    } else if (_.get(status, "etat") === "1"){
        return _.get(cycleTimesByStatus, `leadTimeOngoing.${percentile}`);
    } else if (_.get(status, "etat") === "1.1"){
        return _.get(cycleTimesByStatus, `leadTimeDeploy.${percentile}`);
    } else if (_.get(status, "etat") === "2"){
        return _.get(cycleTimesByStatus, `leadTimeBacklogRecette.${percentile}`);
    } else if (_.get(status, "etat") === "3"){
        return _.get(cycleTimesByStatus, `leadTimeRecette.${percentile}`);
    } else if (_.get(status, "etat") === "4"){
        return _.get(cycleTimesByStatus, `leadTimeMiseEnProd.${percentile}`);
    }
    return null;
}

function getTicketCycleTimeByStatut(ticket, status){
    if(_.get(status, "etat") === "-3"){
        return _.get(ticket, "cyclesTimes.cycleTimeBacklogProduit.time");
    } else if (_.get(status, "etat") === "-2"){
        return _.get(ticket, "cyclesTimes.cycleTimeAffinage.time");
    } else if (_.get(status, "etat") === "-1"){
        return _.get(ticket, "cyclesTimes.cycleTimeEstimation.time");
    } else if (_.get(status, "etat") === "0"){
        return _.get(ticket, "cyclesTimes.cycleTimeBacklogSprint.time");
    } else if (_.get(status, "etat") === "1"){
        return _.get(ticket, "cyclesTimes.cycleTimeEnCours.time");
    } else if (_.get(status, "etat") === "1.1"){
        return _.get(ticket, "cyclesTimes.cycleTimeEnAttenteLivraison.time");
    } else if (_.get(status, "etat") === "2"){
        return _.get(ticket, "cyclesTimes.cycleTimeBacklogRecette.time");
    } else if (_.get(status, "etat") === "3"){
        return _.get(ticket, "cyclesTimes.cycleTimeRecette.time");
    } else if (_.get(status, "etat") === "4"){
        return _.get(ticket, "cyclesTimes.cycleTimeMEP.time");
    }
    return 0;
}