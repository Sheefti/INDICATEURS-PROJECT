import { getNbTickets, getEtatEnCoursSprint, getEtatDoneSprint, getEtatInSprint, valueComplexiteTicket } from '../utils/TicketUtils';
import { getNumberDayWorkedBetweenTwoDates } from '../utils/DateUtils';
import _ from 'lodash';
import { format, addDays, getDayOfYear, getDay, isAfter, isBefore, setHours, setMinutes} from 'date-fns';
import { fr } from 'date-fns/locale/fr';

export const getBurndownSprint = (ticketsForSprint, ticketsAddingInSprint, ticketsRemoveInSprint, ticketsAnoAndIncidentAddingInSprint, sprint, project, config) =>{
    const mapStarted = new Map();
    const mapReel = new Map();
    const mapTheorique = new Map();
    const mapReelOffset = new Map();
    const mapTheoriqueOffset = new Map();
    const stopSprint = _.get(config, "sprintConfig.stopSprint", "4");
    const modeComplexite = _.get(config, "sprintConfig.modeComplexite", false);
    const withWeekEnd = _.get(project, "withWeekEnd", false);
    const offsetTicketBySprint = _.get(config, "sprintConfig.offsetTicketBySprint", 0);

    var startDate = new Date(_.get(sprint, "startDate"));
    startDate = setHours(setMinutes(startDate, 0), 0);;
    let endDate = new Date(_.get(sprint, "endDate"));
    let now = new Date();
    now = isAfter(now, endDate) ? endDate : now;

    let nbTicketsDone = getNbTickets(ticketsForSprint, modeComplexite);
    let nbTicketsStarted = getNbTickets(ticketsForSprint, modeComplexite);
    let nbTicketsTheorique = getNbTickets(ticketsForSprint, modeComplexite);

    const mapLastChangelog = new Map();

    // Initialize last changelog map and adjust ticket counts
    ticketsForSprint.forEach(ticket => {
        const lastChangeLog = _.findLast(_.get(ticket, "changelogStatus", []), changeLog => {
            const changeLogDate = new Date(_.get(changeLog, "date"));
            return isBefore(changeLogDate, startDate);
        });

        if (getEtatEnCoursSprint(stopSprint).includes(_.get(lastChangeLog, "etat"))
            || getEtatDoneSprint(stopSprint).includes(_.get(lastChangeLog, "etat"))) {
            nbTicketsStarted -= valueComplexiteTicket(ticket, modeComplexite);
        }

        if (getEtatDoneSprint(stopSprint).includes(_.get(lastChangeLog, "etat"))) {
            nbTicketsDone -= valueComplexiteTicket(ticket, modeComplexite);
            nbTicketsTheorique -= valueComplexiteTicket(ticket, modeComplexite);
        }

        mapLastChangelog.set(_.get(ticket, "key"), lastChangeLog);
    });

    const labels = [];
    const nbWorkedSprint = getNumberDayWorkedBetweenTwoDates(startDate, endDate, withWeekEnd);

    var ticketAdd = getNbTickets(ticketsAddingInSprint, modeComplexite)
        - getNbTickets(ticketsRemoveInSprint, modeComplexite)
        - getNbTickets(ticketsAnoAndIncidentAddingInSprint, modeComplexite)
        - offsetTicketBySprint;
    ticketAdd = ticketAdd < 0 ? 0 : ticketAdd;

    let nbDay = 0;

    while (startDate <= endDate) {
        const day = getDay(startDate);
        const dayOfYear = getDayOfYear(startDate);

        if (withWeekEnd || (day !== 0 && day !== 6)) {
            labels.push(format(startDate, 'dd-MM'));
        }

        if (isBefore(startDate, now)) {
            ticketsForSprint.forEach(ticket => {
                const changesLogs = _.filter(_.get(ticket, "changelogStatus", []), changeLog => {
                    return getDayOfYear(new Date(_.get(changeLog, "date"))) === dayOfYear;
                });

                var lastChangeLog = mapLastChangelog.get(_.get(ticket, "key"));
                changesLogs.forEach(changeLog => {
                    const currentEtat = _.get(changeLog, "etat");
                    const lastEtat = _.get(lastChangeLog, "etat");

                    if (["-3", "-2", "-1", "0"].includes(currentEtat)) {
                        if (getEtatDoneSprint(stopSprint).includes(lastEtat)) {
                            nbTicketsDone += valueComplexiteTicket(ticket, modeComplexite);
                            nbTicketsStarted += valueComplexiteTicket(ticket, modeComplexite);
                        } else if (getEtatEnCoursSprint(stopSprint).includes(lastEtat)) {
                            nbTicketsStarted += valueComplexiteTicket(ticket, modeComplexite);
                        }
                    } else if (getEtatEnCoursSprint(stopSprint).includes(currentEtat) && getEtatDoneSprint(stopSprint).includes(lastEtat)) {
                        nbTicketsDone += valueComplexiteTicket(ticket, modeComplexite);
                    } else if (getEtatDoneSprint(stopSprint).includes(currentEtat) && getEtatInSprint(stopSprint).includes(lastEtat)) {
                        nbTicketsDone -= valueComplexiteTicket(ticket, modeComplexite);
                    }
                    if (["1", "1.1", "2", "3", "4", "5"].includes(currentEtat) && (["-3", "-2", "-1", "0"].includes(lastEtat) || lastEtat === undefined)) {
                        nbTicketsStarted -= valueComplexiteTicket(ticket, modeComplexite);
                    }

                    lastChangeLog = changeLog;
                });
                mapLastChangelog.set(_.get(ticket, "key"), lastChangeLog);
            });

            if (withWeekEnd || (day !== 0 && day !== 6)) {
                mapReel.set(dayOfYear, nbTicketsDone);
                mapReelOffset.set(dayOfYear, nbTicketsDone - ticketAdd > 0 ? nbTicketsDone - ticketAdd : 0);
                mapStarted.set(dayOfYear, nbTicketsStarted);
            }
        } else if (withWeekEnd || (day !== 0 && day !== 6)) {
            mapReel.set(dayOfYear, NaN);
            mapReelOffset.set(dayOfYear, NaN);
        }

        if (withWeekEnd || (day !== 0 && day !== 6)) {
            const theoreticalValue = Math.round(nbTicketsTheorique * 100 * (1 - nbDay / (nbWorkedSprint-1))) / 100;
            mapTheorique.set(dayOfYear, theoreticalValue);
            mapTheoriqueOffset.set(dayOfYear, Math.round((nbTicketsTheorique - ticketAdd) * 100 * (1 - nbDay / (nbWorkedSprint-1))) / 100);
            nbDay++;
        }
        startDate = addDays(startDate, 1);
    }

    return {
        labels: labels,
        reel: Array.from(mapReel.values()),
        theorique: Array.from(mapTheorique.values()),
        reelOffset: Array.from(mapReelOffset.values()),
        theoriqueOffset: Array.from(mapTheoriqueOffset.values()),
        started: Array.from(mapStarted.values())
    };
}