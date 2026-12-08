import _ from 'lodash';

export const getAvancementEpicInVersion = (version) => {
    const TODO_STATES = new Set(["-3", "-2", "-1", "0"]);
    const DEV_STATES = new Set(["1", "1.1"]);
    const QA_STATES = new Set(["2", "3"]);
    const DONE_STATES = new Set(["4", "5"]);
    const epics = Object.values(_.get(version, "tickets", []).reduce((acc, ticket) => {
        const hasEpic = !!ticket.epicLink;
        const epicKey = hasEpic ? ticket.epicLink : "NO_EPIC";
        if (!acc[epicKey]) {
            acc[epicKey] = {
                key: hasEpic ? _.get(ticket, "epic.key", ticket.epicLink) : "Sans Epic",
                name: hasEpic ?  _.get(ticket, "epic.name", "") : "",
                tickets: [],
                ticketsTodo: [],
                ticketsDev: [],
                ticketsRec: [],
                ticketsDone: [],
                todo: 0,
                dev: 0,
                recette: 0,
                done: 0,
            };
        }

        acc[epicKey].tickets.push(ticket);
        const state = ticket.status?.etat;
        if (TODO_STATES.has(state)) {
            acc[epicKey].todo++;
            acc[epicKey].ticketsTodo.push(ticket);
        } else if (DEV_STATES.has(state)) {
            acc[epicKey].dev++;
            acc[epicKey].ticketsDev.push(ticket);
        } else if (QA_STATES.has(state)) {
            acc[epicKey].recette++;
            acc[epicKey].ticketsRec.push(ticket);
        } else if (DONE_STATES.has(state)) {
            acc[epicKey].done++;
            acc[epicKey].ticketsDone.push(ticket);
        }
        return acc;
    }, {}));
    return _.sortBy(epics, epic => { return _.size(epic.tickets)}).reverse();
}