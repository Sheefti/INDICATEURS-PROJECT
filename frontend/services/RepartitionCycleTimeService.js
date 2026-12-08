import { isDateMoreRecent } from '../utils/DateUtils';
import { getValueLeadTime } from './LeadTimeService';
import _ from 'lodash';
import { subDays } from 'date-fns';

export const getCycleTimeAndPercentil = (tickets, selectedLabel, selectedEpic,  configuration) => {
    const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 90);
    var dateActuelle = new Date();
    var listCT = [];
    var dateParam = subDays(dateActuelle, leadTimeForDay);
    let filteredTickets = _.filter(tickets, ticket => {
        if(selectedLabel !== "ALL"){
            if(!ticket.labels.includes(selectedLabel)){
                return false;
            }
        }
        if(selectedEpic !== "ALL"){
            if(ticket.epicLink !== selectedEpic){
                return false;
            }
        }
        return _.some(_.get(ticket, "changelogStatus", []), change => {
            if(!["4", "5"].includes(change.lastEtat))
                return isDateMoreRecent(change.date, dateParam);
            return false;
        });
    });
    _.forEach(filteredTickets, ticket => {
        if(_.get(ticket, "cyclesTimes.sle.done")){
            listCT.push(_.get(ticket, "cyclesTimes.sle.time"));
        }
    });
    const calculateLeadTimeMoyen = (times) => {
        return _.mean(times);
    };

    return {
        data: listCT.filter(v => v <= getValueLeadTime(listCT, 0.95)).sort((a, b) => a - b),
        "p50":getValueLeadTime(listCT, 0.5),
        "p70":getValueLeadTime(listCT, 0.7),
        "p85":getValueLeadTime(listCT, 0.85),
        "p90":getValueLeadTime(listCT, 0.90),
        "p95":getValueLeadTime(listCT, 0.95),
        "moy":calculateLeadTimeMoyen(listCT)
    };
}