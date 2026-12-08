import { getNbTickets, getEtatDoneSprint, getEtatInSprint, valueComplexiteTicket } from '../utils/TicketUtils';
import { getNumberDayWorkedBetweenTwoDates } from '../utils/DateUtils';
import _ from 'lodash';
import { isAfter, isBefore, setHours, setMinutes} from 'date-fns';
import { fr } from 'date-fns/locale/fr';

export const getProjectionSprint = (velocite, lastFuturSprints, ticketsFuturBySprint, config) =>{
    const stopSprint = _.get(config, "sprintConfig.stopSprint", "4");
    const offsetTicketBySprint = _.get(config, "sprintConfig.offsetTicketBySprint", 0);
    const nbWeekInSprint = _.get(config, "sprintConfig.nbWeekInSprint", 3);
    let labels = [];
    let informationsSprints = [];

    let moyVel = _.mean(_.map(_.get(velocite, "nbTicketsDoneByDayBySprint", []), v => { return v * 5 * nbWeekInSprint}));
    let moyNew = _.mean(_.map(_.get(velocite, "nbTicketsNewCreatedInSprintByDayBySprint", []), v => { return v * 5 * nbWeekInSprint}));
    let moyNewByDay = _.mean(_.get(velocite, "nbTicketsNewCreatedInSprintByDayBySprint", []));

    let moyVelocite = [];
    let moyNewTickets = [];
    let moyNewTicketsByDay = [];

    if(_.size(lastFuturSprints) > 0){
        _.forEach(lastFuturSprints, sprint => {
            labels.push(_.get(sprint, "name"));
            informationsSprints.push({
                startDate:_.get(sprint, "startDate", "T").split('T')[0],
                endDate:_.get(sprint, "endDate", "T").split('T')[0],
                sprintName:_.get(sprint, "name")
            })
            moyVelocite.push(moyVel);
            moyNewTickets.push(moyNew);
            moyNewTicketsByDay.push(moyNewByDay);
        });
    }else{
        labels.push("Sprint futur non défini")
        informationsSprints.push({
            startDate:"Non défini",
            endDate:"Non défini",
            sprintName:"Non défini"
        })
    }

    var velocitePlanned = [];
    _.forEach(ticketsFuturBySprint, tickets => {
        velocitePlanned.push(getNbTickets(_.filter(_.get(tickets, "ticketsForSprint"), ticket => {
            return getEtatInSprint(stopSprint).includes(_.get(ticket, "status.etat"));
        })) + offsetTicketBySprint);
    });

    return {
        labels: _.first(_.chunk(labels, 3)),
        velocitePlanned: velocitePlanned,
        velocite: moyVelocite,
        newTickets: moyNewTickets,
        newTicketsByDay:moyNewTicketsByDay
    }
}

