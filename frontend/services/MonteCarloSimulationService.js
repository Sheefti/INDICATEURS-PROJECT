
import _ from 'lodash';

/**
 * Simulation Monte-Carlo basée sur :
 * - l'historique des débits observés,
 * - l'historique des sujets entrants,
 * afin d'estimer le nombre de tickets terminés en un nombre de jours donnés
 * avec un niveau de confiance donné.
 */
export const getHowManyTicket = (nbDay, dataDebits, confidenceLevel) => {
    const simulationResults = [];
    const historicalThroughputs = _.get(dataDebits, "data.tableauDebits.debits", []);
    if(_.size(historicalThroughputs)===0){
        return null;
    }

    const ITERATIONS = 10000; // Nombre d'itérations pour l'estimation : compromis précision / temps de calcul
    for (let simulation = 0; simulation < ITERATIONS; simulation++) {
        let sum = 0;
        // Effectuer J tirages aléatoires et sommer les valeurs
        for (let j = 0; j < nbDay; j++) {
            const randomIndex = Math.floor(Math.random() * historicalThroughputs.length);
            sum += historicalThroughputs[randomIndex];
        }

        simulationResults.push(sum);
    }

    // Tri décroissant afin de récupérer une valeur d'engagement.
    // Avec un niveau de confiance de 85 %, on cherche le nombre de tickets
    // que nous avons 85 % de chances de réaliser au minimum.
    simulationResults.sort(function(a, b) {return b - a;});
    // Calculer l'index du percentile
    const percentileIndex = Math.floor((confidenceLevel) * simulationResults.length);
    // Retourner la valeur au percentile spécifié
    return simulationResults[percentileIndex];
}


/**
 * Simulation Monte-Carlo basée sur :
 * - l'historique des débits observés,
 * - l'historique des sujets entrants,
 * afin d'estimer le nombre de jours nécessaire pour terminer un backlog
 * avec un niveau de confiance donné.
 */
export const getHowManyDayForDone = (nbTickets, debits, debitSujetsCreesDansSprint = [], confidenceLevel) => {
    if(debits === undefined)
        return 0;
    const sumDebits = _.get(debits, "data.tableauDebits.debits", []).reduce((accumulateur, valeurCourante) => {
        return accumulateur + valeurCourante;
    }, 0);

    if(sumDebits === 0)
        return 0;

    const ITERATIONS = 10000; // Nombre d'itérations pour l'estimation : compromis précision / temps de calcul
    const simulatedDays = [];
    // Garde-fou métier : au-delà d'environ 2 ans,
    // la prévision n'a plus vraiment de valeur décisionnelle.
    const MAX_MEANINGFUL_FORECAST_DAYS = 600;
    const historicalThroughputs = _.get(debits, "data.tableauDebits.debits", []);
    const dataIncomingDebits = _.get(debitSujetsCreesDansSprint, "tableauDebits.debits", []);

    if(_.size(dataIncomingDebits) === 0 ){
        dataIncomingDebits.push(0);
    }

    for (let i = 0; i < ITERATIONS; i++) {
        let backlog = nbTickets;
        let nbDay = 0;
        while(backlog > 0 && nbDay < MAX_MEANINGFUL_FORECAST_DAYS){
            const incoming = dataIncomingDebits[Math.floor(Math.random() * dataIncomingDebits.length)];
            backlog -= historicalThroughputs[Math.floor(Math.random() * historicalThroughputs.length)];
            // Simule les nouveaux sujets entrant dans le sprint. Dans la vraie vie : terminés - créés ≠ terminés
            backlog += incoming;
            nbDay++;
        }
        simulatedDays.push(nbDay);
    }

    simulatedDays.sort((a, b) => a - b);
    const length = simulatedDays.length;
    const lengthPercent = Math.ceil(length * confidenceLevel);
    return simulatedDays[lengthPercent - 1];
}