import _ from 'lodash';
import {isBefore, addDays, isAfter} from 'date-fns';

export const getIncAferLivraisonProd = (tickets, versions, project, ticketMinInVersion = 10) => {
    const confIncident = _.get(project, "incident", []);
    const ticketsInc = _.filter(tickets, ticket => {
        let type = _.get(ticket, "issuetype.name");
        return confIncident.includes(type);
    });
    const result = [];
    const now = new Date();

    _.forEach(versions, version => {
        const dateProd = _.get(version, "dateLivraisons.PROD.realisee") ? new Date(_.get(version, "dateLivraisons.PROD.realisee")) :
                         _.get(version, "dateLivraisons.PROD.prevue") ? new Date(_.get(version, "dateLivraisons.PROD.prevue")) :
                         _.get(version, "releaseDate") ? new Date(_.get(version, "releaseDate")) :
                         null;
        const nameVersion = version.name;
        if(dateProd !== null && isBefore(dateProd, now) && _.size(_.get(version, "tickets", [])) >= ticketMinInVersion){
            const dateProdAfterS1 = addDays(dateProd, 7);
            const dateProdAfterS1S2 = addDays(dateProd, 14);
            const ticketsAnoForVersionS1 = _.filter(ticketsInc, ticket => {
                const created = new Date(_.get(ticket, "created"));
                return isBefore(dateProd, created) && isAfter(dateProdAfterS1, created);
            });
            const ticketsAnoForVersionS1S2 = _.filter(ticketsInc, ticket => {
                const created = new Date(_.get(ticket, "created"));
                return isBefore(dateProd, created) && isAfter(dateProdAfterS1S2, created);
            });

            const nbTicketsInVersion = _.size(_.get(version, "tickets", []));

            result.push({
                dateProd:dateProd,
                nameVersion: nameVersion,
                nbIncS1: _.size(ticketsAnoForVersionS1),
                nbIncS2: _.size(ticketsAnoForVersionS1S2) - _.size(ticketsAnoForVersionS1),
                nbIncParTicketInVersion: _.size(ticketsAnoForVersionS1S2)/nbTicketsInVersion
            });
        }
    });

    return _.takeRight(_.sortBy(result, "dateProd"), 12);
}