export const getVelociteSprint = (ticketsBySprint, lastDoneSprints, config) =>{
    const stopSprint = _.get(config, "sprintConfig.stopSprint", "4");
    const modeComplexite = _.get(config, "sprintConfig.modeComplexite", false);
    const offsetTicketBySprint = _.get(config, "sprintConfig.offsetTicketBySprint", 0);

    let labels = [];
    let nbTicketsBySprint = [];
    let nbTicketsDoneBySprint = [];
    let nbTicketsInitialSprintBySprint = [];
    let nbTicketsInitialSprintWithAnoIncBySprint = [];
    let nbTicketsNewCreatedBySprint = [];
    let nbTicketsNewCreatedInSprintByDayBySprint = [];
    let nbTicketsDoneByDayBySprint = [];
    let nbTicketsAjouteBySprint = [];

    _.forEach(lastDoneSprints, sprint => {
        let nameSprint = _.get(sprint, "name");
        labels.push(nameSprint);
        let sprintId = _.get(sprint, "id");
        let tickets = _.find(ticketsBySprint, value => {
            return _.get(value, "sprintId") == sprintId;
        });

        const ticketsForSprint = _.get(tickets, "ticketsForSprint", []);
        const ticketsAddingInSprint = _.get(tickets, "ticketsAddingInSprint", []);
        const ticketsRemoveInSprint = _.get(tickets, "ticketsRemoveInSprint", []);
        const ticketsAnoAndIncidentAddingInSprint = _.get(tickets, "ticketsAnoAndIncidentAddingInSprint", []);

        var startDate = new Date(_.get(sprint, "startDate"));
        startDate = setHours(setMinutes(startDate, 0), 0);

        var endDate = new Date(_.get(sprint, "endDate"));
        endDate = setHours(setMinutes(endDate, 59), 23);

        let nbDaysInSprint = getNumberDayWorkedBetweenTwoDates(startDate, endDate);
        if(startDate.getDay() === endDate.getDay()){
            nbDaysInSprint--;
        }

        var nbTicketsDone = 0;
        let ticketInNbTicketsDone = [];
        var nbTicketDoneBeforeSprint = 0;
        let ticketInNbTicketsDoneBeforeSprint = [];
        let nbTicketsNewCreated = 0;
        let ticketInNbTicketsNewCreated = [];
        _.forEach(ticketsForSprint, ticket => {
            var isDone = false;
            var isDoneBeforeSprint = false;
            let changelogStatus = _.get(ticket, "changelogStatus", []);
            let createdTicket = _.get(ticket, "created");
            if(createdTicket && isBefore(startDate, new Date(createdTicket))){
                nbTicketsNewCreated += valueComplexiteTicket(ticket, modeComplexite);
                ticketInNbTicketsNewCreated.push(ticket);
            }
            _.forEach(changelogStatus, aChangelogStatus => {
                const changeLogDate = new Date(_.get(aChangelogStatus, "date"));
                if(isBefore(startDate, changeLogDate)
                    && isAfter(endDate, changeLogDate)
                    && getEtatDoneSprint(stopSprint).includes(_.get(aChangelogStatus, "etat"))){
                    isDone = true;
                }
                if(isBefore(changeLogDate, startDate)
                    && (getEtatDoneSprint(stopSprint).includes(_.get(aChangelogStatus, "etat")))){
                    isDoneBeforeSprint = true;
                }
            });
            if(isDone && !isDoneBeforeSprint){
                nbTicketsDone += valueComplexiteTicket(ticket, modeComplexite);
                ticketInNbTicketsDone.push(ticket);
            }
            if(isDoneBeforeSprint){
                nbTicketDoneBeforeSprint += valueComplexiteTicket(ticket, modeComplexite);
                ticketInNbTicketsDoneBeforeSprint.push(ticket);
            }
        });

        var nbTickets = getNbTickets(ticketsForSprint, modeComplexite) - nbTicketDoneBeforeSprint;
        const keysTicketDoneBeforeSprint = new Set(ticketInNbTicketsDoneBeforeSprint.map(ticket => ticket.key));
        const ticketsSprint = ticketsForSprint.filter(ticket => !keysTicketDoneBeforeSprint.has(ticket.key));

        var nbTicketsInitialSprint = nbTickets + offsetTicketBySprint - getNbTickets(ticketsAddingInSprint, modeComplexite) + getNbTickets(ticketsRemoveInSprint, modeComplexite);
        const keysTicketAddingInSprint = new Set(ticketsAddingInSprint.map(ticket => ticket.key));
        const ticketsInitialSprint = [...ticketsSprint.filter(ticket => !keysTicketAddingInSprint.has(ticket.key)), ...ticketsRemoveInSprint];

        var nbTicketsInitialSprintWithAnoInc = nbTicketsInitialSprint + getNbTickets(ticketsAnoAndIncidentAddingInSprint, modeComplexite);
        const ticketsInitialWithAnoInc = [...ticketsInitialSprint, ...ticketsAnoAndIncidentAddingInSprint]

        nbTicketsBySprint.push({nb:nbTickets, tickets:ticketsSprint});
        nbTicketsDoneBySprint.push({nb:nbTicketsDone, tickets:ticketInNbTicketsDone});
        nbTicketsInitialSprintBySprint.push({nb:nbTicketsInitialSprint, tickets:ticketsInitialSprint});
        nbTicketsInitialSprintWithAnoIncBySprint.push({nb:nbTicketsInitialSprintWithAnoInc, tickets:ticketsInitialWithAnoInc});
        nbTicketsNewCreatedBySprint.push({nb:nbTicketsNewCreated, tickets:ticketInNbTicketsNewCreated});
        nbTicketsAjouteBySprint.push({nb:getNbTickets(ticketsAddingInSprint, modeComplexite), tickets:ticketsAddingInSprint})
        nbTicketsNewCreatedInSprintByDayBySprint.push(nbTicketsNewCreated/nbDaysInSprint);
        nbTicketsDoneByDayBySprint.push(nbTicketsDone/nbDaysInSprint);
    });
    return {
        "labels":labels,
        "nbTicketsBySprint":nbTicketsBySprint,
        "nbTicketsDoneBySprint":nbTicketsDoneBySprint,
        "nbTicketsInitialSprintBySprint":nbTicketsInitialSprintBySprint,
        "nbTicketsInitialSprintWithAnoIncBySprint":nbTicketsInitialSprintWithAnoIncBySprint,
        "nbTicketsNewCreatedBySprint":nbTicketsNewCreatedBySprint,
        "nbTicketsNewCreatedInSprintByDayBySprint":nbTicketsNewCreatedInSprintByDayBySprint,
        "nbTicketsDoneByDayBySprint":nbTicketsDoneByDayBySprint,
        "nbTicketsAjouteBySprint":nbTicketsAjouteBySprint
    }
}