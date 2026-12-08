import { generateDistinctColors, generateDistinctBackgroundColors } from '../utils/ColorsUtils';
import { isDateMoreRecent } from '../utils/DateUtils';
import { getValueLeadTime } from './LeadTimeService';
import _ from 'lodash';
import { subDays } from 'date-fns';
import { fr } from 'date-fns/locale/fr';

export const getSLEByComplexite = (tickets, configuration) => {
    const dayForDureeByComplexite = _.get(configuration, "fluxConfig.dayForDureeByComplexite", 180);
    const percentageExclusion = _.get(configuration, "fluxConfig.percentageExclusion", 10);
    var dateActuelle = new Date();
    var listComplexite = [];
    var dateParam = subDays(dateActuelle, dayForDureeByComplexite);
    var result = []
    let filteredTickets = _.filter(tickets, ticket => {
        return _.some(_.get(ticket, "changelogStatus", []), change => {
            if(!["4", "5"].includes(change.lastEtat))
                return isDateMoreRecent(change.date, dateParam);
            return false;
        });
    });

    _.forEach(filteredTickets, ticket => {
        if(_.get(ticket, "cyclesTimes.sle.done")){
            let complexite = _.get(ticket, "complexite", 0);
            if(complexite === "" || complexite === null){
                complexite = 0;
            }
            listComplexite.push(complexite);
            result.push({"x":complexite, "y":_.get(ticket, "cyclesTimes.sle.time"), "key":_.get(ticket, "key"), "ticket":ticket, "visionSLE":_.get(ticket, "visionSLE", "absent"), labels:_.get(ticket, "labels", []), epicLink:_.get(ticket, "epicLink") })
        }
    });

    listComplexite = _.uniq(listComplexite).sort((a, b) => a - b);
    const sortedResult = [...result].sort((a, b) => a.y - b.y)
    const value85 = getValueLeadTime(sortedResult, 0.85);
    const values85 = _.times(_.size(listComplexite), () => _.get(value85, "y"));
    const value70 = getValueLeadTime(sortedResult, 0.7);
    const values70 = _.times(_.size(listComplexite), () => _.get(value70, "y"));
    return {
        data: reduceListByTopY(result, percentageExclusion),
        values85: values85,
        values70: values70,
        listComplexite: listComplexite,
        tickets: filteredTickets
    };
}

function reduceListByTopY(data, percentageExclusion) {
    // Vérification des entrées
    if (!Array.isArray(data) || data.length === 0) {
        return data;
    }

    // Calcul du nombre d'éléments à supprimer
    const elementsToRemove = Math.ceil(data.length * percentageExclusion / 100);
    // Tri des données par y décroissant
    const sortedData = [...data].sort((a, b) => b.y - a.y);
    // Suppression des éléments avec les plus grands y
    const reducedData = sortedData.slice(elementsToRemove);
    // Retour dans l'ordre original (optionnel)
    return reducedData;
}